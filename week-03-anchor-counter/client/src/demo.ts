import * as anchor from "@coral-xyz/anchor";
import { Connection, Keypair } from "@solana/web3.js";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import idl from "../../target/idl/counter.json";
import { AnchorCounterClient } from "./counter_client";

async function main() {
  const keyPath = process.env.ANCHOR_WALLET ?? path.join(os.homedir(), ".config", "solana", "id.json");
  const wallet = new anchor.Wallet(
    Keypair.fromSecretKey(Uint8Array.from(JSON.parse(fs.readFileSync(keyPath, "utf8"))))
  );
  const connection = new Connection(process.env.DEVNET_RPC ?? "https://api.devnet.solana.com", "confirmed");
  const provider = new anchor.AnchorProvider(connection, wallet, { commitment: "confirmed" });
  const program = new anchor.Program(idl as anchor.Idl, provider) as any;
  const client = new AnchorCounterClient(program);

  const counter = Keypair.generate();
  await client.initialize(counter, wallet.publicKey);
  await client.increment(counter.publicKey, wallet.publicKey);
  console.log("State after increment:", await client.fetch(counter.publicKey));
  await client.decrement(counter.publicKey, wallet.publicKey);
  await client.reset(counter.publicKey, wallet.publicKey);
  console.log("State after reset:", await client.fetch(counter.publicKey));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
