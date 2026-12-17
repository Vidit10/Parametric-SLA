import { test } from "node:test";
import assert from "node:assert/strict";
import { statusLabel, isTerminalStatus, getSLAContract } from "../src/blockchain.js";
import dataProvider from "../src/dataProvider.js";

test("maps on-chain status codes to labels", () => {
  assert.equal(statusLabel(0), "CREATED");
  assert.equal(statusLabel(2), "ACTIVE");
  assert.equal(statusLabel(7), "DECLINED");
  assert.equal(statusLabel(99), "UNKNOWN");
});

test("identifies terminal statuses", () => {
  assert.equal(isTerminalStatus(3), true); // BREACHED
  assert.equal(isTerminalStatus(4), true); // SUCCESS
  assert.equal(isTerminalStatus(7), true); // DECLINED
  assert.equal(isTerminalStatus(2), false); // ACTIVE
});

test("rejects invalid SLA addresses", () => {
  assert.throws(() => getSLAContract("not-an-address"), /Invalid SLA address/);
});

test("data provider returns a bounded uptime value when the endpoint is unreachable", async () => {
  const uptime = await dataProvider.fetchUptime("http://127.0.0.1:1/unreachable");
  assert.ok(uptime >= 0 && uptime <= 100);
});
