/**
 * Deployment helper - Ensures contract is deployed on startup
 */

import { ethers } from "ethers";
import { SLA_FACTORY_ABI } from "../contracts/abi.js";

/**
 * Check if the contract at the given address is a valid SLAFactory
 * @param {ethers.Provider} provider 
 * @param {string} address 
 * @returns {Promise<boolean>}
 */
export async function isValidSLAFactory(provider, address) {
  try {
    if (!ethers.isAddress(address)) {
      return false;
    }

    const code = await provider.getCode(address);
    if (code === "0x") {
      console.log("❌ No contract found at address:", address);
      return false;
    }

    // Try to call a read-only method to verify it's the right contract
    const contract = new ethers.Contract(address, SLA_FACTORY_ABI, provider);
    const count = await contract.getSLACount();
    console.log("✅ Valid SLAFactory found with", count.toString(), "SLAs");
    return true;
  } catch (error) {
    console.log("❌ Contract validation failed:", error.message);
    return false;
  }
}

/**
 * Deploy SLAFactory contract on Hardhat network
 * @param {ethers.Signer} signer 
 * @returns {Promise<string>} - Deployed contract address
 */
export async function deploySLAFactory(signer) {
  try {
    console.log("🚀 Deploying SLAFactory...");
    
    const factory = await signer.provider.getCode("0x0000000000000000000000000000000000000000");
    console.log("Network check - genesis block accessible");

    // Import the ABI and bytecode
    // Since we can't import Hardhat artifacts directly in browser, we'll need to
    // make a request to the backend to deploy
    
    const response = await fetch("/api/deploy", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    });

    if (!response.ok) {
      throw new Error(`Deploy request failed: ${response.statusText}`);
    }

    const result = await response.json();
    console.log("✅ Contract deployed at:", result.address);
    return result.address;
  } catch (error) {
    console.error("❌ Deployment failed:", error.message);
    throw error;
  }
}

/**
 * Ensure SLAFactory is deployed and accessible
 * @param {ethers.Signer} signer 
 * @returns {Promise<string>} - Valid contract address
 */
export async function ensureSLAFactoryDeployed(signer) {
  const currentAddress = import.meta.env.VITE_CONTRACT_ADDRESS;
  
  try {
    if (currentAddress && await isValidSLAFactory(signer.provider, currentAddress)) {
      console.log("✅ Contract at configured address is valid");
      return currentAddress;
    }
  } catch (error) {
    console.log("⚠️ Configured address is invalid:", error.message);
  }

  // If we get here, contract is not deployed or invalid
  console.log("🔄 Attempting to deploy contract...");
  
  try {
    const newAddress = await deploySLAFactory(signer);
    console.log("💾 New contract address:", newAddress);
    console.log("⚠️ Update your .env file with: VITE_CONTRACT_ADDRESS=" + newAddress);
    return newAddress;
  } catch (error) {
    console.error("❌ Could not deploy contract:", error.message);
    throw new Error("Failed to ensure SLAFactory deployment. Check console for details.");
  }
}
