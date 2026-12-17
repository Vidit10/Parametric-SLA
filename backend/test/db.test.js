import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "sla-db-test-"));
const dbFile = path.join(tempDir, "db.json");
process.env.DB_FILE_PATH = dbFile;

const { default: db } = await import("../src/db.js");

after(async () => {
  await fs.rm(tempDir, { recursive: true, force: true });
});

test("creates an SLA record and finds it by address", async () => {
  const record = await db.createSLARecord({
    slaAddress: "0x00000000000000000000000000000000000000aa",
    client: "0x1111111111111111111111111111111111111111",
    provider: "0x2222222222222222222222222222222222222222",
    metric: "uptime",
    threshold: 95,
    duration: 2592000,
    clientPayment: 10,
    providerStake: 5,
  });

  assert.equal(record.status, "CREATED");
  const found = await db.getSLARecord(record.sla_address);
  assert.equal(found.id, record.id);
});

test("records events using the object form and exposes them in history", async () => {
  const slaAddress = "0x00000000000000000000000000000000000000aa";

  const event = await db.recordEvent({
    slaAddress,
    eventType: "PROVIDER_ACCEPTED",
    provider: "0x2222222222222222222222222222222222222222",
    details: { amount: "5" },
  });

  assert.equal(event.event_type, "PROVIDER_ACCEPTED");
  assert.equal(event.actor_address, "0x2222222222222222222222222222222222222222");
  assert.deepEqual(event.metadata, { amount: "5" });

  const history = await db.getSLAEvents(slaAddress);
  assert.equal(history.length, 1);
  assert.equal(history[0].event_type, "PROVIDER_ACCEPTED");
});

test("records metrics and evaluates the threshold", async () => {
  const slaAddress = "0x00000000000000000000000000000000000000aa";

  const passing = await db.recordMetric(slaAddress, 99, "oracle");
  const failing = await db.recordMetric(slaAddress, 90, "oracle");

  assert.equal(passing.passes_threshold, true);
  assert.equal(failing.passes_threshold, false);

  const metrics = await db.getMetricsForSLA(slaAddress, 10);
  assert.equal(metrics.length, 2);
});

test("infers roles from SLA participation", async () => {
  const clientRole = await db.getRoleForAddress("0x1111111111111111111111111111111111111111");
  assert.equal(clientRole.identity, "customer");

  const providerRole = await db.getRoleForAddress("0x2222222222222222222222222222222222222222");
  assert.equal(providerRole.identity, "company");
  assert.equal(providerRole.appRole, "provider");

  const unknownRole = await db.getRoleForAddress("0x3333333333333333333333333333333333333333");
  assert.equal(unknownRole.identity, "customer");
});

test("only the creator can delete an SLA that is still CREATED", async () => {
  const slaAddress = "0x00000000000000000000000000000000000000aa";

  await assert.rejects(
    () => db.deleteSLA(slaAddress, "0x2222222222222222222222222222222222222222"),
    /Only SLA creator can delete this SLA/,
  );

  const deleted = await db.deleteSLA(slaAddress, "0x1111111111111111111111111111111111111111");
  assert.equal(deleted.sla_address, slaAddress);
  assert.equal(await db.getSLARecord(slaAddress), null);
});
