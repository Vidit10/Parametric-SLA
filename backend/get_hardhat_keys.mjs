import { ethers } from "ethers";

// These are the deterministic keys used by Hardhat
const mnemonic = "test test test test test test test test test test test junk";
const hdNode = ethers.HDNodeWallet.fromMnemonic(
  ethers.Mnemonic.fromPhrase(mnemonic),
  "m/44'/60'/0'/0"
);

for (let i = 0; i < 3; i++) {
  const wallet = hdNode.derivePath(`${i}`);
  console.log(`Account #${i}:`);
  console.log(`  Address: ${wallet.address}`);
  console.log(`  Private Key: ${wallet.privateKey}`);
}
