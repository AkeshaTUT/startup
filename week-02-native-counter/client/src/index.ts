import { Connection, Keypair, PublicKey } from "@solana/web3.js";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { CounterClient } from "./counter";

async function main() {
  const [programIdArg] = process.argv.slice(2);
  if (!programIdArg) {
    throw new Error("Использование: npx ts-node src/index.ts <PROGRAM_ID>");
  }

  const keyPath = process.env.ANCHOR_WALLET ?? path.join(os.homedir(), ".config", "solana", "id.json");
  const payer = Keypair.fromSecretKey(Uint8Array.from(JSON.parse(fs.readFileSync(keyPath, "utf8"))));
  const connection = new Connection(process.env.DEVNET_RPC ?? "https://api.devnet.solana.com", "confirmed");
  const client = new CounterClient(connection, new PublicKey(programIdArg));

  const counter = Keypair.generate();
  await client.createCounterAccount(payer, counter);
  await client.initialize(counter.publicKey, payer);
  await client.increment(counter.publicKey, payer, 5n);
  console.log("После increment(+5):", await client.fetchState(counter.publicKey));
  await client.reset(counter.publicKey, payer);
  console.log("После reset:", await client.fetchState(counter.publicKey));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
