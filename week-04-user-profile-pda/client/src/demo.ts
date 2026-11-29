import * as anchor from "@coral-xyz/anchor";
import { Connection, Keypair } from "@solana/web3.js";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import idl from "../../target/idl/user_profile.json";
import { UserProfileClient } from "./profile_client";

async function main() {
  const keyPath = process.env.ANCHOR_WALLET ?? path.join(os.homedir(), ".config", "solana", "id.json");
  const wallet = new anchor.Wallet(
    Keypair.fromSecretKey(Uint8Array.from(JSON.parse(fs.readFileSync(keyPath, "utf8"))))
  );
  const connection = new Connection(process.env.DEVNET_RPC ?? "https://api.devnet.solana.com", "confirmed");
  const provider = new anchor.AnchorProvider(connection, wallet, { commitment: "confirmed" });
  const program = new anchor.Program(idl as anchor.Idl, provider) as any;
  const client = new UserProfileClient(program);

  await client.createProfile(wallet.publicKey, "akezhan", "Solana dev");
  console.log("Created:", await client.fetchProfile(wallet.publicKey));
  await client.updateProfile(wallet.publicKey, "akesha", "Updated bio");
  console.log("Updated:", await client.fetchProfile(wallet.publicKey));
  await client.deleteProfile(wallet.publicKey);
  console.log("Deleted:", await client.fetchProfile(wallet.publicKey));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
