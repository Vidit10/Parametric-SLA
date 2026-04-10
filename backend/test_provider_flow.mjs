import { ethers } from "ethers";
import http from "http";

const BASE_URL = "http://localhost:3001";

// Hardhat test account #1 - matches seed data provider_address
const PRIVATE_KEY = "0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d";
const wallet = new ethers.Wallet(PRIVATE_KEY);
const address = wallet.address;

console.log("Testing seed wallet (provider)...");
console.log("Wallet address:", address);
console.log("Expected:", "0x70997970C51812dc3A010C7d01b50e0d17dc79C8");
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

    if (identity !== "company") {
      console.error(`❌ Expected identity 'company' but got '${identity}'`);
      process.exit(1);
    }

    // Step 4: Get SLA list with token
    console.log("Step 4: GET /api/sla/list with Bearer token");
    const slaRes = await makeRequest("/api/sla/list", "GET", null, token);

    if (slaRes.status !== 200) {
      console.error("❌ SLA list failed:", slaRes);
      process.exit(1);
    }
    console.log("✅ Got SLA list");
    console.log(`   Count: ${slaRes.data.count}\n`);

    if (slaRes.data.count === 1) {
      console.log("✅ Role inference working correctly!");
      console.log("   - As provider, this wallet can see the SLA");
    }

    console.log("\n✅ All tests passed!");
    process.exit(0);
  } catch (error) {
    console.error("❌ Error:", error.message);
    process.exit(1);
  }
}

runTests();
