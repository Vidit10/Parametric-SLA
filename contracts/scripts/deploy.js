const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  const [deployer] = await ethers.getSigners();
  const network = await ethers.provider.getNetwork();
  const balance = await ethers.provider.getBalance(deployer.address);

  console.log("Parametric SLA - contract deployment");
  console.log("-------------------------------------");
  console.log(`Network:   ${network.name} (chain id ${network.chainId})`);
  console.log(`Deployer:  ${deployer.address}`);
  console.log(`Balance:   ${ethers.formatEther(balance)} ETH`);

  const SLAFactory = await ethers.getContractFactory("SLAFactory");
  const slaFactory = await SLAFactory.deploy();
  await slaFactory.waitForDeployment();

  const factoryAddress = await slaFactory.getAddress();
  const blockNumber = await ethers.provider.getBlockNumber();
  const feeData = await ethers.provider.getFeeData();

  console.log(`SLAFactory deployed to: ${factoryAddress}`);

  const deploymentInfo = {
    network: network.name,
    chainId: Number(network.chainId),
    deployer: deployer.address,
    slaFactory: factoryAddress,
    deploymentTime: new Date().toISOString(),
    blockNumber: String(blockNumber),
    gasPrice: feeData.gasPrice ? feeData.gasPrice.toString() : null,
  };

  const deploymentPath = path.join(__dirname, "../deployments.json");
  fs.writeFileSync(deploymentPath, JSON.stringify(deploymentInfo, null, 2));
  console.log(`Deployment info written to ${deploymentPath}`);

  console.log("\nUpdate your environment files with:");
  console.log(`  frontend/.env  -> VITE_CONTRACT_ADDRESS=${factoryAddress}`);
  console.log(`  backend/.env   -> SLA_FACTORY_ADDRESS=${factoryAddress}`);

  if (network.name !== "hardhat" && network.name !== "localhost" && network.name !== "ganache") {
    console.log("\nVerify the contract on the block explorer with:");
    console.log(`  npx hardhat verify --network ${network.name} ${factoryAddress}`);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(`Deployment failed: ${error.message}`);
    process.exit(1);
  });
