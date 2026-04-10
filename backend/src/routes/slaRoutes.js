import express from "express";
import logger from "../utils/logger.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import db from "../db.js";
import { ethers } from "ethers";

const router = express.Router();

const ensureAdmin = (req, res) => {
  if (req.user?.role !== "admin") {
    res.status(403).json({ error: "Admin access required" });
    return false;
  }
  return true;
};

const getRpcProvider = () => {
  const rpcUrl = process.env.RPC_URL || "http://127.0.0.1:7545";
  return new ethers.JsonRpcProvider(rpcUrl);
};

const getOracleSigner = () => {
  const provider = getRpcProvider();
  const privateKey = process.env.ORACLE_PRIVATE_KEY;
  if (!privateKey) {
    throw new Error("ORACLE_PRIVATE_KEY is not configured");
  }
  return new ethers.Wallet(privateKey, provider);
};

/**
 * Get all SLAs for a user
 */
router.get("/list", authMiddleware, async (req, res) => {
  try {
    const userAddress = req.user.address || req.user.email;
    logger.info(`Fetching SLAs for: ${userAddress}`);

    // Query database for SLAs where user is client or provider
    const slas = await db.getSLAsByUser(userAddress);

    res.json({
      success: true,
      count: slas.length,
      slas: slas.map(sla => ({
        ...sla,
        createdAt: new Date(sla.created_at),
      })),
    });
  } catch (error) {
    logger.error(`Error fetching SLAs: ${error.message}`);
    res.status(500).json({ error: "Failed to fetch SLAs" });
  }
});

/**
 * Get all SLAs (admin only)
 */
router.get("/list-all", authMiddleware, async (req, res) => {
  try {
    if (!ensureAdmin(req, res)) return;

    const slas = await db.getAllSLAs();
    res.json({
      success: true,
      count: slas.length,
      slas: slas.map((sla) => ({
        ...sla,
        createdAt: new Date(sla.created_at),
      })),
    });
  } catch (error) {
    logger.error(`Error fetching all SLAs: ${error.message}`);
    res.status(500).json({ error: "Failed to fetch all SLAs" });
  }
});

/**
 * Get SLA details
 */
router.get("/:slaId", authMiddleware, async (req, res) => {
  try {
    const { slaId } = req.params;

    const sla = await db.getSLARecord(slaId);
    if (!sla) {
      return res.status(404).json({ error: "SLA not found" });
    }

    // Get metrics for this SLA
    const metrics = await db.getMetricsForSLA(slaId, 100);
    
    // Calculate compliance summary
    const summary = await db.getComplianceSummary(slaId);

    res.json({
      success: true,
      sla: {
        ...sla,
        metrics,
        compliance: summary,
      },
    });
  } catch (error) {
    logger.error(`Error fetching SLA: ${error.message}`);
    res.status(500).json({ error: "Failed to fetch SLA" });
  }
});

/**
 * Create new SLA - records in database before blockchain call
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

    if (!provider || !metric || !threshold) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    logger.info(`Creating SLA with provider: ${provider}`);

    // Create SLA record in database
    const slaRecord = await db.createSLARecord({
      slaAddress,
      client: req.user.address || req.user.email,
      provider,
      metric,
      threshold: parseFloat(threshold),
      duration: parseInt(duration),
      clientPayment: parseFloat(clientPayment),
      providerStake: parseFloat(providerStake),
      status: "CREATED",
      transactionHash,
      createdBlockNumber,
    });

    res.json({
      success: true,
      message: "SLA created successfully",
      sla: slaRecord,
    });
  } catch (error) {
    logger.error(`Error creating SLA: ${error.message}`);
    res.status(500).json({ error: "Failed to create SLA" });
  }
});

/**
 * Resolve and update pending SLA address from transaction hash
 * POST /api/sla/resolve-address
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

    const rpcUrl = process.env.RPC_URL || "http://127.0.0.1:8545";
    const provider = new ethers.JsonRpcProvider(rpcUrl);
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
              resolvedAddress = parsed.args?.slaAddress || parsed.args?.[0] || null;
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
      const factoryAddress = process.env.SLA_FACTORY_ADDRESS || process.env.VITE_CONTRACT_ADDRESS;
      if (!factoryAddress || !ethers.isAddress(factoryAddress)) {
        return res.status(400).json({ error: "Factory address not configured for fallback resolution" });
      }

      const factoryAbi = [
        "function getDeployedSLAs() public view returns (address[])",
      ];
      const slaAbi = [
        "function getSLADetails() public view returns (address,address,string,uint256,uint256,uint8)",
      ];

      const factory = new ethers.Contract(factoryAddress, factoryAbi, provider);
      const deployed = await factory.getDeployedSLAs();

      const targetClient = (record.client_address || "").toLowerCase();
      const targetProvider = (record.provider_address || "").toLowerCase();
      const targetMetric = (record.metric_name || "").toLowerCase();
      const targetThreshold = Number(record.threshold || 0);

      for (const candidateAddress of deployed) {
        try {
          const candidate = new ethers.Contract(candidateAddress, slaAbi, provider);
          const details = await candidate.getSLADetails();
          const cClient = (details[0] || "").toLowerCase();
          const cProvider = (details[1] || "").toLowerCase();
          const cMetric = (details[2] || "").toLowerCase();
          const cThreshold = Number(details[3] || 0);

          if (
            cClient === targetClient &&
            cProvider === targetProvider &&
            cMetric === targetMetric &&
            cThreshold === targetThreshold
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
      return res.status(400).json({ error: "Could not resolve SLA address yet. Ensure contract is deployed and factory address is current." });
    }

    const updated = await db.updateSLAAddressById(recordId, resolvedAddress);

    res.json({
      success: true,
      updated: true,
      slaAddress: resolvedAddress,
      sla: updated,
    });
  } catch (error) {
    logger.error(`Error resolving SLA address: ${error.message}`);
    res.status(500).json({ error: "Failed to resolve SLA address" });
  }
});

/**
 * Record SLA event (accept, decline, funded, etc.)
 */
router.post("/events", authMiddleware, async (req, res) => {
  try {
    const { slaAddress, eventType, provider, client, amount } = req.body;

    if (!slaAddress || !eventType) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    logger.info(`Recording event for SLA ${slaAddress}: ${eventType}`);

    // Record in database
    const event = await db.recordEvent({
      slaAddress,
      eventType,
      provider: provider || req.user.address || req.user.email,
      client: client || req.user.address || req.user.email,
      details: JSON.stringify({ amount }),
    });

    // Update SLA status based on event
    let newStatus = null;
    if (eventType === "PROVIDER_DECLINED") {
      newStatus = "DECLINED";
    } else if (
      eventType === "PROVIDER_ACCEPTED" ||
      eventType === "CLIENT_FUNDED" ||
      eventType === "PROVIDER_FUNDED"
    ) {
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

    res.json({
      success: true,
      event,
    });
  } catch (error) {
    logger.error(`Error recording event: ${error.message}`);
    res.status(500).json({ error: "Failed to record event" });
  }
});

/**
 * Get SLA history
 */
router.get("/:slaId/history", authMiddleware, async (req, res) => {
  try {
    const { slaId } = req.params;

    // Query database for events
    const events = await db.getSLAEvents(slaId);

    res.json({
      success: true,
      count: events.length,
      history: events.map(evt => ({
        timestamp: new Date(evt.created_at),
        event: evt.event_type,
        details: evt.details,
      })),
    });
  } catch (error) {
    logger.error(`Error fetching SLA history: ${error.message}`);
    res.status(500).json({ error: "Failed to fetch SLA history" });
  }
});

/**
 * Check SLA deadline and settle if needed
 * POST /api/sla/:slaId/check-deadline
 */
router.post("/:slaId/check-deadline", authMiddleware, async (req, res) => {
  try {
    const { slaId } = req.params;

    logger.info(`Checking deadline for SLA ${slaId}`);

    // Get SLA from database
    const sla = await db.getSLARecord(slaId);
    if (!sla) {
      return res.status(404).json({ error: "SLA not found" });
    }

    // Check if duration has passed
    const createdAt = new Date(sla.created_at);
    const now = new Date();
    const elapsedSeconds = Math.floor((now - createdAt) / 1000);

    if (elapsedSeconds < sla.duration) {
      return res.json({
        success: false,
        message: "SLA period not yet ended",
        timeRemaining: sla.duration - elapsedSeconds,
        elapsedSeconds,
      });
    }

    // Call contract to check deadline
    const { ethers } = await import("ethers");
    const rpcUrl = process.env.RPC_URL || "http://127.0.0.1:8545";
    const provider = new ethers.JsonRpcProvider(rpcUrl);
    const privateKey = process.env.ORACLE_PRIVATE_KEY || 
      "0x59c6995e6f3789eca1bde2eddcabbb1742f7ee6f13d39fefc959d8269c5f0b6e";
    
    const signer = new ethers.Wallet(privateKey, provider);

    const SLA_CONTRACT_ABI = [
      "function checkDeadline() public",
      "function status() public view returns (uint8)",
    ];

    const slaContract = new ethers.Contract(slaId, SLA_CONTRACT_ABI, signer);
    const tx = await slaContract.checkDeadline();
    const receipt = await tx.wait();

    // Update database status to SUCCESS
    await db.updateSLAStatus(slaId, "SUCCESS", new Date());

    // Record settlement event
    await db.recordEvent({
      slaAddress: slaId,
      eventType: "SLA_SETTLED_SUCCESS",
      provider: sla.provider_address,
      client: sla.client_address,
    });

    res.json({
      success: true,
      message: "SLA settled successfully",
      transactionHash: receipt.transactionHash,
      status: "SUCCESS",
    });
  } catch (error) {
    logger.error(`Failed to check deadline: ${error.message}`);
    res.status(500).json({ error: error.message });
  }
});

/**
 * Check for SLA breaches
 * POST /api/sla/:slaId/check-breach
 */
router.post("/:slaId/check-breach", authMiddleware, async (req, res) => {
  try {
    const { slaId } = req.params;

    logger.info(`Checking breaches for SLA ${slaId}`);

    // Get SLA from database
    const sla = await db.getSLARecord(slaId);
    if (!sla) {
      return res.status(404).json({ error: "SLA not found" });
    }

    // Get metrics to check for breaches
    const metrics = await db.getMetricsForSLA(slaId, 1000);
    const breaches = metrics.filter(m => m.metric_value < sla.threshold);
    const breachPercentage = metrics.length > 0 ? (breaches.length / metrics.length) * 100 : 0;

    // Breach threshold is 3 consecutive breaches
    const recentMetrics = metrics.slice(-3);
    const hasConsecutiveBreaches = recentMetrics.length === 3 && 
                                   recentMetrics.every(m => m.metric_value < sla.threshold);

    if (hasConsecutiveBreaches || breachPercentage > 50) {
      // Call contract to trigger breach
      const { ethers } = await import("ethers");
      const rpcUrl = process.env.RPC_URL || "http://127.0.0.1:8545";
      const provider = new ethers.JsonRpcProvider(rpcUrl);
      const privateKey = process.env.ORACLE_PRIVATE_KEY || 
        "0x59c6995e6f3789eca1bde2eddcabbb1742f7ee6f13d39fefc959d8269c5f0b6e";
      
      const signer = new ethers.Wallet(privateKey, provider);

      const SLA_CONTRACT_ABI = [
        "function checkBreach() public",
        "function status() public view returns (uint8)",
      ];

      const slaContract = new ethers.Contract(slaId, SLA_CONTRACT_ABI, signer);
      const tx = await slaContract.checkBreach();
      const receipt = await tx.wait();

      // Update database status to BREACHED
      await db.updateSLAStatus(slaId, "BREACHED", new Date());

      // Record breach event
      await db.recordEvent({
        slaAddress: slaId,
        eventType: "SLA_BREACHED",
        client: sla.client_address,
        provider: sla.provider_address,
        breachCount: breaches.length,
      });

      return res.json({
        success: true,
        breached: true,
        message: "SLA has been breached - provider stake forfeited to client",
        transactionHash: receipt.transactionHash,
        breachDetails: {
          consecutiveBreaches: hasConsecutiveBreaches,
          breachCount: breaches.length,
          breachPercentage: Math.round(breachPercentage * 100) / 100,
          totalMetrics: metrics.length,
        },
        settlement: {
          clientReceives: sla.payment_amount + sla.provider_stake,
          providerReceives: 0,
          reason: "Provider failed to meet SLA threshold",
        },
      });
    }

    res.json({
      success: true,
      breached: false,
      message: "SLA has not breached yet",
      breachDetails: {
        consecutiveBreaches: hasConsecutiveBreaches,
        breachCount: breaches.length,
        breachPercentage: Math.round(breachPercentage * 100) / 100,
        totalMetrics: metrics.length,
      },
    });
  } catch (error) {
    logger.error(`Failed to check breach: ${error.message}`);
    res.status(500).json({ error: error.message });
  }
});

/**
 * Admin settlement controller
 * POST /api/sla/:slaId/admin-settle
 * body: { decision: "BREACHED" | "SUCCESS" }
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

    const terminalStatuses = new Set(["BREACHED", "SUCCESS", "RESOLVED", "DECLINED"]);
    if (terminalStatuses.has((sla.status || "").toUpperCase())) {
      return res.status(400).json({
        error: "SLA is already over and cannot be settled again",
        details: `Current status is ${sla.status}. Settlement is single-execution only.`,
      });
    }

    if (!ethers.isAddress(slaId)) {
      return res.status(400).json({ error: "SLA address is not on-chain yet; cannot settle" });
    }

    const signer = getOracleSigner();
    const contract = new ethers.Contract(
      slaId,
      [
        "function client() public view returns (address)",
        "function provider() public view returns (address)",
        "function arbitrator() public view returns (address)",
        "function status() public view returns (uint8)",
        "function disputeStatus() public view returns (uint8)",
        "function initiateSLADispute(string memory _reason) public",
        "function resolveDispute(bool _isClientWinner) public",
        "function adminSettle(bool _isClientWinner, string memory _reason) public",
        "function checkBreach() public",
        "function checkDeadline() public",
      ],
      signer,
    );

    let tx = null;
    let receipt = null;
    let executionMode = "CONDITION_BASED";
    const totalPool = Number(sla.payment_amount || 0) + Number(sla.provider_stake || 0);
    let contractBalanceWei = "0";

    try {
      const onChainBalance = await signer.provider.getBalance(slaId);
      contractBalanceWei = onChainBalance.toString();
    } catch {
      contractBalanceWei = "0";
    }

    const onChainStatus = Number(await contract.status());
    if ([3, 4, 6].includes(onChainStatus)) {
      return res.status(400).json({
        error: "SLA is already over on-chain and cannot be settled again",
        details: `On-chain status is ${onChainStatus} (terminal).`,
      });
    }

    // 1) Try standard condition-based settlement first
    try {
      if (decision === "BREACHED") {
        tx = await contract.checkBreach();
      } else {
        tx = await contract.checkDeadline();
      }
    } catch (conditionErr) {
      // 2) Try explicit admin override if contract supports it
      try {
        const reason =
          decision === "BREACHED"
            ? "Admin override settlement: breached"
            : "Admin override settlement: successful";
        tx = await contract.adminSettle(decision === "BREACHED", reason);
        executionMode = "ADMIN_OVERRIDE";
      } catch (adminOverrideErr) {
        // 3) Fallback to dispute resolution only if signer equals legacy arbitrator/client
        try {
          const onChainClient = (await contract.client()).toLowerCase();
          const signerAddress = signer.address.toLowerCase();

          if (signerAddress !== onChainClient) {
            throw new Error(
              `Fallback dispute resolution requires arbitrator/client signer (${onChainClient}), but current signer is ${signer.address}.`,
            );
          }

          const currentDisputeStatus = Number(await contract.disputeStatus()); // 0 NONE, 1 PENDING
          if (currentDisputeStatus !== 1) {
            const reason =
              decision === "BREACHED"
                ? "Admin override: settle as breached"
                : "Admin override: settle as successful";
            const initTx = await contract.initiateSLADispute(reason);
            await initTx.wait();
          }

          tx = await contract.resolveDispute(decision === "BREACHED");
          executionMode = "DISPUTE_FALLBACK";
        } catch (disputeErr) {
          const onChainArbitrator = (await contract.arbitrator()).toLowerCase();
          const signerAddress = signer.address.toLowerCase();
          throw new Error(
            `Escrow-only settlement failed. No external wallet payout is allowed. Contract balance is ${ethers.formatEther(contractBalanceWei)} ETH, expected escrow pool is ${totalPool} ETH. Condition error: ${conditionErr.message}. Admin override error: ${adminOverrideErr.message}. Dispute fallback error: ${disputeErr.message}. Current signer: ${signer.address}. Contract arbitrator: ${onChainArbitrator}. Legacy dispute fallback requires client signer: ${await contract.client()}.`,
          );
        }
      }
    }

    if (!receipt) {
      receipt = await tx.wait();
    }

    const nextStatus = decision === "BREACHED" ? "BREACHED" : "SUCCESS";
    await db.updateSLAStatus(slaId, nextStatus, new Date());
    await db.recordEvent({
      slaAddress: slaId,
      eventType: `ADMIN_SETTLED_${nextStatus}`,
      provider: sla.provider_address,
      client: sla.client_address,
      details: {
        decision,
        admin: req.user.address,
        transactionHash: receipt.transactionHash,
        executionMode,
      },
    });

    res.json({
      success: true,
      message: `SLA settled as ${nextStatus}`,
      transactionHash: receipt.transactionHash,
      status: nextStatus,
      executionMode,
      payout: {
        clientReceives: nextStatus === "BREACHED" ? totalPool : 0,
        providerReceives: nextStatus === "SUCCESS" ? totalPool : 0,
      },
      escrow: {
        contractAddress: slaId,
        contractBalanceWei,
        contractBalanceEth: ethers.formatEther(contractBalanceWei),
      },
      note: "Settlement executed from SLA escrow only. No admin/oracle wallet payout path is used.",
    });
  } catch (error) {
    logger.error(`Admin settle failed: ${error.message}`);
    res.status(500).json({
      error:
        "Settlement could not be executed on-chain for selected decision. This contract only allows breach/success settlement when its conditions are met.",
      details: error.message,
    });
  }
});

/**
 * Get SLA settlement details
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
    const now = new Date();
    const elapsedSeconds = Math.floor((now - createdAt) / 1000);
    const percentComplete = Math.min(100, Math.floor((elapsedSeconds / sla.duration) * 100));

    // Get metrics to determine compliance
    const metrics = await db.getMetricsForSLA(slaId, 1000);
    const breaches = metrics.filter(m => m.metric_value < sla.threshold);
    const compliance = metrics.length > 0
      ? (1 - (breaches.length / metrics.length)) * 100
      : 0;

    // Determine settlement outcome
    let settlementOutcome = "PENDING";
    let clientAmount = 0;
    let providerAmount = 0;
    let reason = "";

    if (sla.status === "BREACHED") {
      settlementOutcome = "BREACHED";
      clientAmount = sla.payment_amount + sla.provider_stake;
      providerAmount = 0;
      reason = "Provider failed to meet SLA threshold - stake forfeited";
    } else if (sla.status === "SUCCESS" || elapsedSeconds >= sla.duration) {
      settlementOutcome = "SUCCESS";
      clientAmount = 0;
      providerAmount = sla.payment_amount + sla.provider_stake;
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
        duration: sla.duration,
        elapsedSeconds,
        percentComplete,
        compliance: Math.round(compliance * 100) / 100,
        metricsSubmitted: metrics.length,
        clientPayment: sla.payment_amount,
        providerStake: sla.provider_stake,
      },
      settlement: {
        outcome: settlementOutcome,
        reason,
        eligible: elapsedSeconds >= sla.duration,
        timeRemaining: Math.max(0, sla.duration - elapsedSeconds),
        clientReceives: clientAmount,
        providerReceives: providerAmount,
        totalPool: sla.payment_amount + sla.provider_stake,
      },
    });
  } catch (error) {
    logger.error(`Failed to get settlement details: ${error.message}`);
    res.status(500).json({ error: error.message });
  }
});

/**
 * Delete SLA - only by creator before acceptance
 */
router.delete("/:slaId", authMiddleware, async (req, res) => {
  try {
    const { slaId } = req.params;
    const userAddress = req.user.address || req.user.email;

    logger.info(`Deleting SLA ${slaId} by ${userAddress}`);

    const deleted = await db.deleteSLA(slaId, userAddress);

    if (!deleted) {
      return res.status(404).json({ error: "SLA not found" });
    }

    res.json({
      success: true,
      message: "SLA deleted successfully",
      deleted,
    });
  } catch (error) {
    logger.error(`Error deleting SLA: ${error.message}`);
    res.status(400).json({ error: error.message });
  }
});

export default router;
