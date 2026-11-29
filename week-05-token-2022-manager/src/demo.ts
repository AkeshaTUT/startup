import { Connection, Keypair } from "@solana/web3.js";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { formatTokenAmount } from "./decimal_utils";
import { Token2022Manager } from "./token_manager";

async function main() {
  const keyPath = process.env.ANCHOR_WALLET ?? path.join(os.homedir(), ".config", "solana", "id.json");
  const payer = Keypair.fromSecretKey(Uint8Array.from(JSON.parse(fs.readFileSync(keyPath, "utf8"))));
  const connection = new Connection(process.env.DEVNET_RPC ?? "https://api.devnet.solana.com", "confirmed");
  const manager = new Token2022Manager(connection);

  const mint = await manager.createTokenWithMetadata(payer, {
    name: "Akesha Ecosystem Token",
    symbol: "AKSH",
    uri: "https://example.com/token.json",
    decimals: 6,
    initialSupply: "1000000",
  });
  console.log("Mint:", mint.toBase58());

  const info = await manager.getTokenInfo(mint);
  console.log("Info:", {
    name: info.name,
    symbol: info.symbol,
    supply: formatTokenAmount(info.supply, info.decimals),
  });

  const recipient = Keypair.generate();
  const sig = await manager.transferChecked(payer, mint, recipient.publicKey, "250000.5", 6);
  console.log("Transfer tx:", sig);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
