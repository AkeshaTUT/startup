import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { Keypair, PublicKey } from "@solana/web3.js";
import { assert } from "chai";
import type { UserProfile } from "../target/types/user_profile";

describe("user-profile-pda", () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const program = anchor.workspace.UserProfile as Program<UserProfile>;
  const authority = (provider.wallet as anchor.Wallet).payer;
  const attacker = Keypair.generate();

  const getProfilePda = (user: PublicKey) =>
    PublicKey.findProgramAddressSync([Buffer.from("user-profile"), user.toBuffer()], program.programId)[0];

  it("create_profile: создаёт PDA профиль", async () => {
    const pda = getProfilePda(authority.publicKey);
    await program.methods
      .createProfile("akezhan", "Solana dev")
      .accounts({ userProfile: pda, authority: authority.publicKey } as any)
      .rpc();

    const profile = await program.account.userProfile.fetch(pda);
    assert.equal(profile.authority.toBase58(), authority.publicKey.toBase58());
    assert.equal(profile.username, "akezhan");
    assert.equal(profile.bio, "Solana dev");
  });

  it("отклоняет пустой username и слишком длинные строки", async () => {
    const temp = Keypair.generate();
    const pda = getProfilePda(temp.publicKey);
    for (const [name, bio] of [
      ["   ", "ok"],
      ["a".repeat(33), "ok"],
      ["valid", "b".repeat(257)],
    ]) {
      let failed = false;
      try {
        await program.methods
          .createProfile(name, bio)
          .accounts({ userProfile: pda, authority: temp.publicKey } as any)
          .signers([temp])
          .rpc();
      } catch {
        failed = true;
      }
      assert.isTrue(failed);
    }
  });

  it("update_profile: обновляет профиль и отклоняет чужого подписанта", async () => {
    const pda = getProfilePda(authority.publicKey);
    await program.methods
      .updateProfile("akesha", "Updated bio")
      .accounts({ userProfile: pda, authority: authority.publicKey } as any)
      .rpc();

    const profile = await program.account.userProfile.fetch(pda);
    assert.equal(profile.username, "akesha");
    assert.equal(profile.bio, "Updated bio");

    let unauthorized = false;
    try {
      await program.methods
        .updateProfile("hacker", "x")
        .accounts({ userProfile: pda, authority: attacker.publicKey } as any)
        .signers([attacker])
        .rpc();
    } catch {
      unauthorized = true;
    }
    assert.isTrue(unauthorized);
  });

  it("delete_profile: закрывает PDA и возвращает ренту", async () => {
    const pda = getProfilePda(authority.publicKey);
    await program.methods
      .deleteProfile()
      .accounts({ userProfile: pda, authority: authority.publicKey } as any)
      .rpc();

    assert.isNull(await program.account.userProfile.fetchNullable(pda));
  });
});
