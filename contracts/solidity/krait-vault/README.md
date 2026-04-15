# Krait Vault — Base / Monad

Non-custodial UUPS-upgradeable vault written in Solidity, deployed via Foundry. Runs on Base and Monad.

The factory (`KraitVaultFactory`) deploys a proxy per user per token. The owner deposits and withdraws; the trader address (the AI agent) can only call `takeForTrade` and `returnTradeProceeds`. Risk config (max trade size, daily loss limit, drawdown halt) is enforced on-chain. Timelock is configurable per vault; emergency withdraw is gated by a 7-day cooldown.

## Prerequisites

- Foundry (`curl -L https://foundry.paradigm.xyz | bash && foundryup`)

## Install dependencies

```bash
forge install
```

This pulls OpenZeppelin upgradeable contracts, forge-std, and openzeppelin-foundry-upgrades.

## Build

```bash
forge build
```

## Test

```bash
forge test
```

Expected: 54 passing tests covering deposit, trade lifecycle, risk enforcement, timelock, whitelist, and UUPS upgrade behavior.

## Layout

- `src/KraitVault.sol` — vault implementation
- `src/KraitVaultFactory.sol` — factory that deploys vault proxies
- `test/` — forge tests
- `script/` — deployment scripts (require `$DEPLOYER_PRIVATE_KEY` env var)
