import { ethers } from "ethers";
import http from "http";

const BASE_URL = "http://localhost:3001";

// Hardhat test account #0
const PRIVATE_KEY = "0xac0974bec39a17e36ba4a6b4d238ff944bacb476c6b8d8c3e723a1cc02e6b8c0";
const wallet = new ethers.Wallet(PRIVATE_KEY);
const address = wallet.address;

console.log("Testing wallet authentication flow...");
console.log("Wallet address:", address);
console.log("");

async function makeRequest(path, method = "GET", body = null) {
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
    const { message, timestamp } = msgResponse.data;
    console.log("✅ Got message to sign");
    console.log("   Message:", message.slice(0, 50) + "...");
    console.log("");

    // Step 2: Sign the message
    console.log("Step 2: Sign message with wallet");
    const signature = await wallet.signMessage(message);
    console.log("✅ Signed message");
    console.log("   Signature:", signature.slice(0, 50) + "...");
    console.log("");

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
    console.log("   Token:", token.slice(0, 30) + "...");
    console.log("   User:", JSON.stringify(user, null, 2));
    console.log("   Role:", role);
    console.log("   Identity:", identity);
    console.log("");

    // Step 4: Get SLA list with token
    console.log("Step 4: GET /api/sla/list with Bearer token");
    const slaResponse = await makeRequest(
      "/api/sla/list",
      "GET"
    );
    // Need to add Authorization header
    const url = new URL("/api/sla/list", BASE_URL);
    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    };

    const slaRes = await new Promise((resolve, reject) => {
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
      req.end();
    });

    if (slaRes.status !== 200) {
      console.error("❌ SLA list failed:", slaRes);
      process.exit(1);
    }
    console.log("✅ Got SLA list");
    console.log("   Count:", slaRes.data.count);
    if (slaRes.data.slas && slaRes.data.slas.length > 0) {
      console.log("   First SLA address:", slaRes.data.slas[0].sla_address);
      console.log("   First SLA status:", slaRes.data.slas[0].status);
    }
    console.log("");

    // Step 5: Get SLA history
    if (slaRes.data.slas && slaRes.data.slas.length > 0) {
      const slaId = slaRes.data.slas[0].sla_address;
      console.log(`Step 5: GET /api/sla/${slaId}/history with Bearer token`);

      const historyUrl = new URL(`/api/sla/${slaId}/history`, BASE_URL);
      const historyOptions = {
        hostname: historyUrl.hostname,
        port: historyUrl.port,
        path: historyUrl.pathname + historyUrl.search,
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      };

      const historyRes = await new Promise((resolve, reject) => {
        const req = http.request(historyOptions, (res) => {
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
        req.end();
      });

      if (historyRes.status !== 200) {
        console.error("❌ History failed:", historyRes);
        process.exit(1);
      }
      console.log("✅ Got SLA history");
      console.log("   Event count:", historyRes.data.count);
      if (historyRes.data.history && historyRes.data.history.length > 0) {
        console.log("   Events:");
        historyRes.data.history.forEach((evt, i) => {
          console.log(
            `     [${i}] ${evt.event} at ${evt.timestamp}`
          );
        });
      }
      console.log("");
    }

    console.log("✅ All tests passed!");
    process.exit(0);
  } catch (error) {
    console.error("❌ Error:", error.message);
    process.exit(1);
  }
}

runTests();
