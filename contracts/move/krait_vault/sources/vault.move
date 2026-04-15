/// Krait Vault — Non-custodial trading vault on Sui
///
/// Users deposit funds into their own vault. The agent (trader) has trade-only
/// permission — it can swap tokens through the vault but cannot withdraw.
/// Only the vault owner can withdraw (to whitelisted addresses, subject to
/// configurable timelock). Risk limits (max trade size, daily loss limit,
/// drawdown halt) are enforced on-chain.
module krait_vault::vault;

use sui::coin::{Self, Coin};
use sui::balance::{Self, Balance};
use sui::clock::Clock;
use sui::event;

// ===== Error codes =====
const ENotOwner: u64 = 0;
const ENotTrader: u64 = 1;
const EExceedsMaxTradeSize: u64 = 2;
const EDailyLossLimitReached: u64 = 3;
const EDrawdownHalt: u64 = 4;
const EVaultPaused: u64 = 5;
const EInsufficientBalance: u64 = 6;
const EZeroAmount: u64 = 7;
const EInvalidBps: u64 = 8;
const ENotWhitelisted: u64 = 9;
const EAlreadyWhitelisted: u64 = 10;
const ECannotRemoveOwner: u64 = 11;
const ETimelockNotExpired: u64 = 12;
const ERequestAlreadyExecuted: u64 = 13;
const ERequestAlreadyCancelled: u64 = 14;
const EInvalidRequestId: u64 = 15;
const EInvalidTimelockDuration: u64 = 16;
const ETimelockChangeCooldown: u64 = 17;
const EWhitelistFull: u64 = 18;
const ETooManyRequests: u64 = 19;
const EInvalidAddress: u64 = 20;

// ===== Limits =====
const MAX_BPS: u64 = 10_000;
const MAX_TRADE_BPS_CAP: u64 = 5_000; // 50% absolute max
const MAX_WHITELIST_SIZE: u64 = 10;
const MAX_WITHDRAWAL_REQUESTS: u64 = 20;
const VAULT_VERSION: u64 = 1;

// ===== Timelock constants (milliseconds) =====
const MIN_TIMELOCK_MS: u64 = 43_200_000;      // 12 hours
const MAX_TIMELOCK_MS: u64 = 86_400_000;      // 24 hours
const TIMELOCK_CHANGE_COOLDOWN_MS: u64 = 604_800_000; // 7 days

// ===== Events =====
public struct VaultCreated has copy, drop {
    vault_id: ID,
    owner: address,
}

public struct Deposited has copy, drop {
    vault_id: ID,
    amount: u64,
}

public struct Withdrawn has copy, drop {
    vault_id: ID,
    amount: u64,
}

public struct TradeExecuted has copy, drop {
    vault_id: ID,
    amount_out: u64,
    timestamp_ms: u64,
}

public struct TraderUpdated has copy, drop {
    vault_id: ID,
    old_trader: address,
    new_trader: address,
}

public struct VaultPausedEvent has copy, drop {
    vault_id: ID,
}

public struct VaultResumedEvent has copy, drop {
    vault_id: ID,
}

public struct RiskConfigUpdated has copy, drop {
    vault_id: ID,
    max_trade_bps: u64,
    daily_loss_limit_bps: u64,
    drawdown_halt_bps: u64,
}

public struct AddressWhitelisted has copy, drop {
    vault_id: ID,
    addr: address,
}

public struct AddressRemovedFromWhitelist has copy, drop {
    vault_id: ID,
    addr: address,
}

public struct WithdrawalRequested has copy, drop {
    vault_id: ID,
    request_id: u64,
    to: address,
    amount: u64,
    execute_after: u64,
}

public struct WithdrawalExecutedEvent has copy, drop {
    vault_id: ID,
    request_id: u64,
    to: address,
    amount: u64,
}

public struct WithdrawalCancelled has copy, drop {
    vault_id: ID,
    request_id: u64,
}

public struct TimelockDurationChanged has copy, drop {
    vault_id: ID,
    new_duration_ms: u64,
}

// ===== Data structures =====
public struct WithdrawalRequest has store, copy, drop {
    to: address,
    amount: u64,
    execute_after: u64,
    executed: bool,
    cancelled: bool,
}

public struct RiskConfig has store, copy, drop {
    /// Max single trade as basis points of vault balance (e.g., 200 = 2%)
    max_trade_bps: u64,
    /// Max daily loss in basis points before halting (e.g., 500 = 5%)
    daily_loss_limit_bps: u64,
    /// Max drawdown from peak in basis points before halting (e.g., 1500 = 15%)
    drawdown_halt_bps: u64,
}

public struct DailyStats has store, copy, drop {
    /// Day identifier (timestamp_ms / 86_400_000)
    day: u64,
    /// Total loss accumulated today (in token units)
    loss_today: u64,
}

// ===== Vault =====
public struct Vault<phantom T> has key, store {
    id: UID,
    owner: address,
    trader: address,
    balance: Balance<T>,
    risk: RiskConfig,
    daily: DailyStats,
    /// Peak balance for drawdown calculation
    peak_balance: u64,
    /// Emergency pause flag
    paused: bool,
    /// Addresses allowed to receive withdrawals
    whitelist: vector<address>,
    /// Timelock duration in ms (0 = disabled, 12h–24h)
    timelock_duration_ms: u64,
    /// When timelock duration was last changed (7-day cooldown)
    timelock_duration_last_changed: u64,
    /// Pending and completed withdrawal requests
    withdrawal_requests: vector<WithdrawalRequest>,
}

// ===== Create =====

/// Create a new vault. The creator is the owner and is auto-whitelisted.
public fun create<T>(
    trader: address,
    max_trade_bps: u64,
    daily_loss_limit_bps: u64,
    drawdown_halt_bps: u64,
    timelock_duration_ms: u64,
    clock: &Clock,
    ctx: &mut TxContext,
): Vault<T> {
    assert!(max_trade_bps > 0 && max_trade_bps <= MAX_TRADE_BPS_CAP, EInvalidBps);
    assert!(daily_loss_limit_bps > 0 && daily_loss_limit_bps <= MAX_BPS, EInvalidBps);
    assert!(drawdown_halt_bps > 0 && drawdown_halt_bps <= MAX_BPS, EInvalidBps);
    assert!(
        timelock_duration_ms == 0 ||
        (timelock_duration_ms >= MIN_TIMELOCK_MS && timelock_duration_ms <= MAX_TIMELOCK_MS),
        EInvalidTimelockDuration,
    );
    assert!(trader != @0x0, EInvalidAddress);

    let owner_addr = ctx.sender();
    let mut whitelist = vector::empty<address>();
    vector::push_back(&mut whitelist, owner_addr);

    let vault = Vault<T> {
        id: object::new(ctx),
        owner: owner_addr,
        trader,
        balance: balance::zero<T>(),
        risk: RiskConfig {
            max_trade_bps,
            daily_loss_limit_bps,
            drawdown_halt_bps,
        },
        daily: DailyStats { day: 0, loss_today: 0 },
        peak_balance: 0,
        paused: false,
        whitelist,
        timelock_duration_ms,
        timelock_duration_last_changed: sui::clock::timestamp_ms(clock),
        withdrawal_requests: vector::empty<WithdrawalRequest>(),
    };

    event::emit(VaultCreated {
        vault_id: object::id(&vault),
        owner: owner_addr,
    });
    event::emit(AddressWhitelisted {
        vault_id: object::id(&vault),
        addr: owner_addr,
    });

    vault
}

/// Create a vault and share it so the trader can access it.
entry fun create_and_share<T>(
    trader: address,
    max_trade_bps: u64,
    daily_loss_limit_bps: u64,
    drawdown_halt_bps: u64,
    timelock_duration_ms: u64,
    clock: &Clock,
    ctx: &mut TxContext,
) {
    let vault = create<T>(
        trader, max_trade_bps, daily_loss_limit_bps, drawdown_halt_bps,
        timelock_duration_ms, clock, ctx,
    );
    transfer::public_share_object(vault);
}

// ===== Deposit (owner only) =====

/// Deposit coins into the vault. Only the owner can deposit.
entry fun deposit<T>(
    vault: &mut Vault<T>,
    payment: Coin<T>,
    ctx: &mut TxContext,
) {
    assert!(vault.owner == ctx.sender(), ENotOwner);
    assert!(!vault.paused, EVaultPaused);

    let amount = coin::value(&payment);
    assert!(amount > 0, EZeroAmount);

    let payment_balance = coin::into_balance(payment);
    balance::join(&mut vault.balance, payment_balance);

    // Update peak if new balance is higher
    let current = balance::value(&vault.balance);
    if (current > vault.peak_balance) {
        vault.peak_balance = current;
    };

    event::emit(Deposited {
        vault_id: object::id(vault),
        amount,
    });
}

// ===== Withdrawal Whitelist =====

/// Add an address to the withdrawal whitelist. Owner only.
entry fun add_to_whitelist<T>(
    vault: &mut Vault<T>,
    addr: address,
    ctx: &mut TxContext,
) {
    assert!(vault.owner == ctx.sender(), ENotOwner);
    assert!(!vector::contains(&vault.whitelist, &addr), EAlreadyWhitelisted);
    assert!(vector::length(&vault.whitelist) < MAX_WHITELIST_SIZE, EWhitelistFull);

    vector::push_back(&mut vault.whitelist, addr);

    event::emit(AddressWhitelisted {
        vault_id: object::id(vault),
        addr,
    });
}

/// Remove an address from the withdrawal whitelist. Owner cannot be removed.
entry fun remove_from_whitelist<T>(
    vault: &mut Vault<T>,
    addr: address,
    ctx: &mut TxContext,
) {
    assert!(vault.owner == ctx.sender(), ENotOwner);
    assert!(addr != vault.owner, ECannotRemoveOwner);
    let (found, idx) = vector::index_of(&vault.whitelist, &addr);
    assert!(found, ENotWhitelisted);

    vector::remove(&mut vault.whitelist, idx);

    event::emit(AddressRemovedFromWhitelist {
        vault_id: object::id(vault),
        addr,
    });
}

// ===== Withdraw (timelock) =====

/// Request a withdrawal. Destination must be whitelisted. Subject to timelock
/// (0 = instant, 12–24h otherwise). The request ID is the index in the
/// withdrawal_requests vector and is emitted in the WithdrawalRequested event.
entry fun request_withdraw<T>(
    vault: &mut Vault<T>,
    amount: u64,
    to: address,
    clock: &Clock,
    ctx: &mut TxContext,
) {
    assert!(vault.owner == ctx.sender(), ENotOwner);
    assert!(amount > 0, EZeroAmount);
    assert!(balance::value(&vault.balance) >= amount, EInsufficientBalance);
    assert!(vector::contains(&vault.whitelist, &to), ENotWhitelisted);
    assert!(vector::length(&vault.withdrawal_requests) < MAX_WITHDRAWAL_REQUESTS, ETooManyRequests);

    let now = sui::clock::timestamp_ms(clock);
    let execute_after = now + vault.timelock_duration_ms;
    let request_id = vector::length(&vault.withdrawal_requests);

    vector::push_back(&mut vault.withdrawal_requests, WithdrawalRequest {
        to,
        amount,
        execute_after,
        executed: false,
        cancelled: false,
    });

    event::emit(WithdrawalRequested {
        vault_id: object::id(vault),
        request_id,
        to,
        amount,
        execute_after,
    });
}

/// Execute a pending withdrawal after the timelock has expired.
entry fun execute_withdraw<T>(
    vault: &mut Vault<T>,
    request_id: u64,
    clock: &Clock,
    ctx: &mut TxContext,
) {
    assert!(vault.owner == ctx.sender(), ENotOwner);
    assert!(request_id < vector::length(&vault.withdrawal_requests), EInvalidRequestId);

    // Read request data
    let req = vector::borrow(&vault.withdrawal_requests, request_id);
    assert!(!req.executed, ERequestAlreadyExecuted);
    assert!(!req.cancelled, ERequestAlreadyCancelled);
    let now = sui::clock::timestamp_ms(clock);
    assert!(now >= req.execute_after, ETimelockNotExpired);
    let to = req.to;
    let amount = req.amount;

    assert!(balance::value(&vault.balance) >= amount, EInsufficientBalance);

    // Mark as executed
    let req_mut = vector::borrow_mut(&mut vault.withdrawal_requests, request_id);
    req_mut.executed = true;

    // Transfer funds to whitelisted destination
    let withdrawn = coin::take(&mut vault.balance, amount, ctx);
    transfer::public_transfer(withdrawn, to);

    // Reset peak to current balance so withdrawals don't trigger false drawdown
    vault.peak_balance = balance::value(&vault.balance);

    let vault_id = object::id(vault);
    event::emit(WithdrawalExecutedEvent { vault_id, request_id, to, amount });
    event::emit(Withdrawn { vault_id, amount });
}

/// Cancel a pending withdrawal request.
entry fun cancel_withdraw<T>(
    vault: &mut Vault<T>,
    request_id: u64,
    ctx: &mut TxContext,
) {
    assert!(vault.owner == ctx.sender(), ENotOwner);
    assert!(request_id < vector::length(&vault.withdrawal_requests), EInvalidRequestId);
    let vault_id = object::id(vault);

    let req = vector::borrow_mut(&mut vault.withdrawal_requests, request_id);
    assert!(!req.executed, ERequestAlreadyExecuted);
    assert!(!req.cancelled, ERequestAlreadyCancelled);
    req.cancelled = true;

    event::emit(WithdrawalCancelled { vault_id, request_id });
}

/// Emergency withdraw — pull everything out to owner and pause. Bypasses timelock.
entry fun emergency_withdraw<T>(
    vault: &mut Vault<T>,
    ctx: &mut TxContext,
) {
    assert!(vault.owner == ctx.sender(), ENotOwner);

    let amount = balance::value(&vault.balance);
    if (amount > 0) {
        let withdrawn = coin::take(&mut vault.balance, amount, ctx);
        transfer::public_transfer(withdrawn, vault.owner);
    };

    vault.peak_balance = 0;
    vault.paused = true;

    event::emit(Withdrawn {
        vault_id: object::id(vault),
        amount,
    });
    event::emit(VaultPausedEvent {
        vault_id: object::id(vault),
    });
}

// ===== Timelock Duration =====

/// Update the timelock duration. 0 = disabled, otherwise 12–24 hours.
/// Cannot be changed more than once per 7 days.
entry fun set_timelock_duration<T>(
    vault: &mut Vault<T>,
    new_duration_ms: u64,
    clock: &Clock,
    ctx: &mut TxContext,
) {
    assert!(vault.owner == ctx.sender(), ENotOwner);
    assert!(
        new_duration_ms == 0 ||
        (new_duration_ms >= MIN_TIMELOCK_MS && new_duration_ms <= MAX_TIMELOCK_MS),
        EInvalidTimelockDuration,
    );

    let now = sui::clock::timestamp_ms(clock);
    assert!(
        now >= vault.timelock_duration_last_changed + TIMELOCK_CHANGE_COOLDOWN_MS,
        ETimelockChangeCooldown,
    );

    vault.timelock_duration_ms = new_duration_ms;
    vault.timelock_duration_last_changed = now;

    event::emit(TimelockDurationChanged {
        vault_id: object::id(vault),
        new_duration_ms,
    });
}

// ===== Trade (trader only) =====

/// Take coins out of the vault for a trade. Only the trader can call this.
/// Returns the coins to be sent to a DEX. The caller must return proceeds
/// via `return_trade_proceeds`.
///
/// Enforces: max trade size, daily loss limit, drawdown halt.
public fun take_for_trade<T>(
    vault: &mut Vault<T>,
    amount: u64,
    clock: &Clock,
    ctx: &mut TxContext,
): Coin<T> {
    assert!(vault.trader == ctx.sender(), ENotTrader);
    assert!(!vault.paused, EVaultPaused);
    assert!(amount > 0, EZeroAmount);

    let vault_balance = balance::value(&vault.balance);
    assert!(vault_balance >= amount, EInsufficientBalance);

    // --- Risk check: max trade size (u128 intermediate to prevent overflow >$1.8M) ---
    let max_trade = (((vault_balance as u128) * (vault.risk.max_trade_bps as u128)) / 10_000u128 as u64);
    assert!(amount <= max_trade, EExceedsMaxTradeSize);

    // --- Risk check: drawdown halt ---
    if (vault.peak_balance > 0) {
        let drawdown_bps = ((((vault.peak_balance - vault_balance) as u128) * 10_000u128) / (vault.peak_balance as u128) as u64);
        assert!(drawdown_bps < vault.risk.drawdown_halt_bps, EDrawdownHalt);
    };

    // --- Risk check: daily loss limit ---
    let today = sui::clock::timestamp_ms(clock) / 86_400_000;
    if (vault.daily.day != today) {
        vault.daily.day = today;
        vault.daily.loss_today = 0;
    };
    let max_daily_loss = (((vault.peak_balance as u128) * (vault.risk.daily_loss_limit_bps as u128)) / 10_000u128 as u64);
    assert!(vault.daily.loss_today < max_daily_loss, EDailyLossLimitReached);

    coin::take(&mut vault.balance, amount, ctx)
}

/// Return trade proceeds back to the vault. Called after a DEX swap.
public fun return_trade_proceeds<T>(
    vault: &mut Vault<T>,
    proceeds: Coin<T>,
    amount_sent: u64,
    clock: &Clock,
    ctx: &TxContext,
) {
    assert!(vault.trader == ctx.sender(), ENotTrader);
    let received = coin::value(&proceeds);
    let proceeds_balance = coin::into_balance(proceeds);
    balance::join(&mut vault.balance, proceeds_balance);

    // Track losses for daily limit
    if (received < amount_sent) {
        let loss = amount_sent - received;
        let today = sui::clock::timestamp_ms(clock) / 86_400_000;
        if (vault.daily.day != today) {
            vault.daily.day = today;
            vault.daily.loss_today = 0;
        };
        vault.daily.loss_today = vault.daily.loss_today + loss;
    };

    // Update peak balance if profitable
    let current = balance::value(&vault.balance);
    if (current > vault.peak_balance) {
        vault.peak_balance = current;
    };

    event::emit(TradeExecuted {
        vault_id: object::id(vault),
        amount_out: received,
        timestamp_ms: sui::clock::timestamp_ms(clock),
    });
}

// ===== Admin (owner only) =====

/// Update the trader address. Owner only.
entry fun set_trader<T>(
    vault: &mut Vault<T>,
    new_trader: address,
    ctx: &mut TxContext,
) {
    assert!(vault.owner == ctx.sender(), ENotOwner);
    assert!(new_trader != @0x0, EInvalidAddress);

    let old_trader = vault.trader;
    vault.trader = new_trader;

    event::emit(TraderUpdated {
        vault_id: object::id(vault),
        old_trader,
        new_trader,
    });
}

/// Update risk parameters. Owner only.
entry fun set_risk_config<T>(
    vault: &mut Vault<T>,
    max_trade_bps: u64,
    daily_loss_limit_bps: u64,
    drawdown_halt_bps: u64,
    ctx: &mut TxContext,
) {
    assert!(vault.owner == ctx.sender(), ENotOwner);
    assert!(max_trade_bps > 0 && max_trade_bps <= MAX_TRADE_BPS_CAP, EInvalidBps);
    assert!(daily_loss_limit_bps > 0 && daily_loss_limit_bps <= MAX_BPS, EInvalidBps);
    assert!(drawdown_halt_bps > 0 && drawdown_halt_bps <= MAX_BPS, EInvalidBps);

    vault.risk = RiskConfig {
        max_trade_bps,
        daily_loss_limit_bps,
        drawdown_halt_bps,
    };

    event::emit(RiskConfigUpdated {
        vault_id: object::id(vault),
        max_trade_bps,
        daily_loss_limit_bps,
        drawdown_halt_bps,
    });
}

/// Pause the vault. Owner only. Prevents all trades.
entry fun pause<T>(vault: &mut Vault<T>, ctx: &TxContext) {
    assert!(vault.owner == ctx.sender(), ENotOwner);
    vault.paused = true;
    event::emit(VaultPausedEvent { vault_id: object::id(vault) });
}

/// Resume the vault. Owner only.
entry fun resume<T>(vault: &mut Vault<T>, ctx: &TxContext) {
    assert!(vault.owner == ctx.sender(), ENotOwner);
    vault.paused = false;
    event::emit(VaultResumedEvent { vault_id: object::id(vault) });
}

// ===== View functions =====

public fun balance_value<T>(vault: &Vault<T>): u64 {
    balance::value(&vault.balance)
}

public fun owner<T>(vault: &Vault<T>): address {
    vault.owner
}

public fun trader<T>(vault: &Vault<T>): address {
    vault.trader
}

public fun is_paused<T>(vault: &Vault<T>): bool {
    vault.paused
}

public fun peak_balance<T>(vault: &Vault<T>): u64 {
    vault.peak_balance
}

public fun daily_loss<T>(vault: &Vault<T>): u64 {
    vault.daily.loss_today
}

public fun risk_config<T>(vault: &Vault<T>): RiskConfig {
    vault.risk
}

public fun is_whitelisted<T>(vault: &Vault<T>, addr: address): bool {
    vector::contains(&vault.whitelist, &addr)
}

public fun whitelist_count<T>(vault: &Vault<T>): u64 {
    vector::length(&vault.whitelist)
}

public fun timelock_duration<T>(vault: &Vault<T>): u64 {
    vault.timelock_duration_ms
}

public fun withdrawal_request_count<T>(vault: &Vault<T>): u64 {
    vector::length(&vault.withdrawal_requests)
}

public fun version(): u64 {
    VAULT_VERSION
}

/// Returns (to, amount, execute_after, executed, cancelled) for a withdrawal request.
public fun get_withdrawal_request<T>(
    vault: &Vault<T>,
    request_id: u64,
): (address, u64, u64, bool, bool) {
    assert!(request_id < vector::length(&vault.withdrawal_requests), EInvalidRequestId);
    let req = vector::borrow(&vault.withdrawal_requests, request_id);
    (req.to, req.amount, req.execute_after, req.executed, req.cancelled)
}
