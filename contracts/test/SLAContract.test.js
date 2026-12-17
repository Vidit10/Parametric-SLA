const { expect } = require("chai");
const { ethers } = require("hardhat");

const STATUS = {
  CREATED: 0n,
  FUNDED: 1n,
  ACTIVE: 2n,
  BREACHED: 3n,
  SUCCESS: 4n,
  DISPUTED: 5n,
  RESOLVED: 6n,
  DECLINED: 7n,
};

const DURATION = 30 * 24 * 60 * 60; // 30 days
const CLIENT_PAYMENT = ethers.parseEther("10");
const PROVIDER_STAKE = ethers.parseEther("5");

async function deployFixture() {
  const [deployer, client, provider, outsider] = await ethers.getSigners();

  const Factory = await ethers.getContractFactory("SLAFactory");
  const factory = await Factory.deploy();
  await factory.waitForDeployment();

  const tx = await factory
    .connect(client)
    .createSLA(provider.address, "uptime", 95, DURATION, CLIENT_PAYMENT, PROVIDER_STAKE);
  const receipt = await tx.wait();

  const deployedEvent = receipt.logs
    .map((log) => {
      try {
        return factory.interface.parseLog(log);
      } catch {
        return null;
      }
    })
    .find((parsed) => parsed && parsed.name === "SLADeployed");

  const slaAddress = deployedEvent.args.slaAddress;
  const SLA = await ethers.getContractFactory("SLAContract");
  const sla = SLA.attach(slaAddress);

  return { deployer, client, provider, outsider, factory, sla, slaAddress };
}

async function activate(sla, client, provider) {
  await sla.connect(client).depositClientFunds({ value: CLIENT_PAYMENT });
  await sla.connect(provider).depositProviderStake({ value: PROVIDER_STAKE });
}

async function increaseTime(seconds) {
  await ethers.provider.send("evm_increaseTime", [seconds]);
  await ethers.provider.send("evm_mine", []);
}

describe("SLAFactory", function () {
  it("deploys a factory owned by the deployer", async function () {
    const { deployer, factory } = await deployFixture();
    expect(await factory.owner()).to.equal(deployer.address);
  });

  it("creates an SLA and indexes it for both parties", async function () {
    const { client, provider, factory, sla, slaAddress } = await deployFixture();

    expect(await factory.getSLACount()).to.equal(1n);
    expect(await factory.getSLAByIndex(0)).to.equal(slaAddress);
    expect(await factory.getUserSLAs(client.address)).to.deep.equal([slaAddress]);
    expect(await factory.getUserSLAs(provider.address)).to.deep.equal([slaAddress]);

    const details = await sla.getSLADetails();
    expect(details[0]).to.equal(client.address);
    expect(details[1]).to.equal(provider.address);
    expect(details[2]).to.equal("uptime");
    expect(details[3]).to.equal(95n);
    expect(details[5]).to.equal(STATUS.CREATED);
  });

  it("rejects invalid SLA parameters", async function () {
    const { client, provider, factory } = await deployFixture();

    await expect(
      factory.connect(client).createSLA(ethers.ZeroAddress, "uptime", 95, DURATION, CLIENT_PAYMENT, PROVIDER_STAKE),
    ).to.be.revertedWith("Invalid provider");

    await expect(
      factory.connect(client).createSLA(client.address, "uptime", 95, DURATION, CLIENT_PAYMENT, PROVIDER_STAKE),
    ).to.be.revertedWith("Provider cannot be client");

    await expect(
      factory.connect(client).createSLA(provider.address, "", 95, DURATION, CLIENT_PAYMENT, PROVIDER_STAKE),
    ).to.be.revertedWith("Metric required");

    await expect(
      factory.connect(client).createSLA(provider.address, "uptime", 95, 0, CLIENT_PAYMENT, PROVIDER_STAKE),
    ).to.be.revertedWith("Duration must be positive");

    await expect(
      factory.connect(client).createSLA(provider.address, "uptime", 95, DURATION, 0, PROVIDER_STAKE),
    ).to.be.revertedWith("Client payment must be positive");

    await expect(
      factory.connect(client).createSLA(provider.address, "uptime", 95, DURATION, CLIENT_PAYMENT, 0),
    ).to.be.revertedWith("Provider stake must be positive");
  });
});

describe("SLAContract funding", function () {
  it("moves to FUNDED when the client deposits and ACTIVE when the provider deposits", async function () {
    const { client, provider, sla } = await deployFixture();

    await sla.connect(client).depositClientFunds({ value: CLIENT_PAYMENT });
    expect(await sla.status()).to.equal(STATUS.FUNDED);
    expect(await sla.clientFunded()).to.equal(true);

    await sla.connect(provider).depositProviderStake({ value: PROVIDER_STAKE });
    expect(await sla.status()).to.equal(STATUS.ACTIVE);
    expect(await sla.providerFunded()).to.equal(true);
    expect(await sla.getBalance()).to.equal(CLIENT_PAYMENT + PROVIDER_STAKE);
  });

  it("rejects deposits from the wrong party or with the wrong amount", async function () {
    const { client, provider, outsider, sla } = await deployFixture();

    await expect(
      sla.connect(outsider).depositClientFunds({ value: CLIENT_PAYMENT }),
    ).to.be.revertedWith("Only client can call this");

    await expect(
      sla.connect(client).depositClientFunds({ value: ethers.parseEther("1") }),
    ).to.be.revertedWith("Incorrect payment amount");

    await expect(
      sla.connect(provider).depositProviderStake({ value: ethers.parseEther("1") }),
    ).to.be.revertedWith("Incorrect stake amount");
  });

  it("accepts an SLA and stake in a single payable transaction", async function () {
    const { client, provider, sla } = await deployFixture();

    await sla.connect(client).depositClientFunds({ value: CLIENT_PAYMENT });

    await expect(
      sla.connect(provider).acceptSLA({ value: PROVIDER_STAKE }),
    ).to.emit(sla, "ProviderAccepted");

    expect(await sla.status()).to.equal(STATUS.ACTIVE);
  });

  it("refunds the client when the provider declines", async function () {
    const { client, provider, sla } = await deployFixture();

    await sla.connect(client).depositClientFunds({ value: CLIENT_PAYMENT });
    const balanceBefore = await ethers.provider.getBalance(client.address);

    // The provider pays the gas for declineSLA, so the client's balance change is exactly the refund.
    await sla.connect(provider).declineSLA();

    const balanceAfter = await ethers.provider.getBalance(client.address);
    expect(balanceAfter - balanceBefore).to.equal(CLIENT_PAYMENT);
    expect(await sla.status()).to.equal(STATUS.DECLINED);
    expect(await sla.getBalance()).to.equal(0n);
  });
});

describe("SLAContract metrics and settlement", function () {
  it("only allows the arbitrator (oracle) to submit metrics", async function () {
    const { deployer, client, provider, outsider, sla } = await deployFixture();
    await activate(sla, client, provider);

    await expect(sla.connect(client).updateMetric(99)).to.be.revertedWith("Only arbitrator can call this");
    await expect(sla.connect(provider).updateMetric(99)).to.be.revertedWith("Only arbitrator can call this");
    await expect(sla.connect(outsider).updateMetric(99)).to.be.revertedWith("Only arbitrator can call this");

    await expect(sla.connect(deployer).updateMetric(99)).to.emit(sla, "MetricUpdated");
    expect(await sla.currentMetricValue()).to.equal(99n);
  });

  it("tracks the arithmetic mean and compliance rate", async function () {
    const { deployer, client, provider, sla } = await deployFixture();
    await activate(sla, client, provider);

    await sla.connect(deployer).updateMetric(90);
    await sla.connect(deployer).updateMetric(100);
    await sla.connect(deployer).updateMetric(98);

    expect(await sla.avgMetricValue()).to.equal(96n); // (90 + 100 + 98) / 3
    expect(await sla.metricCount()).to.equal(3n);

    const performance = await sla.getPerformanceMetrics();
    expect(performance[0]).to.equal(3n);
    expect(performance[1]).to.equal(2n);
    expect(performance[2]).to.equal(1n);
    expect(performance[3]).to.equal(66n);
  });

  it("settles in favour of the client after three consecutive breaches", async function () {
    const { deployer, client, provider, sla } = await deployFixture();
    await activate(sla, client, provider);

    await sla.connect(deployer).updateMetric(99);
    await sla.connect(deployer).updateMetric(90);
    await sla.connect(deployer).updateMetric(91);
    expect(await sla.status()).to.equal(STATUS.ACTIVE); // only two consecutive breaches

    const clientBefore = await ethers.provider.getBalance(client.address);
    await sla.connect(deployer).updateMetric(92); // third consecutive breach

    expect(await sla.status()).to.equal(STATUS.BREACHED);
    expect(await sla.settled()).to.equal(true);
    expect(await sla.getBalance()).to.equal(0n);

    const clientAfter = await ethers.provider.getBalance(client.address);
    expect(clientAfter - clientBefore).to.equal(CLIENT_PAYMENT + PROVIDER_STAKE);
  });

  it("resets the consecutive breach counter after a passing metric", async function () {
    const { deployer, client, provider, sla } = await deployFixture();
    await activate(sla, client, provider);

    await sla.connect(deployer).updateMetric(90);
    await sla.connect(deployer).updateMetric(90);
    await sla.connect(deployer).updateMetric(99); // resets streak
    await sla.connect(deployer).updateMetric(90);
    await sla.connect(deployer).updateMetric(90);

    expect(await sla.status()).to.equal(STATUS.ACTIVE);
    expect(await sla.breachCount()).to.equal(2n);
    expect(await sla.totalBreaches()).to.equal(4n);
  });

  it("allows anyone to trigger checkBreach once the threshold is met", async function () {
    const { deployer, client, provider, outsider, sla } = await deployFixture();
    await activate(sla, client, provider);

    await expect(sla.connect(outsider).checkBreach()).to.be.revertedWith("Breach threshold not reached");

    await sla.connect(deployer).updateMetric(90);
    await sla.connect(deployer).updateMetric(90);
    await sla.connect(deployer).updateMetric(90);

    expect(await sla.status()).to.equal(STATUS.BREACHED);
  });

  it("settles in favour of the provider after the SLA period ends", async function () {
    const { deployer, client, provider, sla } = await deployFixture();
    await activate(sla, client, provider);

    await sla.connect(deployer).updateMetric(99);
    await expect(sla.connect(deployer).checkDeadline()).to.be.revertedWith("SLA period not ended");

    await increaseTime(DURATION + 1);

    const providerBefore = await ethers.provider.getBalance(provider.address);
    await sla.connect(deployer).checkDeadline();
    const providerAfter = await ethers.provider.getBalance(provider.address);

    expect(await sla.status()).to.equal(STATUS.SUCCESS);
    expect(providerAfter - providerBefore).to.equal(CLIENT_PAYMENT + PROVIDER_STAKE);
  });

  it("prevents double settlement", async function () {
    const { deployer, client, provider, sla } = await deployFixture();
    await activate(sla, client, provider);

    await sla.connect(deployer).updateMetric(90);
    await sla.connect(deployer).updateMetric(90);
    await sla.connect(deployer).updateMetric(90);

    await expect(sla.connect(deployer).adminSettle(true, "again")).to.be.revertedWith("SLA not settleable");
    await expect(sla.connect(deployer).checkDeadline()).to.be.revertedWith("SLA is not active");
  });
});

describe("SLAContract disputes and admin controls", function () {
  it("lets a party open a dispute and the arbitrator resolve it for the client", async function () {
    const { deployer, client, provider, outsider, sla } = await deployFixture();
    await activate(sla, client, provider);

    await expect(sla.connect(outsider).initiateSLADispute("not a party")).to.be.revertedWith(
      "Only parties can initiate",
    );

    await sla.connect(client).initiateSLADispute("metric data disputed");
    expect(await sla.status()).to.equal(STATUS.DISPUTED);
    expect(await sla.disputeStatus()).to.equal(1n); // PENDING

    await expect(sla.connect(client).resolveDispute(true)).to.be.revertedWith("Only arbitrator can call this");

    const clientBefore = await ethers.provider.getBalance(client.address);
    const providerBefore = await ethers.provider.getBalance(provider.address);

    await sla.connect(deployer).resolveDispute(true);

    const clientAfter = await ethers.provider.getBalance(client.address);
    const providerAfter = await ethers.provider.getBalance(provider.address);

    expect(await sla.status()).to.equal(STATUS.RESOLVED);
    expect(clientAfter - clientBefore).to.equal(CLIENT_PAYMENT + PROVIDER_STAKE / 2n);
    expect(providerAfter - providerBefore).to.equal(PROVIDER_STAKE / 2n);
    expect(await sla.getBalance()).to.equal(0n);
  });

  it("resolves a dispute in favour of the provider", async function () {
    const { deployer, client, provider, sla } = await deployFixture();
    await activate(sla, client, provider);

    await sla.connect(provider).initiateSLADispute("client claims are wrong");

    const providerBefore = await ethers.provider.getBalance(provider.address);
    await sla.connect(deployer).resolveDispute(false);
    const providerAfter = await ethers.provider.getBalance(provider.address);

    expect(await sla.status()).to.equal(STATUS.RESOLVED);
    expect(providerAfter - providerBefore).to.equal(CLIENT_PAYMENT + PROVIDER_STAKE);
  });

  it("allows the arbitrator to settle an active SLA directly", async function () {
    const { deployer, client, provider, sla } = await deployFixture();
    await activate(sla, client, provider);

    await expect(sla.connect(client).adminSettle(true, "unauthorized")).to.be.revertedWith(
      "Only arbitrator can call this",
    );

    const clientBefore = await ethers.provider.getBalance(client.address);
    await sla.connect(deployer).adminSettle(true, "Admin override: breached");
    const clientAfter = await ethers.provider.getBalance(client.address);

    expect(await sla.status()).to.equal(STATUS.BREACHED);
    expect(clientAfter - clientBefore).to.equal(CLIENT_PAYMENT + PROVIDER_STAKE);
  });

  it("pauses metric updates and resumes", async function () {
    const { deployer, client, provider, sla } = await deployFixture();
    await activate(sla, client, provider);

    await sla.connect(client).emergencyPause();
    await expect(sla.connect(deployer).updateMetric(99)).to.be.revertedWith("SLA is paused");

    await expect(sla.connect(provider).emergencyResume()).to.be.revertedWith("Unauthorized");
    await sla.connect(deployer).emergencyResume();
    await expect(sla.connect(deployer).updateMetric(99)).to.emit(sla, "MetricUpdated");
  });

  it("locks the arbitrator once the SLA is funded", async function () {
    const { client, provider, outsider, sla } = await deployFixture();

    await expect(sla.connect(outsider).setArbitrator(outsider.address)).to.be.revertedWith(
      "Only client can call this",
    );

    await sla.connect(client).setArbitrator(outsider.address);
    expect(await sla.arbitrator()).to.equal(outsider.address);

    await sla.connect(client).depositClientFunds({ value: CLIENT_PAYMENT });
    await expect(sla.connect(client).setArbitrator(client.address)).to.be.revertedWith(
      "Arbitrator locked after funding",
    );
  });

  it("reports zero elapsed time before activation", async function () {
    const { sla } = await deployFixture();
    const analytics = await sla.getAnalytics();
    expect(analytics[3]).to.equal(0n);
  });
});

