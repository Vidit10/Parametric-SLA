const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("SLAContract", function () {
  let slaFactory;
  let slaContract;
  let client;
  let provider;

  beforeEach(async function () {
    [client, provider] = await ethers.getSigners();

    const SLAFactory = await ethers.getContractFactory("SLAFactory");
    slaFactory = await SLAFactory.deploy();

    // Create an SLA
    const tx = await slaFactory.connect(client).createSLA(
      provider.address,
      "uptime",
      95,
      30 * 24 * 60 * 60, // 30 days in seconds
      ethers.parseEther("10"),
      ethers.parseEther("5"),
    );

    const receipt = await tx.wait();
    const slaAddress = receipt.logs[0].address;

    const SLAContract = await ethers.getContractFactory("SLAContract");
    slaContract = SLAContract.attach(slaAddress);
  });

  it("should create an SLA contract", async function () {
    const details = await slaContract.getSLADetails();
    expect(details[0]).to.equal(client.address);
    expect(details[1]).to.equal(provider.address);
    expect(details[2]).to.equal("uptime");
  });

  it("should allow client to deposit funds", async function () {
    await slaContract.connect(client).depositClientFunds({
      value: ethers.parseEther("10"),
    });

    const details = await slaContract.getSLADetails();
    expect(details[5]).to.equal(1); // FUNDED or ACTIVE status
  });

  it("should allow provider to deposit stake", async function () {
    await slaContract.connect(provider).depositProviderStake({
      value: ethers.parseEther("5"),
    });

    const details = await slaContract.getSLADetails();
    expect(details[5]).to.equal(1); // Status should be FUNDED
  });

  it("should activate SLA when both parties fund", async function () {
    await slaContract.connect(client).depositClientFunds({
      value: ethers.parseEther("10"),
    });

    await slaContract.connect(provider).depositProviderStake({
      value: ethers.parseEther("5"),
    });

    const details = await slaContract.getSLADetails();
    expect(details[5]).to.equal(2); // ACTIVE status
  });
});
