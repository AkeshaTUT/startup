import {
  ExtensionType,
  LENGTH_SIZE,
  TOKEN_2022_PROGRAM_ID,
  TYPE_SIZE,
  createAssociatedTokenAccountIdempotentInstruction,
  createInitializeMetadataPointerInstruction,
  createInitializeMintInstruction,
  createMintToInstruction,
  createTransferCheckedInstruction,
  getAccount,
  getAssociatedTokenAddressSync,
  getMint,
  getMintLen,
  getTokenMetadata,
} from "@solana/spl-token";
import { createInitializeInstruction, pack, type TokenMetadata } from "@solana/spl-token-metadata";
import { Connection, Keypair, PublicKey, SystemProgram, Transaction, sendAndConfirmTransaction } from "@solana/web3.js";
import { parseTokenAmount } from "./decimal_utils";
import type { CreateTokenParams, TokenInfoResult } from "./types";

export function calculateMetadataMintSpace(metadata: TokenMetadata): number {
  const mintLen = getMintLen([ExtensionType.MetadataPointer]);
  const metadataLen = TYPE_SIZE + LENGTH_SIZE + pack(metadata).length;
  return mintLen + metadataLen;
}

export class Token2022Manager {
  constructor(private readonly connection: Connection) {}

  async createTokenWithMetadata(payer: Keypair, params: CreateTokenParams): Promise<PublicKey> {
    const mintKeypair = Keypair.generate();
    const metadata: TokenMetadata = {
      updateAuthority: payer.publicKey,
      mint: mintKeypair.publicKey,
      name: params.name,
      symbol: params.symbol,
      uri: params.uri ?? "",
      additionalMetadata: params.additionalMetadata ?? [],
    };

    const mintLen = getMintLen([ExtensionType.MetadataPointer]);
    const totalSpace = calculateMetadataMintSpace(metadata);
    const lamports = await this.connection.getMinimumBalanceForRentExemption(totalSpace);

    const tx = new Transaction().add(
      SystemProgram.createAccount({
        fromPubkey: payer.publicKey,
        newAccountPubkey: mintKeypair.publicKey,
        space: mintLen,
        lamports,
        programId: TOKEN_2022_PROGRAM_ID,
      }),
      createInitializeMetadataPointerInstruction(
        mintKeypair.publicKey,
        payer.publicKey,
        mintKeypair.publicKey,
        TOKEN_2022_PROGRAM_ID
      ),
      createInitializeMintInstruction(
        mintKeypair.publicKey,
        params.decimals,
        payer.publicKey,
        null,
        TOKEN_2022_PROGRAM_ID
      ),
      createInitializeInstruction({
        programId: TOKEN_2022_PROGRAM_ID,
        metadata: mintKeypair.publicKey,
        updateAuthority: payer.publicKey,
        mint: mintKeypair.publicKey,
        mintAuthority: payer.publicKey,
        name: metadata.name,
        symbol: metadata.symbol,
        uri: metadata.uri,
      })
    );

    if (params.initialSupply) {
      const rawSupply = parseTokenAmount(params.initialSupply, params.decimals);
      const ata = getAssociatedTokenAddressSync(mintKeypair.publicKey, payer.publicKey, false, TOKEN_2022_PROGRAM_ID);
      tx.add(
        createAssociatedTokenAccountIdempotentInstruction(
          payer.publicKey,
          ata,
          payer.publicKey,
          mintKeypair.publicKey,
          TOKEN_2022_PROGRAM_ID
        ),
        createMintToInstruction(mintKeypair.publicKey, ata, payer.publicKey, rawSupply, [], TOKEN_2022_PROGRAM_ID)
      );
    }

    await sendAndConfirmTransaction(this.connection, tx, [payer, mintKeypair], { commitment: "confirmed" });
    return mintKeypair.publicKey;
  }

  async transferChecked(
    payer: Keypair,
    mint: PublicKey,
    recipientOwner: PublicKey,
    amount: string,
    decimals: number
  ): Promise<string> {
    const rawAmount = parseTokenAmount(amount, decimals);
    const sourceAta = getAssociatedTokenAddressSync(mint, payer.publicKey, false, TOKEN_2022_PROGRAM_ID);
    const destAta = getAssociatedTokenAddressSync(mint, recipientOwner, false, TOKEN_2022_PROGRAM_ID);
    const tx = new Transaction().add(
      createAssociatedTokenAccountIdempotentInstruction(
        payer.publicKey,
        destAta,
        recipientOwner,
        mint,
        TOKEN_2022_PROGRAM_ID
      ),
      createTransferCheckedInstruction(
        sourceAta,
        mint,
        destAta,
        payer.publicKey,
        rawAmount,
        decimals,
        [],
        TOKEN_2022_PROGRAM_ID
      )
    );
    return sendAndConfirmTransaction(this.connection, tx, [payer], { commitment: "confirmed" });
  }

  async getTokenInfo(mint: PublicKey): Promise<TokenInfoResult> {
    const mintInfo = await getMint(this.connection, mint, "confirmed", TOKEN_2022_PROGRAM_ID);
    const metadata = await getTokenMetadata(this.connection, mint, "confirmed", TOKEN_2022_PROGRAM_ID);
    return {
      mint,
      decimals: mintInfo.decimals,
      supply: mintInfo.supply,
      name: metadata?.name,
      symbol: metadata?.symbol,
      uri: metadata?.uri,
    };
  }

  async getAtaBalance(ata: PublicKey): Promise<bigint> {
    const account = await getAccount(this.connection, ata, "confirmed", TOKEN_2022_PROGRAM_ID);
    return account.amount;
  }
}
