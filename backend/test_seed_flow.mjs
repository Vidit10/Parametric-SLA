import { ethers } from "ethers";
import http from "http";

const BASE_URL = "http://localhost:3001";

// Hardhat test account #0 - matches seed data client_address
const PRIVATE_KEY = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";
const wallet = new ethers.Wallet(PRIVATE_KEY);
const address = wallet.address;

console.log("Testing seed wallet (client)...");
console.log("Wallet address:", address);
console.log("Expected:", "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266");
console.log("");

async function makeRequest(path, method = "GET", body = null, token = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method,
      headers: {
        "Content-Type": "application/json",
      },
    };

    if (token) {
      options.headers.Authorization = `Bearer ${token}`;
    }

    const req = http.request(options, (res) => {
      let data = "";
      res.on("data", (chunk) => {
        data += chunk;
      });
      res.on("end", () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(data) });
        } catch {
          resolve({ status: res.statusCode, data });
        }
      });
    });

    req.on("error", reject);
    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

async function runTests() {
  try {
    // Step 1: Get wallet message
    console.log("Step 1: GET /api/auth/wallet-message/:address");
    const msgResponse = await makeRequest(
      `/api/auth/wallet-message/${address}`,
      "GET"
    );
    if (msgResponse.status !== 200) {
      console.error("❌ Failed to get message:", msgResponse);
      process.exit(1);
    }
    const { message } = msgResponse.data;
    console.log("✅ Got message to sign\n");

    // Step 2: Sign the message
    console.log("Step 2: Sign message with wallet");
    const signature = await wallet.signMessage(message);
    console.log("✅ Signed message\n");

    // Step 3: Verify signature on backend
    console.log("Step 3: POST /api/auth/wallet-login with signature");
    const loginResponse = await makeRequest("/api/auth/wallet-login", "POST", {
      address,
      signature,
      message,
    });
    if (loginResponse.status !== 200) {
      console.error("❌ Login failed:", loginResponse);
      process.exit(1);
    }
    const { token, user, role, identity } = loginResponse.data;
    console.log("✅ Login successful");
    console.log(`   Role: ${role}, Identity: ${identity}\n`);

    // Step 4: Get SLA list with token
    console.log("Step 4: GET /api/sla/list with Bearer token");
    const slaRes = await makeRequest("/api/sla/list", "GET", null, token);

    if (slaRes.status !== 200) {
      console.error("❌ SLA list failed:", slaRes);
      process.exit(1);
    }
    console.log("✅ Got SLA list");
    console.log(`   Count: ${slaRes.data.count}`);
    if (slaRes.data.slas && slaRes.data.slas.length > 0) {
      const sla = slaRes.data.slas[0];
      console.log(`   SLA Address: ${sla.sla_address}`);
      console.log(`   Metric: ${sla.metric_name} (threshold: ${sla.threshold}%)`);
      console.log(`   Status: ${sla.status}\n`);

      // Step 5: Get SLA history
      const slaId = sla.sla_address;
      console.log(`Step 5: GET /api/sla/${slaId}/history`);
      const historyRes = await makeRequest(
        `/api/sla/${slaId}/history`,
        "GET",
        null,
        token
      );

      if (historyRes.status !== 200) {
        console.error("❌ History failed:", historyRes);
        process.exit(1);
      }
      console.log("✅ Got SLA history");
      console.log(`   Event count: ${historyRes.data.count}`);
      if (historyRes.data.history && historyRes.data.history.length > 0) {
        historyRes.data.history.forEach((evt, i) => {
          console.log(`   [${i}] ${evt.event} at ${evt.timestamp}`);
        });
      }
      console.log("");
    } else {
      console.log("❌ No SLAs found for this wallet");
      process.exit(1);
    }

    console.log("✅ All tests passed!");
    process.exit(0);
  } catch (error) {
    console.error("❌ Error:", error.message);
    process.exit(1);
  }
}

runTests();
