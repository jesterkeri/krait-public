/// Tests for Krait Vault
#[test_only]
module krait_vault::vault_tests;

use sui::coin;
use sui::sui::SUI;
use sui::clock;
use sui::test_scenario as ts;
use krait_vault::vault;

const OWNER: address = @0xA;
const TRADER: address = @0xB;
const NOBODY: address = @0xC;
const FRIEND: address = @0xD;

// Risk: 2% max trade, 5% daily loss, 15% drawdown
const MAX_TRADE_BPS: u64 = 200;
const DAILY_LOSS_BPS: u64 = 500;
const DRAWDOWN_BPS: u64 = 1500;

// Timelock constants
const TWELVE_HOURS_MS: u64 = 43_200_000;
const SEVEN_DAYS_MS: u64 = 604_800_000;

// ===== Original tests (updated for new create signature) =====

#[test]
fun test_create_and_deposit() {
    let mut scenario = ts::begin(OWNER);
    let clk = clock::create_for_testing(ts::ctx(&mut scenario));

    ts::next_tx(&mut scenario, OWNER);
    {
        vault::create_and_share<SUI>(
            TRADER,
            MAX_TRADE_BPS,
            DAILY_LOSS_BPS,
            DRAWDOWN_BPS,
            0, // no timelock
            &clk,
            ts::ctx(&mut scenario),
        );
    };

    // Deposit 1000 SUI
    ts::next_tx(&mut scenario, OWNER);
    {
        let mut vault = ts::take_shared<vault::Vault<SUI>>(&scenario);
        let payment = coin::mint_for_testing<SUI>(1_000_000_000, ts::ctx(&mut scenario));
        vault::deposit(&mut vault, payment, ts::ctx(&mut scenario));

        assert!(vault::balance_value(&vault) == 1_000_000_000);
        assert!(vault::owner(&vault) == OWNER);
        assert!(vault::trader(&vault) == TRADER);
        assert!(!vault::is_paused(&vault));
        // Owner auto-whitelisted
        assert!(vault::is_whitelisted(&vault, OWNER));
        assert!(vault::whitelist_count(&vault) == 1);
        assert!(vault::timelock_duration(&vault) == 0);

        ts::return_shared(vault);
    };

    clock::destroy_for_testing(clk);
    ts::end(scenario);
}

#[test]
fun test_request_and_execute_withdraw() {
    let mut scenario = ts::begin(OWNER);
    let clk = clock::create_for_testing(ts::ctx(&mut scenario));

    ts::next_tx(&mut scenario, OWNER);
    {
        vault::create_and_share<SUI>(TRADER, MAX_TRADE_BPS, DAILY_LOSS_BPS, DRAWDOWN_BPS, 0, &clk, ts::ctx(&mut scenario));
    };

    // Deposit
    ts::next_tx(&mut scenario, OWNER);
    {
        let mut vault = ts::take_shared<vault::Vault<SUI>>(&scenario);
        let payment = coin::mint_for_testing<SUI>(1_000_000_000, ts::ctx(&mut scenario));
        vault::deposit(&mut vault, payment, ts::ctx(&mut scenario));
        ts::return_shared(vault);
    };

    // Request withdraw (timelock=0, so execute_after = now)
    ts::next_tx(&mut scenario, OWNER);
    {
        let mut vault = ts::take_shared<vault::Vault<SUI>>(&scenario);
        vault::request_withdraw(&mut vault, 500_000_000, OWNER, &clk, ts::ctx(&mut scenario));
        assert!(vault::withdrawal_request_count(&vault) == 1);
        ts::return_shared(vault);
    };

    // Execute withdraw immediately (timelock=0)
    ts::next_tx(&mut scenario, OWNER);
    {
        let mut vault = ts::take_shared<vault::Vault<SUI>>(&scenario);
        vault::execute_withdraw(&mut vault, 0, &clk, ts::ctx(&mut scenario));
        assert!(vault::balance_value(&vault) == 500_000_000);

        let (to, amount, _execute_after, executed, cancelled) = vault::get_withdrawal_request(&vault, 0);
        assert!(to == OWNER);
        assert!(amount == 500_000_000);
        assert!(executed);
        assert!(!cancelled);

        ts::return_shared(vault);
    };

    clock::destroy_for_testing(clk);
    ts::end(scenario);
}

#[test]
#[expected_failure(abort_code = 0)] // ENotOwner
fun test_request_withdraw_not_owner() {
    let mut scenario = ts::begin(OWNER);
    let clk = clock::create_for_testing(ts::ctx(&mut scenario));

    ts::next_tx(&mut scenario, OWNER);
    {
        vault::create_and_share<SUI>(TRADER, MAX_TRADE_BPS, DAILY_LOSS_BPS, DRAWDOWN_BPS, 0, &clk, ts::ctx(&mut scenario));
    };

    ts::next_tx(&mut scenario, OWNER);
    {
        let mut vault = ts::take_shared<vault::Vault<SUI>>(&scenario);
        let payment = coin::mint_for_testing<SUI>(1_000_000_000, ts::ctx(&mut scenario));
        vault::deposit(&mut vault, payment, ts::ctx(&mut scenario));
        ts::return_shared(vault);
    };

    // Trader tries to request withdraw — should fail
    ts::next_tx(&mut scenario, TRADER);
    {
        let mut vault = ts::take_shared<vault::Vault<SUI>>(&scenario);
        vault::request_withdraw(&mut vault, 500_000_000, TRADER, &clk, ts::ctx(&mut scenario));
        ts::return_shared(vault);
    };

    clock::destroy_for_testing(clk);
    ts::end(scenario);
}

#[test]
fun test_trade_within_limits() {
    let mut scenario = ts::begin(OWNER);
    let clk = clock::create_for_testing(ts::ctx(&mut scenario));

    ts::next_tx(&mut scenario, OWNER);
    {
        vault::create_and_share<SUI>(TRADER, MAX_TRADE_BPS, DAILY_LOSS_BPS, DRAWDOWN_BPS, 0, &clk, ts::ctx(&mut scenario));
    };

    // Deposit 1000 SUI
    ts::next_tx(&mut scenario, OWNER);
    {
        let mut vault = ts::take_shared<vault::Vault<SUI>>(&scenario);
        let payment = coin::mint_for_testing<SUI>(1_000_000_000, ts::ctx(&mut scenario));
        vault::deposit(&mut vault, payment, ts::ctx(&mut scenario));
        ts::return_shared(vault);
    };

    // Trader takes 2% (max allowed) for a trade
    ts::next_tx(&mut scenario, TRADER);
    {
        let mut vault = ts::take_shared<vault::Vault<SUI>>(&scenario);
        let trade_coins = vault::take_for_trade(&mut vault, 20_000_000, &clk, ts::ctx(&mut scenario));

        // Simulate profitable trade — return more than taken
        let proceeds = coin::mint_for_testing<SUI>(22_000_000, ts::ctx(&mut scenario));
        vault::return_trade_proceeds(&mut vault, proceeds, 20_000_000, &clk, ts::ctx(&mut scenario));

        // Burn the trade coins (simulating they went to DEX)
        coin::burn_for_testing(trade_coins);

        assert!(vault::balance_value(&vault) == 1_002_000_000);
        ts::return_shared(vault);
    };

    clock::destroy_for_testing(clk);
    ts::end(scenario);
}

#[test]
#[expected_failure(abort_code = 2)] // EExceedsMaxTradeSize
fun test_trade_exceeds_max_size() {
    let mut scenario = ts::begin(OWNER);
    let clk = clock::create_for_testing(ts::ctx(&mut scenario));

    ts::next_tx(&mut scenario, OWNER);
    {
        vault::create_and_share<SUI>(TRADER, MAX_TRADE_BPS, DAILY_LOSS_BPS, DRAWDOWN_BPS, 0, &clk, ts::ctx(&mut scenario));
    };

    ts::next_tx(&mut scenario, OWNER);
    {
        let mut vault = ts::take_shared<vault::Vault<SUI>>(&scenario);
        let payment = coin::mint_for_testing<SUI>(1_000_000_000, ts::ctx(&mut scenario));
        vault::deposit(&mut vault, payment, ts::ctx(&mut scenario));
        ts::return_shared(vault);
    };

    // Try to trade 3% — exceeds 2% max
    ts::next_tx(&mut scenario, TRADER);
    {
        let mut vault = ts::take_shared<vault::Vault<SUI>>(&scenario);
        let trade_coins = vault::take_for_trade(&mut vault, 30_000_000, &clk, ts::ctx(&mut scenario));
        coin::burn_for_testing(trade_coins);
        ts::return_shared(vault);
    };

    clock::destroy_for_testing(clk);
    ts::end(scenario);
}

#[test]
#[expected_failure(abort_code = 1)] // ENotTrader
fun test_trade_not_trader() {
    let mut scenario = ts::begin(OWNER);
    let clk = clock::create_for_testing(ts::ctx(&mut scenario));

    ts::next_tx(&mut scenario, OWNER);
    {
        vault::create_and_share<SUI>(TRADER, MAX_TRADE_BPS, DAILY_LOSS_BPS, DRAWDOWN_BPS, 0, &clk, ts::ctx(&mut scenario));
    };

    ts::next_tx(&mut scenario, OWNER);
    {
        let mut vault = ts::take_shared<vault::Vault<SUI>>(&scenario);
        let payment = coin::mint_for_testing<SUI>(1_000_000_000, ts::ctx(&mut scenario));
        vault::deposit(&mut vault, payment, ts::ctx(&mut scenario));
        ts::return_shared(vault);
    };

    // Nobody tries to trade — should fail
    ts::next_tx(&mut scenario, NOBODY);
    {
        let mut vault = ts::take_shared<vault::Vault<SUI>>(&scenario);
        let trade_coins = vault::take_for_trade(&mut vault, 10_000_000, &clk, ts::ctx(&mut scenario));
        coin::burn_for_testing(trade_coins);
        ts::return_shared(vault);
    };

    clock::destroy_for_testing(clk);
    ts::end(scenario);
}

#[test]
fun test_emergency_withdraw() {
    let mut scenario = ts::begin(OWNER);
    let clk = clock::create_for_testing(ts::ctx(&mut scenario));

    ts::next_tx(&mut scenario, OWNER);
    {
        vault::create_and_share<SUI>(TRADER, MAX_TRADE_BPS, DAILY_LOSS_BPS, DRAWDOWN_BPS, 0, &clk, ts::ctx(&mut scenario));
    };

    ts::next_tx(&mut scenario, OWNER);
    {
        let mut vault = ts::take_shared<vault::Vault<SUI>>(&scenario);
        let payment = coin::mint_for_testing<SUI>(1_000_000_000, ts::ctx(&mut scenario));
        vault::deposit(&mut vault, payment, ts::ctx(&mut scenario));
        ts::return_shared(vault);
    };

    // Emergency withdraw
    ts::next_tx(&mut scenario, OWNER);
    {
        let mut vault = ts::take_shared<vault::Vault<SUI>>(&scenario);
        vault::emergency_withdraw(&mut vault, ts::ctx(&mut scenario));

        assert!(vault::balance_value(&vault) == 0);
        assert!(vault::is_paused(&vault));
        assert!(vault::peak_balance(&vault) == 0);
        ts::return_shared(vault);
    };

    clock::destroy_for_testing(clk);
    ts::end(scenario);
}

#[test]
fun test_pause_resume() {
    let mut scenario = ts::begin(OWNER);
    let clk = clock::create_for_testing(ts::ctx(&mut scenario));

    ts::next_tx(&mut scenario, OWNER);
    {
        vault::create_and_share<SUI>(TRADER, MAX_TRADE_BPS, DAILY_LOSS_BPS, DRAWDOWN_BPS, 0, &clk, ts::ctx(&mut scenario));
    };

    // Pause
    ts::next_tx(&mut scenario, OWNER);
    {
        let mut vault = ts::take_shared<vault::Vault<SUI>>(&scenario);
        vault::pause(&mut vault, ts::ctx(&mut scenario));
        assert!(vault::is_paused(&vault));
        ts::return_shared(vault);
    };

    // Resume
    ts::next_tx(&mut scenario, OWNER);
    {
        let mut vault = ts::take_shared<vault::Vault<SUI>>(&scenario);
        vault::resume(&mut vault, ts::ctx(&mut scenario));
        assert!(!vault::is_paused(&vault));
        ts::return_shared(vault);
    };

    clock::destroy_for_testing(clk);
    ts::end(scenario);
}

#[test]
fun test_set_trader() {
    let mut scenario = ts::begin(OWNER);
    let clk = clock::create_for_testing(ts::ctx(&mut scenario));
    let new_trader: address = @0xE;

    ts::next_tx(&mut scenario, OWNER);
    {
        vault::create_and_share<SUI>(TRADER, MAX_TRADE_BPS, DAILY_LOSS_BPS, DRAWDOWN_BPS, 0, &clk, ts::ctx(&mut scenario));
    };

    ts::next_tx(&mut scenario, OWNER);
    {
        let mut vault = ts::take_shared<vault::Vault<SUI>>(&scenario);
        vault::set_trader(&mut vault, new_trader, ts::ctx(&mut scenario));
        assert!(vault::trader(&vault) == new_trader);
        ts::return_shared(vault);
    };

    clock::destroy_for_testing(clk);
    ts::end(scenario);
}

#[test]
fun test_set_risk_config() {
    let mut scenario = ts::begin(OWNER);
    let clk = clock::create_for_testing(ts::ctx(&mut scenario));

    ts::next_tx(&mut scenario, OWNER);
    {
        vault::create_and_share<SUI>(TRADER, MAX_TRADE_BPS, DAILY_LOSS_BPS, DRAWDOWN_BPS, 0, &clk, ts::ctx(&mut scenario));
    };

    ts::next_tx(&mut scenario, OWNER);
    {
        let mut vault = ts::take_shared<vault::Vault<SUI>>(&scenario);
        vault::set_risk_config(&mut vault, 500, 1000, 2000, ts::ctx(&mut scenario));
        ts::return_shared(vault);
    };

    clock::destroy_for_testing(clk);
    ts::end(scenario);
}

// ===== New whitelist tests =====

#[test]
fun test_whitelist_add_remove() {
    let mut scenario = ts::begin(OWNER);
    let clk = clock::create_for_testing(ts::ctx(&mut scenario));

    ts::next_tx(&mut scenario, OWNER);
    {
        vault::create_and_share<SUI>(TRADER, MAX_TRADE_BPS, DAILY_LOSS_BPS, DRAWDOWN_BPS, 0, &clk, ts::ctx(&mut scenario));
    };

    // Add FRIEND to whitelist
    ts::next_tx(&mut scenario, OWNER);
    {
        let mut vault = ts::take_shared<vault::Vault<SUI>>(&scenario);
        assert!(vault::whitelist_count(&vault) == 1); // just owner
        assert!(!vault::is_whitelisted(&vault, FRIEND));

        vault::add_to_whitelist(&mut vault, FRIEND, ts::ctx(&mut scenario));
        assert!(vault::whitelist_count(&vault) == 2);
        assert!(vault::is_whitelisted(&vault, FRIEND));

        // Remove FRIEND
        vault::remove_from_whitelist(&mut vault, FRIEND, ts::ctx(&mut scenario));
        assert!(vault::whitelist_count(&vault) == 1);
        assert!(!vault::is_whitelisted(&vault, FRIEND));

        ts::return_shared(vault);
    };

    clock::destroy_for_testing(clk);
    ts::end(scenario);
}

#[test]
#[expected_failure(abort_code = 9)] // ENotWhitelisted
fun test_withdraw_to_non_whitelisted() {
    let mut scenario = ts::begin(OWNER);
    let clk = clock::create_for_testing(ts::ctx(&mut scenario));

    ts::next_tx(&mut scenario, OWNER);
    {
        vault::create_and_share<SUI>(TRADER, MAX_TRADE_BPS, DAILY_LOSS_BPS, DRAWDOWN_BPS, 0, &clk, ts::ctx(&mut scenario));
    };

    ts::next_tx(&mut scenario, OWNER);
    {
        let mut vault = ts::take_shared<vault::Vault<SUI>>(&scenario);
        let payment = coin::mint_for_testing<SUI>(1_000_000_000, ts::ctx(&mut scenario));
        vault::deposit(&mut vault, payment, ts::ctx(&mut scenario));
        ts::return_shared(vault);
    };

    // Try to withdraw to non-whitelisted FRIEND — should fail
    ts::next_tx(&mut scenario, OWNER);
    {
        let mut vault = ts::take_shared<vault::Vault<SUI>>(&scenario);
        vault::request_withdraw(&mut vault, 500_000_000, FRIEND, &clk, ts::ctx(&mut scenario));
        ts::return_shared(vault);
    };

    clock::destroy_for_testing(clk);
    ts::end(scenario);
}

#[test]
#[expected_failure(abort_code = 11)] // ECannotRemoveOwner
fun test_cannot_remove_owner_from_whitelist() {
    let mut scenario = ts::begin(OWNER);
    let clk = clock::create_for_testing(ts::ctx(&mut scenario));

    ts::next_tx(&mut scenario, OWNER);
    {
        vault::create_and_share<SUI>(TRADER, MAX_TRADE_BPS, DAILY_LOSS_BPS, DRAWDOWN_BPS, 0, &clk, ts::ctx(&mut scenario));
    };

    // Try to remove owner from whitelist — should fail
    ts::next_tx(&mut scenario, OWNER);
    {
        let mut vault = ts::take_shared<vault::Vault<SUI>>(&scenario);
        vault::remove_from_whitelist(&mut vault, OWNER, ts::ctx(&mut scenario));
        ts::return_shared(vault);
    };

    clock::destroy_for_testing(clk);
    ts::end(scenario);
}

// ===== Version test =====

#[test]
fun test_version() {
    assert!(vault::version() == 1);
}

// ===== Whitelist cap test =====

#[test]
#[expected_failure(abort_code = 18)] // EWhitelistFull
fun test_whitelist_cap() {
    let mut scenario = ts::begin(OWNER);
    let clk = clock::create_for_testing(ts::ctx(&mut scenario));

    ts::next_tx(&mut scenario, OWNER);
    {
        vault::create_and_share<SUI>(TRADER, MAX_TRADE_BPS, DAILY_LOSS_BPS, DRAWDOWN_BPS, 0, &clk, ts::ctx(&mut scenario));
    };

    // Owner is already whitelisted (1/10). Add 9 more to fill to cap.
    ts::next_tx(&mut scenario, OWNER);
    {
        let mut vault = ts::take_shared<vault::Vault<SUI>>(&scenario);
        vault::add_to_whitelist(&mut vault, @0x10, ts::ctx(&mut scenario));
        vault::add_to_whitelist(&mut vault, @0x11, ts::ctx(&mut scenario));
        vault::add_to_whitelist(&mut vault, @0x12, ts::ctx(&mut scenario));
        vault::add_to_whitelist(&mut vault, @0x13, ts::ctx(&mut scenario));
        vault::add_to_whitelist(&mut vault, @0x14, ts::ctx(&mut scenario));
        vault::add_to_whitelist(&mut vault, @0x15, ts::ctx(&mut scenario));
        vault::add_to_whitelist(&mut vault, @0x16, ts::ctx(&mut scenario));
        vault::add_to_whitelist(&mut vault, @0x17, ts::ctx(&mut scenario));
        vault::add_to_whitelist(&mut vault, @0x18, ts::ctx(&mut scenario));
        assert!(vault::whitelist_count(&vault) == 10);

        // 11th should fail
        vault::add_to_whitelist(&mut vault, @0x19, ts::ctx(&mut scenario));
        ts::return_shared(vault);
    };

    clock::destroy_for_testing(clk);
    ts::end(scenario);
}

// ===== Withdrawal requests cap test =====

#[test]
#[expected_failure(abort_code = 19)] // ETooManyRequests
fun test_withdrawal_requests_cap() {
    let mut scenario = ts::begin(OWNER);
    let clk = clock::create_for_testing(ts::ctx(&mut scenario));

    ts::next_tx(&mut scenario, OWNER);
    {
        vault::create_and_share<SUI>(TRADER, MAX_TRADE_BPS, DAILY_LOSS_BPS, DRAWDOWN_BPS, 0, &clk, ts::ctx(&mut scenario));
    };

    // Deposit enough to cover all requests
    ts::next_tx(&mut scenario, OWNER);
    {
        let mut vault = ts::take_shared<vault::Vault<SUI>>(&scenario);
        let payment = coin::mint_for_testing<SUI>(100_000_000_000, ts::ctx(&mut scenario));
        vault::deposit(&mut vault, payment, ts::ctx(&mut scenario));
        ts::return_shared(vault);
    };

    // Create 20 requests (the max)
    ts::next_tx(&mut scenario, OWNER);
    {
        let mut vault = ts::take_shared<vault::Vault<SUI>>(&scenario);
        let mut i = 0;
        while (i < 20) {
            vault::request_withdraw(&mut vault, 1_000_000, OWNER, &clk, ts::ctx(&mut scenario));
            i = i + 1;
        };
        assert!(vault::withdrawal_request_count(&vault) == 20);

        // 21st should fail
        vault::request_withdraw(&mut vault, 1_000_000, OWNER, &clk, ts::ctx(&mut scenario));
        ts::return_shared(vault);
    };

    clock::destroy_for_testing(clk);
    ts::end(scenario);
}

// ===== New timelock tests =====

#[test]
fun test_timelock_withdraw() {
    let mut scenario = ts::begin(OWNER);
    let mut clk = clock::create_for_testing(ts::ctx(&mut scenario));

    // Create vault with 12-hour timelock
    ts::next_tx(&mut scenario, OWNER);
    {
        vault::create_and_share<SUI>(TRADER, MAX_TRADE_BPS, DAILY_LOSS_BPS, DRAWDOWN_BPS, TWELVE_HOURS_MS, &clk, ts::ctx(&mut scenario));
    };

    // Deposit
    ts::next_tx(&mut scenario, OWNER);
    {
        let mut vault = ts::take_shared<vault::Vault<SUI>>(&scenario);
        let payment = coin::mint_for_testing<SUI>(1_000_000_000, ts::ctx(&mut scenario));
        vault::deposit(&mut vault, payment, ts::ctx(&mut scenario));
        ts::return_shared(vault);
    };

    // Request withdrawal
    ts::next_tx(&mut scenario, OWNER);
    {
        let mut vault = ts::take_shared<vault::Vault<SUI>>(&scenario);
        vault::request_withdraw(&mut vault, 500_000_000, OWNER, &clk, ts::ctx(&mut scenario));

        let (_to, _amount, execute_after, executed, cancelled) = vault::get_withdrawal_request(&vault, 0);
        assert!(execute_after == TWELVE_HOURS_MS); // clock is at 0, so execute_after = 0 + 12h
        assert!(!executed);
        assert!(!cancelled);

        ts::return_shared(vault);
    };

    // Fast-forward clock past 12 hours
    clock::increment_for_testing(&mut clk, TWELVE_HOURS_MS + 1);

    // Execute withdrawal
    ts::next_tx(&mut scenario, OWNER);
    {
        let mut vault = ts::take_shared<vault::Vault<SUI>>(&scenario);
        vault::execute_withdraw(&mut vault, 0, &clk, ts::ctx(&mut scenario));
        assert!(vault::balance_value(&vault) == 500_000_000);

        let (_to, _amount, _execute_after, executed, _cancelled) = vault::get_withdrawal_request(&vault, 0);
        assert!(executed);

        ts::return_shared(vault);
    };

    clock::destroy_for_testing(clk);
    ts::end(scenario);
}

#[test]
#[expected_failure(abort_code = 12)] // ETimelockNotExpired
fun test_timelock_not_expired() {
    let mut scenario = ts::begin(OWNER);
    let clk = clock::create_for_testing(ts::ctx(&mut scenario));

    // Create vault with 12-hour timelock
    ts::next_tx(&mut scenario, OWNER);
    {
        vault::create_and_share<SUI>(TRADER, MAX_TRADE_BPS, DAILY_LOSS_BPS, DRAWDOWN_BPS, TWELVE_HOURS_MS, &clk, ts::ctx(&mut scenario));
    };

    // Deposit
    ts::next_tx(&mut scenario, OWNER);
    {
        let mut vault = ts::take_shared<vault::Vault<SUI>>(&scenario);
        let payment = coin::mint_for_testing<SUI>(1_000_000_000, ts::ctx(&mut scenario));
        vault::deposit(&mut vault, payment, ts::ctx(&mut scenario));
        ts::return_shared(vault);
    };

    // Request withdrawal
    ts::next_tx(&mut scenario, OWNER);
    {
        let mut vault = ts::take_shared<vault::Vault<SUI>>(&scenario);
        vault::request_withdraw(&mut vault, 500_000_000, OWNER, &clk, ts::ctx(&mut scenario));
        ts::return_shared(vault);
    };

    // Try to execute immediately (clock not advanced) — should fail
    ts::next_tx(&mut scenario, OWNER);
    {
        let mut vault = ts::take_shared<vault::Vault<SUI>>(&scenario);
        vault::execute_withdraw(&mut vault, 0, &clk, ts::ctx(&mut scenario));
        ts::return_shared(vault);
    };

    clock::destroy_for_testing(clk);
    ts::end(scenario);
}

#[test]
fun test_cancel_withdraw() {
    let mut scenario = ts::begin(OWNER);
    let clk = clock::create_for_testing(ts::ctx(&mut scenario));

    ts::next_tx(&mut scenario, OWNER);
    {
        vault::create_and_share<SUI>(TRADER, MAX_TRADE_BPS, DAILY_LOSS_BPS, DRAWDOWN_BPS, TWELVE_HOURS_MS, &clk, ts::ctx(&mut scenario));
    };

    // Deposit
    ts::next_tx(&mut scenario, OWNER);
    {
        let mut vault = ts::take_shared<vault::Vault<SUI>>(&scenario);
        let payment = coin::mint_for_testing<SUI>(1_000_000_000, ts::ctx(&mut scenario));
        vault::deposit(&mut vault, payment, ts::ctx(&mut scenario));
        ts::return_shared(vault);
    };

    // Request and cancel
    ts::next_tx(&mut scenario, OWNER);
    {
        let mut vault = ts::take_shared<vault::Vault<SUI>>(&scenario);
        vault::request_withdraw(&mut vault, 500_000_000, OWNER, &clk, ts::ctx(&mut scenario));
        ts::return_shared(vault);
    };

    ts::next_tx(&mut scenario, OWNER);
    {
        let mut vault = ts::take_shared<vault::Vault<SUI>>(&scenario);
        vault::cancel_withdraw(&mut vault, 0, ts::ctx(&mut scenario));

        let (_to, _amount, _execute_after, executed, cancelled) = vault::get_withdrawal_request(&vault, 0);
        assert!(!executed);
        assert!(cancelled);

        // Balance unchanged
        assert!(vault::balance_value(&vault) == 1_000_000_000);

        ts::return_shared(vault);
    };

    clock::destroy_for_testing(clk);
    ts::end(scenario);
}

#[test]
#[expected_failure(abort_code = 14)] // ERequestAlreadyCancelled
fun test_execute_cancelled_request() {
    let mut scenario = ts::begin(OWNER);
    let mut clk = clock::create_for_testing(ts::ctx(&mut scenario));

    ts::next_tx(&mut scenario, OWNER);
    {
        vault::create_and_share<SUI>(TRADER, MAX_TRADE_BPS, DAILY_LOSS_BPS, DRAWDOWN_BPS, TWELVE_HOURS_MS, &clk, ts::ctx(&mut scenario));
    };

    // Deposit
    ts::next_tx(&mut scenario, OWNER);
    {
        let mut vault = ts::take_shared<vault::Vault<SUI>>(&scenario);
        let payment = coin::mint_for_testing<SUI>(1_000_000_000, ts::ctx(&mut scenario));
        vault::deposit(&mut vault, payment, ts::ctx(&mut scenario));
        ts::return_shared(vault);
    };

    // Request, then cancel
    ts::next_tx(&mut scenario, OWNER);
    {
        let mut vault = ts::take_shared<vault::Vault<SUI>>(&scenario);
        vault::request_withdraw(&mut vault, 500_000_000, OWNER, &clk, ts::ctx(&mut scenario));
        ts::return_shared(vault);
    };

    ts::next_tx(&mut scenario, OWNER);
    {
        let mut vault = ts::take_shared<vault::Vault<SUI>>(&scenario);
        vault::cancel_withdraw(&mut vault, 0, ts::ctx(&mut scenario));
        ts::return_shared(vault);
    };

    // Fast-forward and try to execute cancelled request — should fail
    clock::increment_for_testing(&mut clk, TWELVE_HOURS_MS + 1);

    ts::next_tx(&mut scenario, OWNER);
    {
        let mut vault = ts::take_shared<vault::Vault<SUI>>(&scenario);
        vault::execute_withdraw(&mut vault, 0, &clk, ts::ctx(&mut scenario));
        ts::return_shared(vault);
    };

    clock::destroy_for_testing(clk);
    ts::end(scenario);
}

#[test]
fun test_set_timelock_duration() {
    let mut scenario = ts::begin(OWNER);
    let mut clk = clock::create_for_testing(ts::ctx(&mut scenario));

    ts::next_tx(&mut scenario, OWNER);
    {
        vault::create_and_share<SUI>(TRADER, MAX_TRADE_BPS, DAILY_LOSS_BPS, DRAWDOWN_BPS, 0, &clk, ts::ctx(&mut scenario));
    };

    // Fast-forward 7 days + 1ms (cooldown from vault creation)
    clock::increment_for_testing(&mut clk, SEVEN_DAYS_MS + 1);

    // Change timelock to 12 hours
    ts::next_tx(&mut scenario, OWNER);
    {
        let mut vault = ts::take_shared<vault::Vault<SUI>>(&scenario);
        vault::set_timelock_duration(&mut vault, TWELVE_HOURS_MS, &clk, ts::ctx(&mut scenario));
        assert!(vault::timelock_duration(&vault) == TWELVE_HOURS_MS);
        ts::return_shared(vault);
    };

    clock::destroy_for_testing(clk);
    ts::end(scenario);
}

#[test]
#[expected_failure(abort_code = 17)] // ETimelockChangeCooldown
fun test_timelock_change_cooldown() {
    let mut scenario = ts::begin(OWNER);
    let clk = clock::create_for_testing(ts::ctx(&mut scenario));

    ts::next_tx(&mut scenario, OWNER);
    {
        vault::create_and_share<SUI>(TRADER, MAX_TRADE_BPS, DAILY_LOSS_BPS, DRAWDOWN_BPS, 0, &clk, ts::ctx(&mut scenario));
    };

    // Try to change timelock immediately (within 7-day cooldown) — should fail
    ts::next_tx(&mut scenario, OWNER);
    {
        let mut vault = ts::take_shared<vault::Vault<SUI>>(&scenario);
        vault::set_timelock_duration(&mut vault, TWELVE_HOURS_MS, &clk, ts::ctx(&mut scenario));
        ts::return_shared(vault);
    };

    clock::destroy_for_testing(clk);
    ts::end(scenario);
}

#[test]
#[expected_failure(abort_code = 20)] // EInvalidAddress
fun test_set_trader_zero_address_fails() {
    let mut scenario = ts::begin(OWNER);
    let clk = clock::create_for_testing(ts::ctx(&mut scenario));

    ts::next_tx(&mut scenario, OWNER);
    {
        vault::create_and_share<SUI>(TRADER, MAX_TRADE_BPS, DAILY_LOSS_BPS, DRAWDOWN_BPS, 0, &clk, ts::ctx(&mut scenario));
    };

    ts::next_tx(&mut scenario, OWNER);
    {
        let mut vault = ts::take_shared<vault::Vault<SUI>>(&scenario);
        vault::set_trader(&mut vault, @0x0, ts::ctx(&mut scenario));
        ts::return_shared(vault);
    };

    clock::destroy_for_testing(clk);
    ts::end(scenario);
}

#[test]
#[expected_failure(abort_code = 20)] // EInvalidAddress
fun test_create_zero_trader_fails() {
    let mut scenario = ts::begin(OWNER);
    let clk = clock::create_for_testing(ts::ctx(&mut scenario));

    ts::next_tx(&mut scenario, OWNER);
    {
        vault::create_and_share<SUI>(@0x0, MAX_TRADE_BPS, DAILY_LOSS_BPS, DRAWDOWN_BPS, 0, &clk, ts::ctx(&mut scenario));
    };

    clock::destroy_for_testing(clk);
    ts::end(scenario);
}

#[test]
fun test_emergency_withdraw_with_timelock() {
    let mut scenario = ts::begin(OWNER);
    let clk = clock::create_for_testing(ts::ctx(&mut scenario));

    // Create vault with 12-hour timelock
    ts::next_tx(&mut scenario, OWNER);
    {
        vault::create_and_share<SUI>(TRADER, MAX_TRADE_BPS, DAILY_LOSS_BPS, DRAWDOWN_BPS, TWELVE_HOURS_MS, &clk, ts::ctx(&mut scenario));
    };

    // Deposit
    ts::next_tx(&mut scenario, OWNER);
    {
        let mut vault = ts::take_shared<vault::Vault<SUI>>(&scenario);
        let payment = coin::mint_for_testing<SUI>(1_000_000_000, ts::ctx(&mut scenario));
        vault::deposit(&mut vault, payment, ts::ctx(&mut scenario));
        ts::return_shared(vault);
    };

    // Emergency withdraw bypasses timelock entirely
    ts::next_tx(&mut scenario, OWNER);
    {
        let mut vault = ts::take_shared<vault::Vault<SUI>>(&scenario);
        vault::emergency_withdraw(&mut vault, ts::ctx(&mut scenario));
        assert!(vault::balance_value(&vault) == 0);
        assert!(vault::is_paused(&vault));
        ts::return_shared(vault);
    };

    clock::destroy_for_testing(clk);
    ts::end(scenario);
}
