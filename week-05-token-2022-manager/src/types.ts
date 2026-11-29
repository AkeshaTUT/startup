import { PublicKey } from "@solana/web3.js";

export interface CreateTokenParams {
  name: string;
  symbol: string;
  uri?: string;
  decimals: number;
  initialSupply?: string;
  additionalMetadata?: Array<[string, string]>;
}

export interface TokenInfoResult {
  mint: PublicKey;
  decimals: number;
  supply: bigint;
  name?: string;
  symbol?: string;
  uri?: string;
}
