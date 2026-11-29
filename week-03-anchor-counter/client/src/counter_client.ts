import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { Keypair, PublicKey, SystemProgram } from "@solana/web3.js";
import type { Counter } from "../../target/types/counter";

export class AnchorCounterClient {
  constructor(private readonly program: Program<Counter>) {}

  async initialize(counter: Keypair, authority: PublicKey): Promise<string> {
    return this.program.methods
      .initialize()
      .accounts({
        counter: counter.publicKey,
        authority,
        systemProgram: SystemProgram.programId,
      } as any)
      .signers([counter])
      .rpc();
  }

  async increment(counter: PublicKey, authority: PublicKey): Promise<string> {
    return this.program.methods.increment().accounts({ counter, authority } as any).rpc();
  }

  async decrement(counter: PublicKey, authority: PublicKey): Promise<string> {
    return this.program.methods.decrement().accounts({ counter, authority } as any).rpc();
  }

  async reset(counter: PublicKey, authority: PublicKey): Promise<string> {
    return this.program.methods.reset().accounts({ counter, authority } as any).rpc();
  }

  async fetch(counter: PublicKey) {
    return this.program.account.counter.fetch(counter);
  }
}
