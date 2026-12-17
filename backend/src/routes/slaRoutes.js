import express from "express";
import { ethers } from "ethers";
import db from "../db.js";
import logger from "../logger.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { getProvider, getOracleSigner, getSLAContract, statusLabel } from "../blockchain.js";

const router = express.Router();

const ensureAdmin = (req, res) => {
  if (req.user?.role !== "admin") {
    res.status(403).json({ error: "Admin access required" });
    return false;
  }
  return true;
};

const TERMINAL_STATUSES = new Set(["BREACHED", "SUCCESS", "RESOLVED", "DECLINED"]);

const formatSLA = (sla) => ({
  ...sla,
  createdAt: new Date(sla.created_at),
});

/**
 * GET /api/sla/list
 * SLAs in which the authenticated wallet is client or provider.
 */
router.get("/list", authMiddleware, async (req, res) => {
  try {
    const userAddress = req.user.address || req.user.email;
    const slas = await db.getSLAsByUser(userAddress);

    res.json({ success: true, count: slas.length, slas: slas.map(formatSLA) });
  } catch (error) {
    logger.error(`Error fetching SLAs: ${error.message}`);
    res.status(500).json({ error: "Failed to fetch SLAs" });
  }
});

/**
 * GET /api/sla/list-all (admin only)
 */
router.get("/list-all", authMiddleware, async (req, res) => {
  try {
    if (!ensureAdmin(req, res)) return;

    const slas = await db.getAllSLAs();
    res.json({ success: true, count: slas.length, slas: slas.map(formatSLA) });
  } catch (error) {
    logger.error(`Error fetching all SLAs: ${error.message}`);
    res.status(500).json({ error: "Failed to fetch all SLAs" });
  }
});

/**
 * POST /api/sla
 * Persist an SLA that was created on-chain.
 */
router.post("/", authMiddleware, async (req, res) => {
  try {
    const {
      slaAddress,
      provider,
      metric,
      threshold,
      duration,
      clientPayment,
      providerStake,
      transactionHash,
      createdBlockNumber,
    } = req.body;

    if (!provider || !metric || threshold === undefined) {
      return res.status(400).json({ error: "provider, metric and threshold are required" });
    }
    if (!ethers.isAddress(provider)) {
      return res.status(400).json({ error: "Invalid provider address" });
    }

    const slaRecord = await db.createSLARecord({
      slaAddress,
      client: req.user.address || req.user.email,
      provider,
      metric,
      threshold: Number(threshold),
      duration: Number(duration),
      clientPayment: Number(clientPayment),
      providerStake: Number(providerStake),
      status: "CREATED",
      transactionHash,
      createdBlockNumber,
    });

    res.json({ success: true, message: "SLA created successfully", sla: slaRecord });
  } catch (error) {
    logger.error(`Error creating SLA: ${error.message}`);
    res.status(500).json({ error: "Failed to create SLA" });
  }
});

/**
 * POST /api/sla/resolve-address
 * Resolve a pending SLA record to its deployed contract address.
 */
router.post("/resolve-address", authMiddleware, async (req, res) => {
  try {
    const { recordId, transactionHash } = req.body;

    if (!recordId) {
      return res.status(400).json({ error: "recordId is required" });
    }

    const record = await db.getSLARecordById(recordId);
    if (!record) {
      return res.status(404).json({ error: "SLA record not found" });
    }

    if (ethers.isAddress(record.sla_address)) {
      return res.json({ success: true, slaAddress: record.sla_address, updated: false });
    }

    const provider = getProvider();
    let resolvedAddress = null;

    if (transactionHash) {
      const receipt = await provider.getTransactionReceipt(transactionHash);
      if (receipt) {
        const iface = new ethers.Interface([
          "event SLADeployed(address indexed slaAddress, address indexed client, address indexed provider)",
        ]);

        for (const log of receipt.logs || []) {
          try {
            const parsed = iface.parseLog(log);
            if (parsed?.name === "SLADeployed") {
              resolvedAddress = parsed.args?.slaAddress || null;
              if (resolvedAddress && ethers.isAddress(resolvedAddress)) {
                break;
              }
            }
          } catch {
            continue;
          }
        }
      }
    }

    if (!resolvedAddress) {
      const factoryAddress = process.env.SLA_FACTORY_ADDRESS;
      if (!factoryAddress || !ethers.isAddress(factoryAddress)) {
        return res.status(400).json({ error: "Factory address not configured for fallback resolution" });
      }

      const factory = new ethers.Contract(
        factoryAddress,
        ["function getDeployedSLAs() view returns (address[])"],
        provider,
      );
      const deployed = await factory.getDeployedSLAs();

      const targetClient = (record.client_address || "").toLowerCase();
      const targetProvider = (record.provider_address || "").toLowerCase();
      const targetMetric = (record.metric_name || "").toLowerCase();
      const targetThreshold = Number(record.threshold || 0);

      for (const candidateAddress of deployed) {
        try {
          const candidate = getSLAContract(candidateAddress, provider);
          const details = await candidate.getSLADetails();
          if (
            (details[0] || "").toLowerCase() === targetClient &&
            (details[1] || "").toLowerCase() === targetProvider &&
            (details[2] || "").toLowerCase() === targetMetric &&
            Number(details[3] || 0) === targetThreshold
          ) {
            resolvedAddress = candidateAddress;
            break;
          }
        } catch {
          continue;
        }
      }
    }

    if (!resolvedAddress || !ethers.isAddress(resolvedAddress)) {
      return res.status(400).json({
        error: "Could not resolve SLA address yet. Ensure the contract is deployed and the factory address is current.",
      });
    }

    const updated = await db.updateSLAAddressById(recordId, resolvedAddress);
    res.json({ success: true, updated: true, slaAddress: resolvedAddress, sla: updated });
  } catch (error) {
    logger.error(`Error resolving SLA address: ${error.message}`);
    res.status(500).json({ error: "Failed to resolve SLA address" });
  }
});

/**
 * POST /api/sla/events
 * Record a lifecycle event and update the SLA status accordingly.
 */
router.post("/events", authMiddleware, async (req, res) => {
  try {
    const { slaAddress, eventType, provider, client, amount } = req.body;

    if (!slaAddress || !eventType) {
      return res.status(400).json({ error: "slaAddress and eventType are required" });
    }

    const actor = provider || client || req.user.address || req.user.email;

    const event = await db.recordEvent({
      slaAddress,
      eventType,
      provider: actor,
      details: amount !== undefined ? { amount } : {},
    });

    let newStatus = null;
    if (eventType === "PROVIDER_DECLINED") {
      newStatus = "DECLINED";
    } else if (["PROVIDER_ACCEPTED", "CLIENT_FUNDED", "PROVIDER_FUNDED"].includes(eventType)) {
      const history = await db.getSLAEvents(slaAddress, 200);
      const hasClientFunding = history.some((evt) => evt.event_type === "CLIENT_FUNDED");
      const hasProviderFunding = history.some((evt) => evt.event_type === "PROVIDER_FUNDED");
      newStatus = hasClientFunding && hasProviderFunding ? "ACTIVE" : "FUNDED";
    }

    if (newStatus) {
      const sla = await db.getSLARecord(slaAddress);
      if (sla) {
        await db.updateSLAStatus(slaAddress, newStatus);
      }
    }

    res.json({ success: true, event });
  } catch (error) {
    logger.error(`Error recording event: ${error.message}`);
    res.status(500).json({ error: "Failed to record event" });
  }
});

/**
 * GET /api/sla/:slaId
 */
router.get("/:slaId", authMiddleware, async (req, res) => {
  try {
    const { slaId } = req.params;
    const sla = await db.getSLARecord(slaId);
    if (!sla) {
      return res.status(404).json({ error: "SLA not found" });
    }

    const [metrics, compliance] = await Promise.all([
      db.getMetricsForSLA(slaId, 100),
      db.getComplianceSummary(slaId),
    ]);

    res.json({ success: true, sla: { ...sla, metrics, compliance } });
  } catch (error) {
    logger.error(`Error fetching SLA: ${error.message}`);
    res.status(500).json({ error: "Failed to fetch SLA" });
  }
});

/**
 * GET /api/sla/:slaId/history
 */
router.get("/:slaId/history", authMiddleware, async (req, res) => {
  try {
    const events = await db.getSLAEvents(req.params.slaId);

    res.json({
      success: true,
      count: events.length,
      history: events.map((evt) => ({
        timestamp: new Date(evt.created_at),
        event: evt.event_type,
        details: evt.event_description,
        metadata: evt.metadata,
      })),
    });
  } catch (error) {
    logger.error(`Error fetching SLA history: ${error.message}`);
    res.status(500).json({ error: "Failed to fetch SLA history" });
  }
});

/**
 * POST /api/sla/:slaId/check-deadline
 * Settles the SLA in favour of the provider if the SLA period has elapsed.
 */
router.post("/:slaId/check-deadline", authMiddleware, async (req, res) => {
  try {
    const { slaId } = req.params;
    const sla = await db.getSLARecord(slaId);
    if (!sla) {
      return res.status(404).json({ error: "SLA not found" });
    }
    if (!ethers.isAddress(slaId)) {
      return res.status(400).json({ error: "SLA address is not on-chain yet" });
    }

    const contract = getSLAContract(slaId, getOracleSigner());

    let receipt;
    try {
      const tx = await contract.checkDeadline();
      receipt = await tx.wait();
    } catch (chainError) {
      return res.status(400).json({
        success: false,
        message: "SLA is not eligible for deadline settlement yet",
        details: chainError.shortMessage || chainError.message,
      });
    }

    await db.updateSLAStatus(slaId, "SUCCESS", new Date());
    await db.recordEvent({
      slaAddress: slaId,
      eventType: "SLA_SETTLED_SUCCESS",
      provider: sla.provider_address,
      details: { transactionHash: receipt.hash },
    });

    res.json({
      success: true,
      message: "SLA settled successfully",
      transactionHash: receipt.hash,
      status: "SUCCESS",
    });
  } catch (error) {
    logger.error(`Failed to check deadline: ${error.message}`);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/sla/:slaId/check-breach
 * Settles the SLA in favour of the client if the breach threshold is met.
 */
router.post("/:slaId/check-breach", authMiddleware, async (req, res) => {
  try {
    const { slaId } = req.params;
    const sla = await db.getSLARecord(slaId);
    if (!sla) {
      return res.status(404).json({ error: "SLA not found" });
    }
    if (!ethers.isAddress(slaId)) {
      return res.status(400).json({ error: "SLA address is not on-chain yet" });
    }

    const metrics = await db.getMetricsForSLA(slaId, 1000);
    const breaches = metrics.filter((m) => Number(m.metric_value) < Number(sla.threshold));
    const breachPercentage = metrics.length > 0 ? (breaches.length / metrics.length) * 100 : 0;

    const contract = getSLAContract(slaId, getOracleSigner());

    let receipt;
    try {
      const tx = await contract.checkBreach();
      receipt = await tx.wait();
    } catch (chainError) {
      return res.json({
        success: true,
        breached: false,
        message: "SLA has not breached yet",
        breachDetails: {
          breachCount: breaches.length,
          breachPercentage: Math.round(breachPercentage * 100) / 100,
          totalMetrics: metrics.length,
        },
        details: chainError.shortMessage || chainError.message,
      });
    }

    await db.updateSLAStatus(slaId, "BREACHED", new Date());
    await db.recordEvent({
      slaAddress: slaId,
      eventType: "SLA_BREACHED",
      provider: sla.provider_address,
      details: { breachCount: breaches.length, transactionHash: receipt.hash },
    });

    res.json({
      success: true,
      breached: true,
      message: "SLA has been breached - provider stake forfeited to client",
      transactionHash: receipt.hash,
      breachDetails: {
        breachCount: breaches.length,
        breachPercentage: Math.round(breachPercentage * 100) / 100,
        totalMetrics: metrics.length,
      },
      settlement: {
        clientReceives: Number(sla.payment_amount) + Number(sla.provider_stake),
        providerReceives: 0,
        reason: "Provider failed to meet SLA threshold",
      },
    });
  } catch (error) {
    logger.error(`Failed to check breach: ${error.message}`);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/sla/:slaId/admin-settle (admin only)
 * Tries condition-based settlement first, then falls back to the arbitrator override.
 */
router.post("/:slaId/admin-settle", authMiddleware, async (req, res) => {
  try {
    if (!ensureAdmin(req, res)) return;

    const { slaId } = req.params;
    const { decision } = req.body;

    if (!["BREACHED", "SUCCESS"].includes(decision)) {
      return res.status(400).json({ error: "decision must be BREACHED or SUCCESS" });
    }

    const sla = await db.getSLARecord(slaId);
    if (!sla) {
      return res.status(404).json({ error: "SLA not found" });
    }

    if (TERMINAL_STATUSES.has((sla.status || "").toUpperCase())) {
      return res.status(400).json({
        error: "SLA is already over and cannot be settled again",
        details: `Current status is ${sla.status}. Settlement is single-execution only.`,
      });
    }

    if (!ethers.isAddress(slaId)) {
      return res.status(400).json({ error: "SLA address is not on-chain yet; cannot settle" });
    }

    const signer = getOracleSigner();
    const contract = getSLAContract(slaId, signer);

    const onChainStatus = statusLabel(await contract.status());
    if (TERMINAL_STATUSES.has(onChainStatus)) {
      return res.status(400).json({
        error: "SLA is already over on-chain and cannot be settled again",
        details: `On-chain status is ${onChainStatus}.`,
      });
    }

    const contractBalance = await signer.provider.getBalance(slaId);
    const totalPool = Number(sla.payment_amount || 0) + Number(sla.provider_stake || 0);

    let receipt;
    let executionMode = "CONDITION_BASED";

    try {
      const tx = decision === "BREACHED" ? await contract.checkBreach() : await contract.checkDeadline();
      receipt = await tx.wait();
    } catch (conditionError) {
      try {
        const reason =
          decision === "BREACHED"
            ? "Admin override settlement: breached"
            : "Admin override settlement: successful";
        const tx = await contract.adminSettle(decision === "BREACHED", reason);
        receipt = await tx.wait();
        executionMode = "ADMIN_OVERRIDE";
      } catch (overrideError) {
        const onChainArbitrator = await contract.arbitrator();
        return res.status(400).json({
          error: "Settlement could not be executed on-chain",
          details: [
            `Condition-based settlement failed: ${conditionError.shortMessage || conditionError.message}`,
            `Arbitrator override failed: ${overrideError.shortMessage || overrideError.message}`,
            `Contract balance: ${ethers.formatEther(contractBalance)} ETH (expected pool ${totalPool} ETH)`,
            `Oracle signer: ${signer.address}`,
            `Contract arbitrator: ${onChainArbitrator}`,
          ].join(" | "),
        });
      }
    }

    const nextStatus = decision === "BREACHED" ? "BREACHED" : "SUCCESS";
    await db.updateSLAStatus(slaId, nextStatus, new Date());
    await db.recordEvent({
      slaAddress: slaId,
      eventType: `ADMIN_SETTLED_${nextStatus}`,
      provider: sla.provider_address,
      details: {
        decision,
        admin: req.user.address,
        transactionHash: receipt.hash,
        executionMode,
      },
    });

    res.json({
      success: true,
      message: `SLA settled as ${nextStatus}`,
      transactionHash: receipt.hash,
      status: nextStatus,
      executionMode,
      payout: {
        clientReceives: nextStatus === "BREACHED" ? totalPool : 0,
        providerReceives: nextStatus === "SUCCESS" ? totalPool : 0,
      },
      escrow: {
        contractAddress: slaId,
        contractBalanceWei: contractBalance.toString(),
        contractBalanceEth: ethers.formatEther(contractBalance),
      },
      note: "Settlement is executed from the SLA contract escrow only.",
    });
  } catch (error) {
    logger.error(`Admin settle failed: ${error.message}`);
    res.status(500).json({ error: "Settlement failed", details: error.message });
  }
});

/**
 * GET /api/sla/:slaId/settlement
 */
router.get("/:slaId/settlement", authMiddleware, async (req, res) => {
  try {
    const { slaId } = req.params;
    const sla = await db.getSLARecord(slaId);
    if (!sla) {
      return res.status(404).json({ error: "SLA not found" });
    }

    const createdAt = new Date(sla.created_at);
    const elapsedSeconds = Math.floor((Date.now() - createdAt.getTime()) / 1000);
    const duration = Number(sla.duration) || 1;
    const percentComplete = Math.min(100, Math.floor((elapsedSeconds / duration) * 100));

    const metrics = await db.getMetricsForSLA(slaId, 1000);
    const breaches = metrics.filter((m) => Number(m.metric_value) < Number(sla.threshold));
    const compliance = metrics.length > 0 ? (1 - breaches.length / metrics.length) * 100 : 0;

    let settlementOutcome = "PENDING";
    let clientAmount = 0;
    let providerAmount = 0;
    let reason = "";

    if (sla.status === "BREACHED") {
      settlementOutcome = "BREACHED";
      clientAmount = Number(sla.payment_amount) + Number(sla.provider_stake);
      reason = "Provider failed to meet SLA threshold - stake forfeited";
    } else if (sla.status === "SUCCESS" || elapsedSeconds >= duration) {
      settlementOutcome = "SUCCESS";
      providerAmount = Number(sla.payment_amount) + Number(sla.provider_stake);
      reason = "Provider met all SLA requirements";
    }

    res.json({
      success: true,
      sla: {
        id: slaId,
        client: sla.client_address,
        provider: sla.provider_address,
        status: sla.status,
        createdAt,
        duration,
        elapsedSeconds,
        percentComplete,
        compliance: Math.round(compliance * 100) / 100,
        metricsSubmitted: metrics.length,
        clientPayment: Number(sla.payment_amount),
        providerStake: Number(sla.provider_stake),
      },
      settlement: {
        outcome: settlementOutcome,
        reason,
        eligible: elapsedSeconds >= duration,
        timeRemaining: Math.max(0, duration - elapsedSeconds),
        clientReceives: clientAmount,
        providerReceives: providerAmount,
        totalPool: Number(sla.payment_amount) + Number(sla.provider_stake),
      },
    });
  } catch (error) {
    logger.error(`Failed to get settlement details: ${error.message}`);
    res.status(500).json({ error: error.message });
  }
});

/**
 * DELETE /api/sla/:slaId
 * Only the creator can delete an SLA that has not been accepted yet.
 */
router.delete("/:slaId", authMiddleware, async (req, res) => {
  try {
    const { slaId } = req.params;
    const userAddress = req.user.address || req.user.email;

    const deleted = await db.deleteSLA(slaId, userAddress);
    if (!deleted) {
      return res.status(404).json({ error: "SLA not found" });
    }

    res.json({ success: true, message: "SLA deleted successfully", deleted });
  } catch (error) {
    logger.error(`Error deleting SLA: ${error.message}`);
    res.status(400).json({ error: error.message });
  }
});

export default router;
