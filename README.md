# Krait

An AI trading agent that trades forex and crypto for you, 24/7.

Krait reads charts, reasons through setups, executes trades across multiple chains and brokers, and learns from what worked and what didn't — so you don't have to sit in front of a screen to catch moves.

**Live demo:** https://krait-two.vercel.app

## What's in this repo

This repo shows the parts of Krait that are safe to open-source:

- `web/` — trading terminal UI (Vite + React 19 + Tailwind + lightweight-charts)
- `contracts/` — non-custodial vault contracts on three ecosystems:
  - `contracts/move/` — Sui (Move)
  - `contracts/solidity/` — Base + Monad (Solidity / Foundry)
  - `contracts/anchor/` — Solana (Anchor / Rust)

The trading engine, strategy library, agent reasoning, memory architecture, execution routing, and production infrastructure live in a separate private repo.

## Vault architecture

Every vault follows the same non-custodial pattern across all three ecosystems:

- **Owner** — deposits, withdraws, pauses, sets risk config and trader address.
- **Trader** — the AI agent's KMS-managed key. Can only open and close trades. Cannot withdraw.

On-chain risk enforcement inside `takeForTrade`:

- **Max trade size** — `amount ≤ vaultBalance × maxTradeBps / 10_000`
- **Drawdown halt** — `(peakBalance − currentBalance) / peakBalance < drawdownHaltBps / 10_000`
- **Daily loss limit** — `dailyLossAccumulated < peakBalance × dailyLossLimitBps / 10_000`

These cannot be bypassed, even by the agent.

## Running the web terminal

```bash
cd web
pnpm install
pnpm dev
```

Open http://localhost:3003

**Note:** the web terminal is a client for Krait's backend. Running it standalone shows the UI but most data calls (candles, trades, wallet, agent state) require a Krait API server, which is not part of this repo. For an end-to-end view of the product, use the live demo at [krait-two.vercel.app](https://krait-two.vercel.app).

## Building the contracts

Each ecosystem has its own README with build/test commands:

- **Sui:** [`contracts/move/README.md`](contracts/move/README.md)
- **Base / Monad:** [`contracts/solidity/krait-vault/README.md`](contracts/solidity/krait-vault/README.md)
- **Solana:** [`contracts/anchor/README.md`](contracts/anchor/README.md)

## License

MIT — see [LICENSE](LICENSE).
