/**
 * Copies the compiled contract ABIs into the frontend so that the UI always
 * talks to the contracts using the exact interface that was compiled.
 *
 * Usage: npm run export:abi (after npm run compile)
 */
const fs = require("fs");
const path = require("path");

const ARTIFACTS_DIR = path.join(__dirname, "../artifacts/contracts");
const FRONTEND_DIR = path.join(__dirname, "../../frontend/src/contracts");

const contracts = [
  { name: "SLAContract", artifact: "SLAContract.sol/SLAContract.json" },
  { name: "SLAFactory", artifact: "SLAFactory.sol/SLAFactory.json" },
];

function main() {
  if (!fs.existsSync(ARTIFACTS_DIR)) {
    console.error("Artifacts not found. Run `npm run compile` first.");
    process.exit(1);
  }

  fs.mkdirSync(FRONTEND_DIR, { recursive: true });

  for (const { name, artifact } of contracts) {
    const artifactPath = path.join(ARTIFACTS_DIR, artifact);
    if (!fs.existsSync(artifactPath)) {
      console.error(`Missing artifact: ${artifactPath}`);
      process.exit(1);
    }

    const { abi } = JSON.parse(fs.readFileSync(artifactPath, "utf-8"));
    const outputPath = path.join(FRONTEND_DIR, `${name}.abi.json`);
    fs.writeFileSync(outputPath, JSON.stringify(abi, null, 2));
    console.log(`Exported ${name} ABI -> ${outputPath}`);
  }
}

main();
