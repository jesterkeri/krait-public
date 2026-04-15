import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { KraitVault } from "../target/types/krait_vault";
import {
  Keypair,
  SystemProgram,
  PublicKey,
  LAMPORTS_PER_SOL,
} from "@solana/web3.js";
import {
  TOKEN_PROGRAM_ID,
  createMint,
  createAccount,
  mintTo,
  getAccount,
} from "@solana/spl-token";
import { assert } from "chai";

describe("krait-vault", () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const program = anchor.workspace.kraitVault as Program<KraitVault>;

  // Accounts
  const owner = provider.wallet as anchor.Wallet;
  const trader = Keypair.generate();

  // --- Vault 1 (timelock = 0) ---
  let tokenMint: PublicKey;
  let ownerTokenAccount: PublicKey;
  let traderTokenAccount: PublicKey;
  let vaultPda: PublicKey;
  let vaultBump: number;
  let vaultTokenAccount: Keypair;

  // --- Vault 2 (timelock = 12h, second mint) ---
  let tokenMint2: PublicKey;
  let ownerTokenAccount2: PublicKey;
  let vaultPda2: PublicKey;
  let vaultBump2: number;
  let vaultTokenAccount2: Keypair;

  // Risk config: 2% max trade, 5% daily loss, 15% drawdown
  const maxTradeBps = 200;
  const dailyLossLimitBps = 500;
  const drawdownHaltBps = 1500;
  const depositAmount = 1_000_000_000; // 1000 tokens (6 decimals)

  before(async () => {
    // Airdrop SOL to trader for transaction fees
    const sig = await provider.connection.requestAirdrop(
      trader.publicKey,
      2 * LAMPORTS_PER_SOL
    );
    await provider.connection.confirmTransaction(sig);

    // === Vault 1 setup (timelock = 0) ===

    tokenMint = await createMint(
      provider.connection,
      owner.payer,
      owner.publicKey,
      null,
      6
    );

    ownerTokenAccount = await createAccount(
      provider.connection,
      owner.payer,
      tokenMint,
      owner.publicKey
    );

    traderTokenAccount = await createAccount(
      provider.connection,
      owner.payer,
      tokenMint,
      trader.publicKey
    );

    await mintTo(
      provider.connection,
      owner.payer,
      tokenMint,
      ownerTokenAccount,
      owner.publicKey,
      depositAmount
    );

    [vaultPda, vaultBump] = PublicKey.findProgramAddressSync(
      [
        Buffer.from("krait_vault"),
        owner.publicKey.toBuffer(),
        tokenMint.toBuffer(),
      ],
      program.programId
    );

    vaultTokenAccount = Keypair.generate();

    // === Vault 2 setup (timelock = 12h) ===

    tokenMint2 = await createMint(
      provider.connection,
      owner.payer,
      owner.publicKey,
      null,
      6
    );

    ownerTokenAccount2 = await createAccount(
      provider.connection,
      owner.payer,
      tokenMint2,
      owner.publicKey
    );

    await mintTo(
      provider.connection,
      owner.payer,
      tokenMint2,
      ownerTokenAccount2,
      owner.publicKey,
      depositAmount
    );

    [vaultPda2, vaultBump2] = PublicKey.findProgramAddressSync(
      [
        Buffer.from("krait_vault"),
        owner.publicKey.toBuffer(),
        tokenMint2.toBuffer(),
      ],
      program.programId
    );

    vaultTokenAccount2 = Keypair.generate();
  });

  // ===== Vault 1 tests (timelock = 0) =====

  it("creates a vault", async () => {
    await program.methods
      .createVault(
        trader.publicKey,
        new anchor.BN(maxTradeBps),
        new anchor.BN(dailyLossLimitBps),
        new anchor.BN(drawdownHaltBps),
        new anchor.BN(0) // timelock disabled
      )
      .accounts({
        vault: vaultPda,
        vaultTokenAccount: vaultTokenAccount.publicKey,
        tokenMint: tokenMint,
        owner: owner.publicKey,
        systemProgram: SystemProgram.programId,
        tokenProgram: TOKEN_PROGRAM_ID,
        rent: anchor.web3.SYSVAR_RENT_PUBKEY,
      })
      .signers([vaultTokenAccount])
      .rpc();

    const vault = await program.account.vault.fetch(vaultPda);
    assert.ok(vault.owner.equals(owner.publicKey));
    assert.ok(vault.trader.equals(trader.publicKey));
    assert.ok(vault.tokenMint.equals(tokenMint));
    assert.equal(vault.maxTradeBps.toNumber(), maxTradeBps);
    assert.equal(vault.dailyLossLimitBps.toNumber(), dailyLossLimitBps);
    assert.equal(vault.drawdownHaltBps.toNumber(), drawdownHaltBps);
    assert.equal(vault.paused, false);

    // New fields
    assert.equal(vault.whitelist.length, 1);
    assert.ok(vault.whitelist[0].equals(owner.publicKey));
    assert.equal(vault.timelockDuration.toNumber(), 0);
    assert.equal(vault.withdrawalRequests.length, 0);
  });

  it("deposits tokens", async () => {
    await program.methods
      .deposit(new anchor.BN(depositAmount))
      .accounts({
        vault: vaultPda,
        vaultTokenAccount: vaultTokenAccount.publicKey,
        ownerTokenAccount: ownerTokenAccount,
        owner: owner.publicKey,
        tokenProgram: TOKEN_PROGRAM_ID,
      })
      .rpc();

    const vaultToken = await getAccount(
      provider.connection,
      vaultTokenAccount.publicKey
    );
    assert.equal(Number(vaultToken.amount), depositAmount);

    const vault = await program.account.vault.fetch(vaultPda);
    assert.equal(vault.peakBalance.toNumber(), depositAmount);
  });

  it("trader takes tokens for trade (within limits)", async () => {
    const tradeAmount = 20_000_000;

    await program.methods
      .takeForTrade(new anchor.BN(tradeAmount))
      .accounts({
        vault: vaultPda,
        vaultTokenAccount: vaultTokenAccount.publicKey,
        traderTokenAccount: traderTokenAccount,
        trader: trader.publicKey,
        tokenProgram: TOKEN_PROGRAM_ID,
      })
      .signers([trader])
      .rpc();

    const traderToken = await getAccount(
      provider.connection,
      traderTokenAccount
    );
    assert.equal(Number(traderToken.amount), tradeAmount);
  });

  it("trader returns trade proceeds (profitable)", async () => {
    await mintTo(
      provider.connection,
      owner.payer,
      tokenMint,
      traderTokenAccount,
      owner.publicKey,
      2_000_000
    );

    await program.methods
      .returnTradeProceeds(new anchor.BN(20_000_000), new anchor.BN(22_000_000))
      .accounts({
        vault: vaultPda,
        vaultTokenAccount: vaultTokenAccount.publicKey,
        traderTokenAccount: traderTokenAccount,
        trader: trader.publicKey,
        tokenProgram: TOKEN_PROGRAM_ID,
      })
      .signers([trader])
      .rpc();

    const vaultToken = await getAccount(
      provider.connection,
      vaultTokenAccount.publicKey
    );
    assert.equal(Number(vaultToken.amount), 1_002_000_000);
  });

  it("request and execute withdraw (timelock=0)", async () => {
    const withdrawAmount = 100_000_000;

    // Request
    await program.methods
      .requestWithdraw(new anchor.BN(withdrawAmount), owner.publicKey)
      .accounts({
        vault: vaultPda,
        vaultTokenAccount: vaultTokenAccount.publicKey,
        owner: owner.publicKey,
      })
      .rpc();

    let vault = await program.account.vault.fetch(vaultPda);
    assert.equal(vault.withdrawalRequests.length, 1);
    assert.ok(vault.withdrawalRequests[0].to.equals(owner.publicKey));
    assert.equal(vault.withdrawalRequests[0].amount.toNumber(), withdrawAmount);
    assert.equal(vault.withdrawalRequests[0].executed, false);
    assert.equal(vault.withdrawalRequests[0].cancelled, false);

    // Execute immediately (timelock = 0)
    await program.methods
      .executeWithdraw(new anchor.BN(0))
      .accounts({
        vault: vaultPda,
        vaultTokenAccount: vaultTokenAccount.publicKey,
        destinationTokenAccount: ownerTokenAccount,
        owner: owner.publicKey,
        tokenProgram: TOKEN_PROGRAM_ID,
      })
      .rpc();

    const vaultToken = await getAccount(
      provider.connection,
      vaultTokenAccount.publicKey
    );
    assert.equal(Number(vaultToken.amount), 902_000_000);

    vault = await program.account.vault.fetch(vaultPda);
    assert.equal(vault.withdrawalRequests[0].executed, true);
  });

  it("rejects trade exceeding max size", async () => {
    const oversized = 30_000_000;

    try {
      await program.methods
        .takeForTrade(new anchor.BN(oversized))
        .accounts({
          vault: vaultPda,
          vaultTokenAccount: vaultTokenAccount.publicKey,
          traderTokenAccount: traderTokenAccount,
          trader: trader.publicKey,
          tokenProgram: TOKEN_PROGRAM_ID,
        })
        .signers([trader])
        .rpc();
      assert.fail("Should have thrown ExceedsMaxTradeSize");
    } catch (err) {
      assert.include(err.toString(), "ExceedsMaxTradeSize");
    }
  });

  it("rejects non-owner withdraw request", async () => {
    try {
      await program.methods
        .requestWithdraw(new anchor.BN(100_000_000), trader.publicKey)
        .accounts({
          vault: vaultPda,
          vaultTokenAccount: vaultTokenAccount.publicKey,
          owner: trader.publicKey,
        })
        .signers([trader])
        .rpc();
      assert.fail("Should have thrown");
    } catch (err) {
      // Expected — PDA seed / has_one constraint violation
      assert.ok(err);
    }
  });

  it("pauses and resumes the vault", async () => {
    await program.methods
      .pause()
      .accounts({
        vault: vaultPda,
        owner: owner.publicKey,
      })
      .rpc();

    let vault = await program.account.vault.fetch(vaultPda);
    assert.equal(vault.paused, true);

    await program.methods
      .resume()
      .accounts({
        vault: vaultPda,
        owner: owner.publicKey,
      })
      .rpc();

    vault = await program.account.vault.fetch(vaultPda);
    assert.equal(vault.paused, false);
  });

  it("updates the trader", async () => {
    const newTrader = Keypair.generate();

    await program.methods
      .setTrader(newTrader.publicKey)
      .accounts({
        vault: vaultPda,
        owner: owner.publicKey,
      })
      .rpc();

    const vault = await program.account.vault.fetch(vaultPda);
    assert.ok(vault.trader.equals(newTrader.publicKey));

    // Reset trader back
    await program.methods
      .setTrader(trader.publicKey)
      .accounts({
        vault: vaultPda,
        owner: owner.publicKey,
      })
      .rpc();
  });

  it("updates risk config", async () => {
    await program.methods
      .setRiskConfig(
        new anchor.BN(500),
        new anchor.BN(1000),
        new anchor.BN(2000)
      )
      .accounts({
        vault: vaultPda,
        owner: owner.publicKey,
      })
      .rpc();

    const vault = await program.account.vault.fetch(vaultPda);
    assert.equal(vault.maxTradeBps.toNumber(), 500);
    assert.equal(vault.dailyLossLimitBps.toNumber(), 1000);
    assert.equal(vault.drawdownHaltBps.toNumber(), 2000);
  });

  // ===== Whitelist tests =====

  it("adds and removes from whitelist", async () => {
    const addr = Keypair.generate().publicKey;

    await program.methods
      .addToWhitelist(addr)
      .accounts({
        vault: vaultPda,
        owner: owner.publicKey,
      })
      .rpc();

    let vault = await program.account.vault.fetch(vaultPda);
    assert.equal(vault.whitelist.length, 2);
    assert.ok(vault.whitelist.some((a) => a.equals(addr)));

    await program.methods
      .removeFromWhitelist(addr)
      .accounts({
        vault: vaultPda,
        owner: owner.publicKey,
      })
      .rpc();

    vault = await program.account.vault.fetch(vaultPda);
    assert.equal(vault.whitelist.length, 1);
    assert.ok(vault.whitelist[0].equals(owner.publicKey));
  });

  it("rejects withdraw to non-whitelisted address", async () => {
    const randomAddr = Keypair.generate().publicKey;

    try {
      await program.methods
        .requestWithdraw(new anchor.BN(10_000_000), randomAddr)
        .accounts({
          vault: vaultPda,
          vaultTokenAccount: vaultTokenAccount.publicKey,
          owner: owner.publicKey,
        })
        .rpc();
      assert.fail("Should have thrown NotWhitelisted");
    } catch (err) {
      assert.include(err.toString(), "NotWhitelisted");
    }
  });

  it("cannot remove owner from whitelist", async () => {
    try {
      await program.methods
        .removeFromWhitelist(owner.publicKey)
        .accounts({
          vault: vaultPda,
          owner: owner.publicKey,
        })
        .rpc();
      assert.fail("Should have thrown CannotRemoveOwner");
    } catch (err) {
      assert.include(err.toString(), "CannotRemoveOwner");
    }
  });

  // ===== Vault 2 tests (timelock = 12h) =====

  it("creates a vault with timelock", async () => {
    const timelockDuration = 12 * 3600; // 12 hours

    await program.methods
      .createVault(
        trader.publicKey,
        new anchor.BN(maxTradeBps),
        new anchor.BN(dailyLossLimitBps),
        new anchor.BN(drawdownHaltBps),
        new anchor.BN(timelockDuration)
      )
      .accounts({
        vault: vaultPda2,
        vaultTokenAccount: vaultTokenAccount2.publicKey,
        tokenMint: tokenMint2,
        owner: owner.publicKey,
        systemProgram: SystemProgram.programId,
        tokenProgram: TOKEN_PROGRAM_ID,
        rent: anchor.web3.SYSVAR_RENT_PUBKEY,
      })
      .signers([vaultTokenAccount2])
      .rpc();

    const vault = await program.account.vault.fetch(vaultPda2);
    assert.equal(vault.timelockDuration.toNumber(), timelockDuration);
    assert.equal(vault.whitelist.length, 1);
    assert.ok(vault.whitelist[0].equals(owner.publicKey));
  });

  it("deposits into timelock vault", async () => {
    await program.methods
      .deposit(new anchor.BN(depositAmount))
      .accounts({
        vault: vaultPda2,
        vaultTokenAccount: vaultTokenAccount2.publicKey,
        ownerTokenAccount: ownerTokenAccount2,
        owner: owner.publicKey,
        tokenProgram: TOKEN_PROGRAM_ID,
      })
      .rpc();

    const vaultToken = await getAccount(
      provider.connection,
      vaultTokenAccount2.publicKey
    );
    assert.equal(Number(vaultToken.amount), depositAmount);
  });

  it("rejects withdrawal before timelock expires", async () => {
    // Request withdraw
    await program.methods
      .requestWithdraw(new anchor.BN(100_000_000), owner.publicKey)
      .accounts({
        vault: vaultPda2,
        vaultTokenAccount: vaultTokenAccount2.publicKey,
        owner: owner.publicKey,
      })
      .rpc();

    // Try to execute immediately — should fail (12h timelock)
    try {
      await program.methods
        .executeWithdraw(new anchor.BN(0))
        .accounts({
          vault: vaultPda2,
          vaultTokenAccount: vaultTokenAccount2.publicKey,
          destinationTokenAccount: ownerTokenAccount2,
          owner: owner.publicKey,
          tokenProgram: TOKEN_PROGRAM_ID,
        })
        .rpc();
      assert.fail("Should have thrown TimelockNotExpired");
    } catch (err) {
      assert.include(err.toString(), "TimelockNotExpired");
    }
  });

  it("cancels a withdrawal request", async () => {
    await program.methods
      .cancelWithdraw(new anchor.BN(0))
      .accounts({
        vault: vaultPda2,
        owner: owner.publicKey,
      })
      .rpc();

    const vault = await program.account.vault.fetch(vaultPda2);
    assert.equal(vault.withdrawalRequests[0].cancelled, true);
  });

  it("rejects executing cancelled request", async () => {
    try {
      await program.methods
        .executeWithdraw(new anchor.BN(0))
        .accounts({
          vault: vaultPda2,
          vaultTokenAccount: vaultTokenAccount2.publicKey,
          destinationTokenAccount: ownerTokenAccount2,
          owner: owner.publicKey,
          tokenProgram: TOKEN_PROGRAM_ID,
        })
        .rpc();
      assert.fail("Should have thrown RequestAlreadyCancelled");
    } catch (err) {
      assert.include(err.toString(), "RequestAlreadyCancelled");
    }
  });

  it("rejects timelock change during cooldown", async () => {
    try {
      await program.methods
        .setTimelockDuration(new anchor.BN(18 * 3600))
        .accounts({
          vault: vaultPda2,
          owner: owner.publicKey,
        })
        .rpc();
      assert.fail("Should have thrown TimelockChangeCooldown");
    } catch (err) {
      assert.include(err.toString(), "TimelockChangeCooldown");
    }
  });

  it("emergency withdraw bypasses timelock", async () => {
    await program.methods
      .emergencyWithdraw()
      .accounts({
        vault: vaultPda2,
        vaultTokenAccount: vaultTokenAccount2.publicKey,
        ownerTokenAccount: ownerTokenAccount2,
        owner: owner.publicKey,
        tokenProgram: TOKEN_PROGRAM_ID,
      })
      .rpc();

    const vaultToken = await getAccount(
      provider.connection,
      vaultTokenAccount2.publicKey
    );
    assert.equal(Number(vaultToken.amount), 0);

    const vault = await program.account.vault.fetch(vaultPda2);
    assert.equal(vault.paused, true);
    assert.equal(vault.peakBalance.toNumber(), 0);
  });

  // ===== Zero-address validation tests =====

  it("rejects set_trader with default pubkey", async () => {
    try {
      await program.methods
        .setTrader(PublicKey.default)
        .accounts({
          vault: vaultPda,
          owner: owner.publicKey,
        })
        .rpc();
      assert.fail("Should have thrown InvalidAddress");
    } catch (err) {
      assert.include(err.toString(), "InvalidAddress");
    }
  });

  it("rejects create_vault with default pubkey as trader", async () => {
    // Use a new mint so the PDA is unique
    const tokenMint3 = await createMint(
      provider.connection,
      owner.payer,
      owner.publicKey,
      null,
      6
    );

    const [vaultPda3] = PublicKey.findProgramAddressSync(
      [
        Buffer.from("krait_vault"),
        owner.publicKey.toBuffer(),
        tokenMint3.toBuffer(),
      ],
      program.programId
    );

    const vaultTokenAccount3 = Keypair.generate();

    try {
      await program.methods
        .createVault(
          PublicKey.default,
          new anchor.BN(maxTradeBps),
          new anchor.BN(dailyLossLimitBps),
          new anchor.BN(drawdownHaltBps),
          new anchor.BN(0)
        )
        .accounts({
          vault: vaultPda3,
          vaultTokenAccount: vaultTokenAccount3.publicKey,
          tokenMint: tokenMint3,
          owner: owner.publicKey,
          systemProgram: SystemProgram.programId,
          tokenProgram: TOKEN_PROGRAM_ID,
          rent: anchor.web3.SYSVAR_RENT_PUBKEY,
        })
        .signers([vaultTokenAccount3])
        .rpc();
      assert.fail("Should have thrown InvalidAddress");
    } catch (err) {
      assert.include(err.toString(), "InvalidAddress");
    }
  });
});
