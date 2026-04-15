# Krait Vault — Solana

Non-custodial vault program written in Anchor (Rust).

A vault is a PDA derived from `["krait_vault", owner, mint]`. The owner deposits SPL tokens; the trader address (the AI agent) can only call `take_for_trade` and `return_trade_proceeds`. Withdrawal is owner-only. Risk config (max trade size, daily loss limit, drawdown halt) is enforced on-chain.

## Prerequisites

- Rust toolchain
- Solana CLI 3.1+
- Anchor CLI 0.32.1
- Yarn (Anchor's test runner)

## Build

```bash
cd krait-vault
anchor build
```

## Test

```bash
cd krait-vault
anchor test
```

Expected: 22 passing tests covering deposit, trade lifecycle, risk enforcement, timelock, and whitelist behavior.

## Layout

- `programs/krait-vault/src/lib.rs` — program entrypoint
- `tests/krait-vault.ts` — integration tests
