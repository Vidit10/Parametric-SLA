import express from "express";
import { ethers } from "ethers";
import config from "../../config/oracle.config.js";
import logger from "../logger.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { getProvider, getOracleSigner, getFactoryContract, getSLAContract } from "../blockchain.js";

const router = express.Router();

/**
 * GET /api/oracle/status
 * Reports the configured oracle signer and on-chain monitoring state.
 */
router.get("/status", authMiddleware, async (req, res) => {
  try {
    const signer = getOracleSigner();
    const provider = getProvider();
    const balance = await provider.getBalance(signer.address);

    let totalSLAs = 0;
    let activeSLAs = 0;

    try {
      const factory = getFactoryContract(provider);
      const addresses = await factory.getDeployedSLAs();
      totalSLAs = addresses.length;

      for (const address of addresses) {
        const sla = getSLAContract(address, provider);
        const status = Number(await sla.status());
        if (status === 2) {
          activeSLAs += 1;
        }
      }
    } catch (chainError) {
      logger.warn(`Oracle status: could not read factory state: ${chainError.message}`);
    }

    res.json({
      success: true,
      status: {
        oracleAddress: signer.address,
        balanceEth: ethers.formatEther(balance),
        rpcUrl: config.rpcUrl,
        chainId: config.chainId,
        factoryAddress: config.slaFactoryAddress || null,
        oracleEnabled: config.enabled,
        metricIntervalMs: config.oracleInterval,
        totalSLAs,
        activeSLAs,
        uptime: process.uptime(),
      },
    });
  } catch (error) {
    logger.error(`Error getting oracle status: ${error.message}`);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/oracle/config
 */
router.get("/config", authMiddleware, (req, res) => {
  res.json({
    success: true,
    config: {
      rpcUrl: config.rpcUrl,
      chainId: config.chainId,
      factoryAddress: config.slaFactoryAddress || null,
      oracleEnabled: config.enabled,
      metricIntervalMs: config.oracleInterval,
      deadlineCheckIntervalMs: config.deadlineCheckInterval,
      logLevel: config.logLevel,
    },
  });
});

/**
 * GET /api/oracle/balance
 */
router.get("/balance", authMiddleware, async (req, res) => {
  try {
    const signer = getOracleSigner();
    const balanceWei = await getProvider().getBalance(signer.address);

    res.json({
      success: true,
      oracle: {
        address: signer.address,
        balanceWei: balanceWei.toString(),
        balanceEth: ethers.formatEther(balanceWei),
      },
    });
  } catch (error) {
    logger.error(`Error getting oracle balance: ${error.message}`);
    res.status(500).json({ error: error.message });
  }
});

export default router;
