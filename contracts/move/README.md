# Krait Vault — Sui

Non-custodial vault written in Move.

A vault is a shared `Vault<T>` object parameterized by the deposit coin type. The owner deposits and withdraws; the trader address (the AI agent) can only call `take_for_trade` and `return_trade_proceeds`. Risk config (max trade size, daily loss limit, drawdown halt) is enforced on-chain via the `Clock` object.

## Prerequisites

- Sui CLI (`cargo install --locked --git https://github.com/MystenLabs/sui.git sui`)

## Build

```bash
cd krait_vault
sui move build
```

## Test

```bash
cd krait_vault
sui move test
```

Expected: 25 passing tests covering deposit, trade lifecycle, risk enforcement, timelock, and whitelist behavior.

## Layout

- `sources/` — Move source
- `tests/` — Move unit tests
