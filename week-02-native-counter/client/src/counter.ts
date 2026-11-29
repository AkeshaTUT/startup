import {
  Connection,
  Keypair,
  PublicKey,
  SystemProgram,
  Transaction,
  TransactionInstruction,
  sendAndConfirmTransaction,
} from "@solana/web3.js";

export const COUNTER_ACCOUNT_SIZE = 41;

export interface CounterState {
  isInitialized: boolean;
  authority: PublicKey;
  count: bigint;
}

export function decodeCounterState(data: Buffer): CounterState {
  if (data.length < COUNTER_ACCOUNT_SIZE) {
    throw new Error(`Expected at least ${COUNTER_ACCOUNT_SIZE} bytes, got ${data.length}`);
  }
  return {
    isInitialized: data[0] === 1,
    authority: new PublicKey(data.subarray(1, 33)),
    count: data.readBigUInt64LE(33),
  };
}

export class CounterClient {
  constructor(
    public readonly connection: Connection,
    public readonly programId: PublicKey
  ) {}

  async createCounterAccount(payer: Keypair, counter: Keypair): Promise<string> {
    const lamports = await this.connection.getMinimumBalanceForRentExemption(COUNTER_ACCOUNT_SIZE);
    const tx = new Transaction().add(
      SystemProgram.createAccount({
        fromPubkey: payer.publicKey,
        newAccountPubkey: counter.publicKey,
        lamports,
        space: COUNTER_ACCOUNT_SIZE,
        programId: this.programId,
      })
    );
    return sendAndConfirmTransaction(this.connection, tx, [payer, counter]);
  }

  async initialize(counterPubkey: PublicKey, authority: Keypair): Promise<string> {
    const ix = new TransactionInstruction({
      programId: this.programId,
      keys: [
        { pubkey: counterPubkey, isSigner: false, isWritable: true },
        { pubkey: authority.publicKey, isSigner: true, isWritable: false },
      ],
      data: Buffer.from([0]),
    });
    return sendAndConfirmTransaction(this.connection, new Transaction().add(ix), [authority]);
  }

  async increment(counterPubkey: PublicKey, authority: Keypair, amount: bigint): Promise<string> {
    const data = Buffer.alloc(9);
    data.writeUInt8(1, 0);
    data.writeBigUInt64LE(amount, 1);
    const ix = new TransactionInstruction({
      programId: this.programId,
      keys: [
        { pubkey: counterPubkey, isSigner: false, isWritable: true },
        { pubkey: authority.publicKey, isSigner: true, isWritable: false },
      ],
      data,
    });
    return sendAndConfirmTransaction(this.connection, new Transaction().add(ix), [authority]);
  }

  async reset(counterPubkey: PublicKey, authority: Keypair): Promise<string> {
    const ix = new TransactionInstruction({
      programId: this.programId,
      keys: [
        { pubkey: counterPubkey, isSigner: false, isWritable: true },
        { pubkey: authority.publicKey, isSigner: true, isWritable: false },
      ],
      data: Buffer.from([2]),
    });
    return sendAndConfirmTransaction(this.connection, new Transaction().add(ix), [authority]);
  }

  async fetchState(counterPubkey: PublicKey): Promise<CounterState> {
    const info = await this.connection.getAccountInfo(counterPubkey);
    if (!info) throw new Error("Counter account not found");
    return decodeCounterState(info.data);
  }
}
