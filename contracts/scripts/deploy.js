const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  console.log("\n╔════════════════════════════════════════════╗");
  console.log("║   🚀 Parametric SLA Smart Contract Deploy  ║");
  console.log("╚════════════════════════════════════════════╝\n");

  // Get signers
  const [deployer] = await ethers.getSigners();
  console.log(`📌 Deploying with account: ${deployer.address}`);

  const balance = await ethers.provider.getBalance(deployer.address);
  console.log(`💰 Account balance: ${ethers.formatEther(balance)} ETH`);

  const network = await ethers.provider.getNetwork();
  console.log(`🌐 Network: ${network.name} (Chain ID: ${network.chainId})\n`);

  try {
    // Deploy SLAContract (if needed for testing)
    console.log("📦 Compiling contracts...");
    const SLAContract = await ethers.getContractFactory("SLAContract");
    const SLAFactory = await ethers.getContractFactory("SLAFactory");
    console.log("✅ Contracts compiled\n");

    // Deploy SLAFactory
    console.log("📋 Deploying SLAFactory...");
    const slaFactory = await SLAFactory.deploy();
    await slaFactory.waitForDeployment();
    const factoryAddress = await slaFactory.getAddress();
    console.log(`✅ SLAFactory deployed to: ${factoryAddress}\n`);

    // Verify deployment
    console.log("🔍 Verifying deployment...");
    const count = await slaFactory.getSLACount();
    console.log(`   Current SLA count: ${count}\n`);

    // Log deployment details
    console.log("╔════════════════════════════════════════════╗");
    console.log("║         DEPLOYMENT SUMMARY                 ║");
    console.log("╚════════════════════════════════════════════╝");
    console.log(`\n📍 Contract Addresses:`);
    console.log(`   SLAFactory:  ${factoryAddress}`);
    console.log(`   Deployer:    ${deployer.address}`);
    console.log(`   Network:     ${network.name}`);
    console.log(`   Chain ID:    ${network.chainId}`);
    console.log(`   Timestamp:   ${new Date().toISOString()}`);

    console.log("\n💾 Update your .env files with:\n");
    console.log(`   VITE_CONTRACT_ADDRESS=${factoryAddress}`);
    console.log(`   REACT_APP_CONTRACT_ADDRESS=${factoryAddress}`);
    console.log(`   SLA_FACTORY_ADDRESS=${factoryAddress}\n`);

    // Save deployment info
    const gasPrice = await ethers.provider.getFeeData();
    const deploymentInfo = {
      network: network.name,
      chainId: Number(network.chainId),
      deployer: deployer.address,
      slaFactory: factoryAddress,
      deploymentTime: new Date().toISOString(),
      blockNumber: (await ethers.provider.getBlockNumber()).toString(),
      gasPrice: gasPrice.gasPrice ? gasPrice.gasPrice.toString() : "unknown",
    };

    const deploymentPath = path.join(__dirname, "../deployments.json");
    fs.writeFileSync(deploymentPath, JSON.stringify(deploymentInfo, null, 2));
    console.log(`📄 Deployment info saved to: deployments.json`);

    // Create frontend .env update script
    const frontendEnvPath = path.join(__dirname, "../../frontend/.env.local");
    console.log(`\n📝 You can update ${frontendEnvPath} with:`);
    console.log(`   VITE_CONTRACT_ADDRESS=${factoryAddress}`);

    console.log("\n✅ Deployment completed successfully!\n");
    console.log("🎯 Next steps:");
    console.log("   1. Copy the contract address above");
    console.log("   2. Update frontend/.env.local with VITE_CONTRACT_ADDRESS");
    console.log("   3. Update backend/.env.local with SLA_FACTORY_ADDRESS");
    console.log("   4. Restart frontend and backend services\n");
  } catch (error) {
    console.error("\n❌ Deployment failed:");
    console.error(error.message);
    process.exit(1);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
