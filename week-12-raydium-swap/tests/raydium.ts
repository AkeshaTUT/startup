/**
 * Неделя 12: vault + Raydium CLMM swap на devnet
 *
 * Подготовка:
 *   - admin создаёт TOKEN_A / TOKEN_B и CLMM-пул с ценой 1 (+ пустой пул A / C для WrongPool)
 *   - admin своим кошельком кладёт ликвидность в пул A / B
 *   - vault для TOKEN_A, пользователь вносит 1000 TOKEN_A
 *
 * Тесты: add_pair_token, swap 300 A → B, пауза deposit/withdraw, отказы,
 * swap всего B → A + sync_vault одной транзакцией, вывод пользователя.
 */

import * as anchor from "@coral-xyz/anchor";
import { Program, BN } from "@coral-xyz/anchor";
import {
  TOKEN_PROGRAM_ID,
  TOKEN_2022_PROGRAM_ID,
  createMint,
  createAccount,
  getOrCreateAssociatedTokenAccount,
  mintTo,
  getAccount,
  transfer,
} from "@solana/spl-token";
import {
  Connection,
  Keypair,
  PublicKey,
  LAMPORTS_PER_SOL,
  SystemProgram,
  Transaction,
  ComputeBudgetProgram,
  AccountMeta,
} from "@solana/web3.js";
import {
  Raydium,
  DEVNET_PROGRAM_ID,
  DEV_API_URLS,
  TxVersion,
  PoolUtils,
  TickUtils,
  getPdaExBitmapAccount,
} from "@raydium-io/raydium-sdk-v2";
import Decimal from "decimal.js";
import { assert } from "chai";
import { SimpleVault } from "../target/types/simple_vault";

const CLMM = DEVNET_PROGRAM_ID.CLMM_PROGRAM_ID;
const MEMO_PROGRAM_ID = new PublicKey("MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr");
const UNIT = 1_000_000;
const TICK_SPACING = 60;
const U64_MAX = new BN("18446744073709551615");

interface VaultCtx {
  state: PublicKey;
  accA: PublicKey;
  accB: PublicKey;
  mintA: PublicKey;
  mintB: PublicKey;
}

describe("simple_vault + Raydium CLMM swap (неделя 12)", () => {
  const env = anchor.AnchorProvider.env();
  const provider = new anchor.AnchorProvider(new Connection(env.connection.rpcEndpoint, "confirmed"), env.wallet, {
    commitment: "confirmed",
    preflightCommitment: "confirmed",
  });
  anchor.setProvider(provider);
  const connection = provider.connection;
  const program = anchor.workspace.SimpleVault as Program<SimpleVault>;
  const admin = (provider.wallet as anchor.Wallet).payer;
  const user = Keypair.generate();

  let raydium: Raydium;
  let tokenA: PublicKey;
  let tokenB: PublicKey;
  let tokenC: PublicKey;
  let poolId: PublicKey;
  let otherPoolId: PublicKey;

  let vault: VaultCtx;
  let shareMint: PublicKey;
  let userCard: PublicKey;
  let userTokenA: PublicKey;
  let userShares: PublicKey;

  const balance = async (acc: PublicKey) => (await getAccount(connection, acc)).amount;
  const cu = ComputeBudgetProgram.setComputeUnitLimit({ units: 1_000_000 });
  const exBitmap = () => getPdaExBitmapAccount(CLMM, poolId).publicKey;
  const writable = (pubkey: PublicKey): AccountMeta => ({ pubkey, isSigner: false, isWritable: true });
  const fetchVault = (state: PublicKey) => program.account.vaultState.fetch(state);

  const expectError = async (fn: () => Promise<unknown>, code: string) => {
    try {
      await fn();
    } catch (e: any) {
      const text = `${e?.error?.errorCode?.code ?? ""} ${e?.message ?? ""} ${(e?.logs ?? []).join(" ")}`;
      assert.include(text, code, `ожидали ошибку ${code}, получили: ${text.slice(0, 300)}`);
      return;
    }
    assert.fail(`ожидали ошибку ${code}, но вызов прошёл`);
  };

  const poolInfo = () => raydium.clmm.getPoolInfoFromRpc(poolId.toBase58());

  const quote = async (inputMint: PublicKey, amountIn: BN) => {
    const { poolInfo: info, poolKeys, computePoolInfo, tickData } = await poolInfo();
    const out = info.mintA.address === inputMint.toBase58() ? info.mintB : info.mintA;
    const res = PoolUtils.computeAmountOutFormat({
      poolInfo: computePoolInfo,
      tickArrayCache: tickData[poolId.toBase58()],
      amountIn,
      tokenOut: out,
      slippage: 0.05,
      epochInfo: await raydium.fetchEpochInfo(),
    } as any);
    return { info, poolKeys, computePoolInfo, res };
  };

  const vaultSwap = async (
    v: VaultCtx,
    amountIn: BN,
    minOut: BN,
    aToB: boolean,
    opts: { signer?: Keypair; pool?: PublicKey; swapPoolVaults?: boolean; quoteAmount?: BN } = {}
  ) => {
    const signer = opts.signer ?? admin;
    const input = aToB ? v.mintA : v.mintB;
    const output = aToB ? v.mintB : v.mintA;
    const { info, poolKeys, computePoolInfo, res } = await quote(input, opts.quoteAmount ?? amountIn);
    const poolVault = (mint: PublicKey) =>
      new PublicKey(info.mintA.address === mint.toBase58() ? poolKeys.vault.A : poolKeys.vault.B);
    let [inputVault, outputVault] = [poolVault(input), poolVault(output)];
    if (opts.swapPoolVaults) [inputVault, outputVault] = [outputVault, inputVault];

    return program.methods
      .swap(amountIn, minOut, aToB)
      .accounts({
        admin: signer.publicKey,
        vaultState: v.state,
        vaultTokenAccount: v.accA,
        vaultTokenAccountB: v.accB,
        ammConfig: new PublicKey(poolKeys.config.id),
        poolState: opts.pool ?? poolId,
        inputVault,
        outputVault,
        observationState: computePoolInfo.observationId,
        inputVaultMint: input,
        outputVaultMint: output,
        clmmProgram: CLMM,
        tokenProgram: TOKEN_PROGRAM_ID,
        tokenProgram2022: TOKEN_2022_PROGRAM_ID,
        memoProgram: MEMO_PROGRAM_ID,
      } as any)
      .remainingAccounts([writable(exBitmap()), ...res.remainingAccounts.map(writable)])
      .preInstructions([cu])
      .signers(signer === admin ? [] : [signer]);
  };

  const syncVault = (v: VaultCtx, signer: Keypair = admin) =>
    program.methods
      .syncVault()
      .accounts({ admin: signer.publicKey, vaultState: v.state, vaultTokenAccount: v.accA, vaultTokenAccountB: v.accB } as any)
      .signers(signer === admin ? [] : [signer]);

  const depositOrWithdraw = (method: "deposit" | "withdraw", amount: number) =>
    (program.methods as any)
      [method](new BN(amount))
      .accounts({
        vaultState: vault.state,
        userCard,
        vaultTokenAccount: vault.accA,
        shareMint,
        userTokenAccount: userTokenA,
        userShareAccount: userShares,
        user: user.publicKey,
      })
      .signers([user])
      .rpc();

  before(async () => {
    await provider.sendAndConfirm(
      new Transaction().add(
        SystemProgram.transfer({ fromPubkey: admin.publicKey, toPubkey: user.publicKey, lamports: 0.05 * LAMPORTS_PER_SOL })
      ),
      [admin]
    );

    tokenA = await createMint(connection, admin, admin.publicKey, null, 6);
    tokenB = await createMint(connection, admin, admin.publicKey, null, 6);
    tokenC = await createMint(connection, admin, admin.publicKey, null, 6);
    for (const mint of [tokenA, tokenB]) {
      const ata = await getOrCreateAssociatedTokenAccount(connection, admin, mint, admin.publicKey);
      await mintTo(connection, admin, mint, ata.address, admin, 1_000_000 * UNIT);
    }

    raydium = await Raydium.load({
      owner: admin,
      connection,
      cluster: "devnet",
      disableFeatureCheck: true,
      disableLoadToken: true,
      blockhashCommitment: "finalized",
      urlConfigs: DEV_API_URLS,
    });
    const configs = await raydium.api.getClmmConfigs();
    const config = configs.find((c) => c.tickSpacing === TICK_SPACING)!;
    const token = (mint: PublicKey) =>
      ({ address: mint.toBase58(), programId: TOKEN_PROGRAM_ID.toBase58(), decimals: 6 } as any);
    const createPool = async (m1: PublicKey, m2: PublicKey) => {
      const created = await raydium.clmm.createPool({
        programId: CLMM,
        mint1: token(m1),
        mint2: token(m2),
        ammConfig: { ...config, id: new PublicKey(config.id), fundOwner: "", description: "" } as any,
        initialPrice: new Decimal(1),
        txVersion: TxVersion.V0,
      });
      await created.execute({ sendAndConfirm: true });
      return new PublicKey(String((created.extInfo as any).address.id));
    };
    poolId = await createPool(tokenA, tokenB);
    otherPoolId = await createPool(tokenA, tokenC);

    const { poolInfo: info, poolKeys } = await poolInfo();
    const tickAt = (price: number) => TickUtils.getPriceAndTick({ poolInfo: info, price: new Decimal(price), baseIn: true }).tick;
    const lp = await raydium.clmm.openPositionFromBase({
      poolInfo: info,
      poolKeys,
      tickLower: tickAt(0.5),
      tickUpper: tickAt(2),
      base: "MintA",
      baseAmount: new BN(10_000 * UNIT),
      otherAmountMax: new BN(20_000 * UNIT),
      ownerInfo: { useSOLBalance: false },
      nft2022: true,
      txVersion: TxVersion.V0,
    } as any);
    await lp.execute({ sendAndConfirm: true });

    vault = {
      state: PublicKey.findProgramAddressSync([Buffer.from("vault"), tokenA.toBuffer()], program.programId)[0],
      accA: PublicKey.findProgramAddressSync([Buffer.from("vault_tokens"), tokenA.toBuffer()], program.programId)[0],
      accB: PublicKey.findProgramAddressSync([Buffer.from("vault_tokens_b"), tokenA.toBuffer()], program.programId)[0],
      mintA: tokenA,
      mintB: tokenB,
    };
    shareMint = PublicKey.findProgramAddressSync([Buffer.from("share_mint"), tokenA.toBuffer()], program.programId)[0];
    [userCard] = PublicKey.findProgramAddressSync(
      [Buffer.from("user_card"), vault.state.toBuffer(), user.publicKey.toBuffer()],
      program.programId
    );
    await program.methods
      .initializeVault()
      .accounts({ vaultState: vault.state, vaultTokenAccount: vault.accA, shareMint, tokenMint: tokenA, admin: admin.publicKey } as any)
      .rpc();
    await program.methods
      .createUserCard()
      .accounts({ vaultState: vault.state, userCard, user: user.publicKey } as any)
      .signers([user])
      .rpc();

    userTokenA = await createAccount(connection, admin, tokenA, user.publicKey);
    userShares = await createAccount(connection, admin, shareMint, user.publicKey);
    await mintTo(connection, admin, tokenA, userTokenA, admin, 1000 * UNIT);
    await depositOrWithdraw("deposit", 1000 * UNIT);
  });

  it("add_pair_token: не админ — ошибка", async () => {
    await expectError(
      () =>
        program.methods
          .addPairToken()
          .accounts({ vaultState: vault.state, tokenMintB: tokenB, vaultTokenAccountB: vault.accB, admin: user.publicKey } as any)
          .signers([user])
          .rpc(),
      "Unauthorized"
    );
  });

  it("add_pair_token: vault получает аккаунт для TOKEN_B", async () => {
    await program.methods
      .addPairToken()
      .accounts({ vaultState: vault.state, tokenMintB: tokenB, vaultTokenAccountB: vault.accB, admin: admin.publicKey } as any)
      .rpc();
    assert.equal(await balance(vault.accB), BigInt(0));
  });

  it("swap: не админ — ошибка", async () => {
    await expectError(async () => (await vaultSwap(vault, new BN(10 * UNIT), new BN(0), true, { signer: user })).rpc(), "Unauthorized");
  });

  it("swap: пул другой пары (A / C) — ошибка WrongPool", async () => {
    await expectError(async () => (await vaultSwap(vault, new BN(10 * UNIT), new BN(0), true, { pool: otherPoolId })).rpc(), "WrongPool");
  });

  it("swap: vault меняет 300 A → B через пул", async () => {
    const { res } = await quote(tokenA, new BN(300 * UNIT));
    await (await vaultSwap(vault, new BN(300 * UNIT), res.minAmountOut.amount.raw, true)).rpc();
    assert.equal(await balance(vault.accA), BigInt(700 * UNIT));
    assert.isTrue((await fetchVault(vault.state)).inMarket);
  });

  it("deposit и withdraw на паузе, пока деньги в рынке", async () => {
    await expectError(() => depositOrWithdraw("deposit", 1 * UNIT), "InMarket");
    await expectError(() => depositOrWithdraw("withdraw", 1 * UNIT), "InMarket");
  });

  it("sync_vault: есть TOKEN_B — ошибка TokenBNotZero", async () => {
    await expectError(() => syncVault(vault).rpc(), "TokenBNotZero");
  });

  it("swap всего B → A + sync_vault одной транзакцией", async () => {
    const allB = new BN((await balance(vault.accB)).toString());
    const { res } = await quote(tokenB, allB);
    const syncIx = await syncVault(vault).instruction();
    await (await vaultSwap(vault, U64_MAX, res.minAmountOut.amount.raw, false, { quoteAmount: allB }))
      .postInstructions([syncIx])
      .rpc();

    assert.equal(await balance(vault.accB), BigInt(0));
    const state = await fetchVault(vault.state);
    assert.isFalse(state.inMarket);
    assert.equal(state.totalTokens.toString(), (await balance(vault.accA)).toString());
  });
});
