/**
 * Deployment Routes
 * Handles contract deployment and verification
 */

const express = require("express");
const router = express.Router();
const { ethers } = require("ethers");
const fs = require("fs");
const path = require("path");

// Store deployed address in memory (will be lost on restart)
let deployedFactoryAddress = null;

/**
 * POST /api/deploy
 * Deploy SLAFactory contract on Hardhat network
 */
router.post("/", async (req, res) => {
  try {
    console.log("📥 Deploy request received");

    // Check if already deployed
    if (deployedFactoryAddress) {
      console.log("✅ Factory already deployed at:", deployedFactoryAddress);
      return res.json({ address: deployedFactoryAddress });
    }

    // Get Hardhat provider
    const provider = new ethers.JsonRpcProvider(process.env.RPC_URL || "http://localhost:8545");
    
    // Get the first account
    const privateKey = process.env.PRIVATE_KEY;
    if (!privateKey) {
      return res.status(400).json({ error: "PRIVATE_KEY not configured" });
    }

    const signer = new ethers.Wallet(privateKey, provider);
    console.log("👤 Deploying with account:", signer.address);

    // Get ABIs - they're stored in a shared location
    let SLAFactoryABI, SLAContractABI;
    try {
      // Try to load from compiled artifacts
      const artifactPath = path.join(__dirname, "../../contracts/artifacts/contracts/SLAFactory.sol/SLAFactory.json");
      if (fs.existsSync(artifactPath)) {
        const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf-8"));
        SLAFactoryABI = artifact.abi;
        SLAFactoryBytecode = artifact.bytecode;
        console.log("✅ Loaded SLAFactory from artifacts");
      } else {
        // Fallback: use hardcoded ABI
        console.log("⚠️ Using fallback ABI (contracts may not match)");
        SLAFactoryABI = require("../contracts/slaFactoryABI.json");
      }
    } catch (error) {
      console.error("❌ Could not load ABI:", error.message);
      return res.status(500).json({ error: "Could not load contract ABI" });
    }

    // For now, return an error asking user to deploy manually
    return res.status(501).json({
      error: "Auto-deployment not yet configured. Please deploy contracts manually.",
      instructions: "Run: cd contracts && npx hardhat run scripts/deploy.js --network localhost",
    });
  } catch (error) {
    console.error("❌ Deployment error:", error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/deploy/verify
 * Verify if a contract is deployed at an address
 */
router.get("/verify", async (req, res) => {
  try {
    const { address } = req.query;

    if (!address || !ethers.isAddress(address)) {
      return res.status(400).json({ error: "Invalid address" });
    }

    const provider = new ethers.JsonRpcProvider(process.env.RPC_URL || "http://localhost:8545");
    const code = await provider.getCode(address);

    const isDeployed = code !== "0x";
    console.log(`📍 Contract at ${address}: ${isDeployed ? "✅ Deployed" : "❌ Not deployed"}`);

    res.json({ address, isDeployed, codeLength: code.length });
  } catch (error) {
    console.error("❌ Verification error:", error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
