# Krait

An AI trading agent that trades forex and crypto for you, 24/7.

Krait reads charts, reasons through setups, executes trades across multiple chains and brokers, and learns from what worked and what didn't — so you don't have to sit in front of a screen to catch moves.

**Live demo:** https://krait-two.vercel.app

## What's in this repo

This is a public preview of Krait's frontend terminal and non-custodial vault contracts. The trading engine, strategy library, agent reasoning, and private infrastructure live in a separate repo.

- `web/` — trading terminal UI (Vite + React 19 + Tailwind + lightweight-charts)
- `contracts/` — non-custodial vault contracts on three ecosystems:
  - `contracts/move/` — Sui (Move)
  - `contracts/solidity/` — Base + Monad (Solidity / Foundry)
  - `contracts/anchor/` — Solana (Anchor / Rust)

## Vault architecture

Every vault follows the same non-custodial pattern:

- **Owner** deposits, withdraws, pauses, and sets risk config.
- **Trader** is the AI agent — can only open and close trades, never withdraw.
- On-chain risk checks enforce max trade size, daily loss limit, and drawdown halt. These cannot be bypassed, even by the agent.

## Running the web terminal

```bash
cd web
pnpm install
pnpm dev
```

Open http://localhost:3003

## Building the contracts

**Sui (Move):**
```bash
cd contracts/move/krait_vault
sui move test
```

**Base / Monad (Solidity):**
```bash
cd contracts/solidity/krait-vault
forge install   # re-adds OpenZeppelin dependencies
forge test
```

**Solana (Anchor):**
```bash
cd contracts/anchor/krait-vault
anchor test
```

## License

MIT — see [LICENSE](LICENSE).
