/**
 * Captures product screenshots from the production build using a mocked wallet
 * and mocked API responses. Requires Google Chrome (or set CHROME_PATH).
 *
 * Usage: npm run screenshots
 */
import { chromium } from "playwright-core";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.join(__dirname, "../frontend/dist");
const OUT_DIR = path.join(__dirname, "../docs/screenshots");
const CHROME_PATH =
  process.env.CHROME_PATH || "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";

const PORT = 4173;
const BASE_URL = `http://localhost:${PORT}`;

const MIME = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".woff2": "font/woff2",
};

const CLIENT = "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC";
const PROVIDER = "0x70997970C51812dc3A010C7d01b50e0d17dc79C8";
const ADMIN = "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266";
const OTHER = "0x90F79bf6EB2c4f870365E785982E1f101E93b906";

const sla = (overrides) => ({
  id: `sla-${overrides.sla_address}`,
  sla_address: overrides.sla_address,
  client_address: CLIENT,
  provider_address: PROVIDER,
  metric_name: "uptime",
  metric_unit: "percentage",
  threshold: 95,
  duration: 2592000,
  payment_amount: 2,
  provider_stake: 1,
  status: "ACTIVE",
  transaction_hash: "0x8f3c1d2e4b5a69788796a5b4c3d2e1f00112233445566778899aabbccddeeff0",
  created_block_number: 42,
  created_at: "2026-11-28T10:15:00.000Z",
  updated_at: "2026-12-02T09:00:00.000Z",
  ...overrides,
});

const SLAS = [
  sla({
    sla_address: "0x5FbDB2315678afecb367f032d93F642f64180aa3",
    metric_name: "uptime",
    threshold: 95,
    payment_amount: 2,
    provider_stake: 1,
    status: "ACTIVE",
    created_at: "2026-11-28T10:15:00.000Z",
  }),
  sla({
    sla_address: "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512",
    metric_name: "latency",
    threshold: 120,
    payment_amount: 1.5,
    provider_stake: 0.75,
    status: "CREATED",
    created_at: "2026-12-05T14:40:00.000Z",
  }),
  sla({
    sla_address: "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0",
    metric_name: "throughput",
    threshold: 500,
    payment_amount: 3,
    provider_stake: 1.5,
    status: "SUCCESS",
    created_at: "2026-10-12T08:05:00.000Z",
  }),
  sla({
    sla_address: "0xCf7Ed3AccA5a467e9e704C703E8D87F634fB0Fc9",
    metric_name: "errorRate",
    threshold: 98,
    payment_amount: 1,
    provider_stake: 0.5,
    status: "BREACHED",
    created_at: "2026-09-20T16:30:00.000Z",
  }),
];

const METRICS = [
  { id: 1, metric_value: 97, metric_timestamp: "2026-12-02T08:30:00.000Z", passes_threshold: true },
  { id: 2, metric_value: 96, metric_timestamp: "2026-12-02T08:45:00.000Z", passes_threshold: true },
  { id: 3, metric_value: 94, metric_timestamp: "2026-12-02T09:00:00.000Z", passes_threshold: false },
  { id: 4, metric_value: 98, metric_timestamp: "2026-12-02T09:15:00.000Z", passes_threshold: true },
  { id: 5, metric_value: 99, metric_timestamp: "2026-12-02T09:30:00.000Z", passes_threshold: true },
  { id: 6, metric_value: 95, metric_timestamp: "2026-12-02T09:45:00.000Z", passes_threshold: true },
];

const HISTORY = [
  { timestamp: "2026-12-02T09:45:00.000Z", event: "METRIC_RECORDED", details: "uptime=95" },
  { timestamp: "2026-12-02T09:00:00.000Z", event: "METRIC_RECORDED", details: "uptime=94" },
  { timestamp: "2026-11-28T10:20:00.000Z", event: "PROVIDER_FUNDED", details: "{\"amount\":\"1\"}" },
  { timestamp: "2026-11-28T10:16:00.000Z", event: "CLIENT_FUNDED", details: "{\"amount\":\"2\"}" },
  { timestamp: "2026-11-28T10:15:00.000Z", event: "SLA_CREATED", details: "{}" },
];

const authState = (role, address) => ({
  state: {
    user: { id: address, address, name: `${address.slice(0, 6)}...${address.slice(-4)}` },
    isAuthenticated: true,
    role,
    identity: role === "admin" ? "administrator" : role === "provider" ? "company" : "customer",
    token: "demo-token",
    walletAddress: address,
    balance: "9.98",
    isWalletConnected: true,
  },
  version: 0,
});

function startStaticServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
      let filePath = path.join(DIST_DIR, urlPath === "/" ? "index.html" : urlPath);

      if (!filePath.startsWith(DIST_DIR) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        filePath = path.join(DIST_DIR, "index.html");
      }

      const ext = path.extname(filePath);
      res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(PORT, () => resolve(server));
  });
}

const MOCK_WALLET_SCRIPT = (address) => `
  (() => {
    const address = ${JSON.stringify(address)};
    const listeners = {};
    window.ethereum = {
      isMetaMask: true,
      request: async ({ method, params }) => {
        switch (method) {
          case "eth_chainId":
            return "0x539";
          case "net_version":
            return "1337";
          case "eth_requestAccounts":
          case "eth_accounts":
            return [address];
          case "personal_sign":
          case "eth_sign":
            return "0x" + "11".repeat(65);
          case "eth_getBalance":
            return "0x8ac7230489e80000";
          case "eth_getCode":
            return "0x6000";
          case "eth_call":
            return "0x" + "0".repeat(64);
          case "eth_blockNumber":
            return "0x2a";
          case "wallet_switchEthereumChain":
          case "wallet_addEthereumChain":
            return null;
          default:
            return null;
        }
      },
      on: (event, handler) => {
        listeners[event] = listeners[event] || [];
        listeners[event].push(handler);
      },
      removeListener: () => {},
    };
  })();
`;

const json = (route, body, status = 200) =>
  route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });

async function installApiMocks(page, role) {
  await page.route("**/api/**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const pathname = url.pathname;
    const method = request.method();

    if (pathname === "/api/auth/wallet-message" || pathname.startsWith("/api/auth/wallet-message/")) {
      return json(route, {
        message: "Sign this message to authenticate with the Parametric SLA DApp.",
        timestamp: new Date().toISOString(),
      });
    }
    if (pathname === "/api/auth/wallet-login") {
      const address = role === "admin" ? ADMIN : role === "provider" ? PROVIDER : CLIENT;
      return json(route, {
        success: true,
        token: "demo-token",
        role,
        identity: role === "admin" ? "administrator" : role === "provider" ? "company" : "customer",
        user: { address, role },
      });
    }
    if (pathname === "/api/sla/list") {
      const address = role === "provider" ? PROVIDER : CLIENT;
      const list = SLAS.filter(
        (s) =>
          s.client_address.toLowerCase() === address.toLowerCase() ||
          s.provider_address.toLowerCase() === address.toLowerCase(),
      );
      return json(route, { success: true, count: list.length, slas: list });
    }
    if (pathname === "/api/sla/list-all") {
      return json(route, { success: true, count: SLAS.length, slas: SLAS });
    }
    if (pathname === "/api/sla/events" && method === "POST") {
      return json(route, { success: true });
    }
    if (pathname === "/api/sla" && method === "POST") {
      return json(route, { success: true, sla: SLAS[0] });
    }
    if (pathname.endsWith("/history")) {
      return json(route, { success: true, count: HISTORY.length, history: HISTORY });
    }
    if (pathname.endsWith("/settlement")) {
      return json(route, {
        success: true,
        sla: {
          id: SLAS[0].sla_address,
          client: CLIENT,
          provider: PROVIDER,
          status: "ACTIVE",
          createdAt: SLAS[0].created_at,
          duration: 2592000,
          elapsedSeconds: 432000,
          percentComplete: 17,
          compliance: 83.33,
          metricsSubmitted: 6,
          clientPayment: 2,
          providerStake: 1,
        },
        settlement: {
          outcome: "PENDING",
          reason: "",
          eligible: false,
          timeRemaining: 2160000,
          clientReceives: 0,
          providerReceives: 0,
          totalPool: 3,
        },
      });
    }
    if (pathname.startsWith("/api/metrics/")) {
      return json(route, {
        sla_address: SLAS[0].sla_address,
        count: METRICS.length,
        metrics: METRICS.map((m) => ({
          id: m.id,
          value: m.metric_value,
          timestamp: m.metric_timestamp,
          source: "oracle",
          passes_threshold: m.passes_threshold,
        })),
      });
    }
    if (pathname === "/api/oracle/balance") {
      return json(route, {
        success: true,
        oracle: { address: ADMIN, balanceEth: "9998.5", balanceWei: "9998500000000000000000" },
      });
    }
    if (pathname.startsWith("/api/sla/")) {
      const target = SLAS.find((s) => pathname.includes(s.sla_address)) || SLAS[0];
      return json(route, {
        success: true,
        sla: {
          ...target,
          metrics: METRICS.map((m) => ({
            id: m.id,
            metric_value: m.metric_value,
            metric_timestamp: m.metric_timestamp,
            passes_threshold: m.passes_threshold,
          })),
          compliance: [],
        },
      });
    }

    return json(route, { success: true });
  });

  await page.route("**/health", (route) => json(route, { status: "ok" }));
}

async function capture(browser, { name, path: routePath, role, address, viewport, beforeShot, fullPage = true }) {
  const context = await browser.newContext({
    viewport: viewport || { width: 1440, height: 900 },
    deviceScaleFactor: 1,
  });

  await context.addInitScript(MOCK_WALLET_SCRIPT(address || CLIENT));

  if (role) {
    await context.addInitScript(
      ({ key, value }) => {
        try {
          localStorage.setItem(key, value);
        } catch {
          // ignore
        }
      },
      { key: "auth-storage", value: JSON.stringify(authState(role, address || CLIENT)) },
    );
  }

  const page = await context.newPage();
  await installApiMocks(page, role || "client");

  await page.goto(`${BASE_URL}${routePath}`, { waitUntil: "networkidle" });
  await page.waitForTimeout(900);

  if (beforeShot) {
    await beforeShot(page);
    await page.waitForTimeout(500);
  }

  await page.screenshot({ path: path.join(OUT_DIR, `${name}.png`), fullPage });
  console.log(`Captured ${name}.png`);
  await context.close();
}

async function main() {
  if (!fs.existsSync(DIST_DIR)) {
    console.error("frontend/dist not found. Run `npm run build` in frontend/ first.");
    process.exit(1);
  }
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const server = await startStaticServer();
  const browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true });

  try {
    await capture(browser, { name: "login", path: "/login" });

    await capture(browser, {
      name: "client-dashboard",
      path: "/dashboard",
      role: "client",
      address: CLIENT,
    });

    await capture(browser, {
      name: "create-sla",
      path: "/create-sla",
      role: "client",
      address: CLIENT,
    });

    await capture(browser, {
      name: "create-sla-review",
      path: "/create-sla",
      role: "client",
      address: CLIENT,
      beforeShot: async (page) => {
        await page.locator('input[name="threshold"]').fill("95");
        await page.getByRole("button", { name: "Continue" }).click();
        await page.locator('input[name="paymentAmount"]').fill("2");
        await page.locator('input[name="providerStake"]').fill("1");
        await page.locator('input[name="providerAddress"]').fill(PROVIDER);
        await page.getByRole("button", { name: "Continue" }).click();
      },
    });

    await capture(browser, {
      name: "sla-list",
      path: "/sla-list",
      role: "client",
      address: CLIENT,
    });

    await capture(browser, {
      name: "provider-dashboard",
      path: "/provider-dashboard",
      role: "provider",
      address: PROVIDER,
    });

    await capture(browser, {
      name: "sla-metrics",
      path: `/sla/${SLAS[0].sla_address}/metrics`,
      role: "client",
      address: CLIENT,
    });

    await capture(browser, {
      name: "sla-settlement",
      path: `/sla/${SLAS[0].sla_address}/settlement`,
      role: "client",
      address: CLIENT,
    });

    await capture(browser, {
      name: "admin-dashboard",
      path: "/admin",
      role: "admin",
      address: ADMIN,
    });

    await capture(browser, {
      name: "admin-analytics",
      path: "/admin/analytics",
      role: "admin",
      address: ADMIN,
    });

    await capture(browser, {
      name: "admin-users",
      path: "/admin/users",
      role: "admin",
      address: ADMIN,
    });

    await capture(browser, {
      name: "admin-contracts",
      path: "/admin/contracts",
      role: "admin",
      address: ADMIN,
    });

    await capture(browser, {
      name: "diagnostics",
      path: "/diagnostics",
      role: "admin",
      address: ADMIN,
    });

    await capture(browser, {
      name: "mobile-login",
      path: "/login",
      viewport: { width: 390, height: 844 },
    });

    await capture(browser, {
      name: "mobile-dashboard",
      path: "/dashboard",
      role: "client",
      address: CLIENT,
      viewport: { width: 390, height: 844 },
    });
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});


