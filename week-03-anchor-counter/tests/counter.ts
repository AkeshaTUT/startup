import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { Keypair, SystemProgram } from "@solana/web3.js";
import { assert } from "chai";
import type { Counter } from "../target/types/counter";

describe("anchor-counter", () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const program = anchor.workspace.Counter as Program<Counter>;
  const authority = (provider.wallet as anchor.Wallet).payer;
  const counterKeypair = Keypair.generate();
  const intruder = Keypair.generate();

  it("initialize: создаёт счётчик с count = 0", async () => {
    await program.methods
      .initialize()
      .accounts({
        counter: counterKeypair.publicKey,
        authority: authority.publicKey,
        systemProgram: SystemProgram.programId,
      } as any)
      .signers([counterKeypair])
      .rpc();

    const account = await program.account.counter.fetch(counterKeypair.publicKey);
    assert.equal(account.authority.toBase58(), authority.publicKey.toBase58());
    assert.equal(account.count.toNumber(), 0);
  });

  it("increment и decrement меняют count", async () => {
    await program.methods
      .increment()
      .accounts({ counter: counterKeypair.publicKey, authority: authority.publicKey } as any)
      .rpc();
    assert.equal((await program.account.counter.fetch(counterKeypair.publicKey)).count.toNumber(), 1);

    await program.methods
      .decrement()
      .accounts({ counter: counterKeypair.publicKey, authority: authority.publicKey } as any)
      .rpc();
    assert.equal((await program.account.counter.fetch(counterKeypair.publicKey)).count.toNumber(), 0);
  });

  it("decrement при count = 0 возвращает Underflow", async () => {
    let failed = false;
    try {
      await program.methods
        .decrement()
        .accounts({ counter: counterKeypair.publicKey, authority: authority.publicKey } as any)
        .rpc();
    } catch (err: any) {
      failed = true;
      assert.include(JSON.stringify(err), "Underflow");
    }
    assert.isTrue(failed);
  });

  it("reset сбрасывает счётчик и запрещён для чужого authority", async () => {
    await program.methods
      .increment()
      .accounts({ counter: counterKeypair.publicKey, authority: authority.publicKey } as any)
      .rpc();

    let unauthorized = false;
    try {
      await program.methods
        .reset()
        .accounts({ counter: counterKeypair.publicKey, authority: intruder.publicKey } as any)
        .signers([intruder])
        .rpc();
    } catch {
      unauthorized = true;
    }
    assert.isTrue(unauthorized);

    await program.methods
      .reset()
      .accounts({ counter: counterKeypair.publicKey, authority: authority.publicKey } as any)
      .rpc();
    assert.equal((await program.account.counter.fetch(counterKeypair.publicKey)).count.toNumber(), 0);
  });
});
