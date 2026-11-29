import { expect } from "chai";
import { ExtensionType, LENGTH_SIZE, TYPE_SIZE, getMintLen } from "@solana/spl-token";
import { pack, type TokenMetadata } from "@solana/spl-token-metadata";
import { Keypair } from "@solana/web3.js";
import { calculateMetadataMintSpace } from "../src/token_manager";

describe("Token-2022 Extensions & Metadata Layout Tests", () => {
  const authority = Keypair.generate().publicKey;
  const mint = Keypair.generate().publicKey;

  it("рассчитывает базовый размер Mint с MetadataPointer", () => {
    expect(getMintLen([ExtensionType.MetadataPointer])).to.equal(234);
  });

  it("корректно учитывает TYPE_SIZE + LENGTH_SIZE + pack(metadata)", () => {
    const metadata: TokenMetadata = {
      updateAuthority: authority,
      mint,
      name: "Akesha Ecosystem Token",
      symbol: "AKSH",
      uri: "https://example.com/token.json",
      additionalMetadata: [],
    };
    const packed = pack(metadata);
    expect(calculateMetadataMintSpace(metadata)).to.equal(234 + TYPE_SIZE + LENGTH_SIZE + packed.length);
  });

  it("увеличивает размер при добавлении additionalMetadata", () => {
    const base: TokenMetadata = {
      updateAuthority: authority,
      mint,
      name: "Token",
      symbol: "TKN",
      uri: "",
      additionalMetadata: [],
    };
    const extended: TokenMetadata = {
      ...base,
      additionalMetadata: [["network", "devnet"]],
    };
    expect(calculateMetadataMintSpace(extended)).to.be.greaterThan(calculateMetadataMintSpace(base));
  });
});
