import { Command } from "commander";
import { Connection, Keypair, PublicKey } from "@solana/web3.js";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { formatTokenAmount } from "./decimal_utils";
import { Token2022Manager } from "./token_manager";

function loadWallet(): Keypair {
  const p = process.env.ANCHOR_WALLET ?? path.join(os.homedir(), ".config", "solana", "id.json");
  return Keypair.fromSecretKey(Uint8Array.from(JSON.parse(fs.readFileSync(p, "utf8"))));
}

function getConnection(): Connection {
  return new Connection(process.env.DEVNET_RPC ?? "https://api.devnet.solana.com", "confirmed");
}

const program = new Command()
  .name("token-2022-cli")
  .description("CLI для создания и управления токенами Token-2022");

program
  .command("create")
  .requiredOption("--name <name>", "Название токена")
  .requiredOption("--symbol <symbol>", "Символ токена")
  .option("--uri <uri>", "URI метаданных", "")
  .option("--decimals <decimals>", "Знаков после запятой", "6")
  .option("--initial-supply <amount>", "Начальная эмиссия")
  .action(async (opts) => {
    const manager = new Token2022Manager(getConnection());
    const payer = loadWallet();
    const mint = await manager.createTokenWithMetadata(payer, {
      name: opts.name,
      symbol: opts.symbol,
      uri: opts.uri,
      decimals: Number(opts.decimals),
      initialSupply: opts.initialSupply,
    });
    console.log("Created Token-2022 Mint:", mint.toBase58());
  });

program
  .command("info <mint>")
  .action(async (mintStr: string) => {
    const manager = new Token2022Manager(getConnection());
    const info = await manager.getTokenInfo(new PublicKey(mintStr));
    console.log({
      ...info,
      mint: info.mint.toBase58(),
      supplyFormatted: formatTokenAmount(info.supply, info.decimals),
    });
  });

program
  .command("balance <ata>")
  .action(async (ataStr: string) => {
    const manager = new Token2022Manager(getConnection());
    const bal = await manager.getAtaBalance(new PublicKey(ataStr));
    console.log("Raw balance:", bal.toString());
  });

program.parseAsync().catch((err) => {
  console.error(err);
  process.exit(1);
});
