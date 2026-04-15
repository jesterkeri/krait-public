use anchor_lang::prelude::*;
use anchor_spl::token::{self, Mint, Token, TokenAccount, Transfer};

declare_id!("Ci6Ju1sQq4WBqL3unDF8fmsXmxtSY9nw7NstAxDwLPAQ");

// ===== Error codes =====
#[error_code]
pub enum VaultError {
    #[msg("Not the vault owner")]
    NotOwner,
    #[msg("Not the authorized trader")]
    NotTrader,
    #[msg("Trade exceeds max trade size")]
    ExceedsMaxTradeSize,
    #[msg("Daily loss limit reached")]
    DailyLossLimitReached,
    #[msg("Drawdown halt triggered")]
    DrawdownHalt,
    #[msg("Vault is paused")]
    VaultPaused,
    #[msg("Insufficient balance")]
    InsufficientBalance,
    #[msg("Amount must be greater than zero")]
    ZeroAmount,
    #[msg("Invalid basis points value")]
    InvalidBps,
    #[msg("Address not whitelisted")]
    NotWhitelisted,
    #[msg("Address already whitelisted")]
    AlreadyWhitelisted,
    #[msg("Cannot remove owner from whitelist")]
    CannotRemoveOwner,
    #[msg("Timelock has not expired")]
    TimelockNotExpired,
    #[msg("Request already executed")]
    RequestAlreadyExecuted,
    #[msg("Request already cancelled")]
    RequestAlreadyCancelled,
    #[msg("Invalid request ID")]
    InvalidRequestId,
    #[msg("Invalid timelock duration")]
    InvalidTimelockDuration,
    #[msg("Timelock change cooldown not elapsed")]
    TimelockChangeCooldown,
    #[msg("Whitelist is full")]
    WhitelistFull,
    #[msg("Too many pending withdrawal requests")]
    TooManyRequests,
    #[msg("Invalid address")]
    InvalidAddress,
    #[msg("Arithmetic overflow in BPS calculation")]
    CalculationOverflow,
}

const MAX_BPS: u64 = 10_000;
const MAX_TRADE_BPS_CAP: u64 = 5_000; // 50% absolute max

// ===== Constants =====
const VAULT_SEED: &[u8] = b"krait_vault";
const SECONDS_PER_DAY: i64 = 86_400;
const MIN_TIMELOCK: i64 = 12 * 3600; // 12 hours
const MAX_TIMELOCK_SECS: i64 = 24 * 3600; // 24 hours
const TIMELOCK_CHANGE_COOLDOWN: i64 = 7 * SECONDS_PER_DAY; // 7 days
const MAX_WHITELIST_SIZE: usize = 10;
const MAX_WITHDRAWAL_REQUESTS: usize = 20;
const VAULT_VERSION: u64 = 1;

// ===== Withdrawal Request =====
#[derive(AnchorSerialize, AnchorDeserialize, Clone, InitSpace)]
pub struct WithdrawalRequest {
    pub to: Pubkey,
    pub amount: u64,
    pub execute_after: i64,
    pub executed: bool,
    pub cancelled: bool,
}

// ===== State =====

#[account]
#[derive(InitSpace)]
pub struct Vault {
    pub owner: Pubkey,
    pub trader: Pubkey,
    pub token_mint: Pubkey,
    pub bump: u8,

    // Risk config (in basis points, 100 = 1%)
    pub max_trade_bps: u64,
    pub daily_loss_limit_bps: u64,
    pub drawdown_halt_bps: u64,

    // Tracking
    pub peak_balance: u64,
    pub last_loss_day: i64,
    pub daily_loss: u64,
    pub paused: bool,

    // Whitelist
    #[max_len(10)]
    pub whitelist: Vec<Pubkey>,

    // Timelock
    pub timelock_duration: i64,
    pub timelock_duration_last_changed: i64,
    #[max_len(20)]
    pub withdrawal_requests: Vec<WithdrawalRequest>,
}

#[program]
pub mod krait_vault {
    use super::*;

    // ===== Create =====

    pub fn create_vault(
        ctx: Context<CreateVault>,
        trader: Pubkey,
        max_trade_bps: u64,
        daily_loss_limit_bps: u64,
        drawdown_halt_bps: u64,
        timelock_duration: i64,
    ) -> Result<()> {
        require!(
            max_trade_bps > 0 && max_trade_bps <= MAX_TRADE_BPS_CAP,
            VaultError::InvalidBps
        );
        require!(
            daily_loss_limit_bps > 0 && daily_loss_limit_bps <= MAX_BPS,
            VaultError::InvalidBps
        );
        require!(
            drawdown_halt_bps > 0 && drawdown_halt_bps <= MAX_BPS,
            VaultError::InvalidBps
        );
        if timelock_duration != 0 {
            require!(
                timelock_duration >= MIN_TIMELOCK && timelock_duration <= MAX_TIMELOCK_SECS,
                VaultError::InvalidTimelockDuration
            );
        }
        require!(trader != Pubkey::default(), VaultError::InvalidAddress);

        let clock = Clock::get()?;
        let vault = &mut ctx.accounts.vault;
        vault.owner = ctx.accounts.owner.key();
        vault.trader = trader;
        vault.token_mint = ctx.accounts.token_mint.key();
        vault.bump = ctx.bumps.vault;
        vault.max_trade_bps = max_trade_bps;
        vault.daily_loss_limit_bps = daily_loss_limit_bps;
        vault.drawdown_halt_bps = drawdown_halt_bps;
        vault.peak_balance = 0;
        vault.last_loss_day = 0;
        vault.daily_loss = 0;
        vault.paused = false;

        // Auto-whitelist owner
        vault.whitelist = vec![ctx.accounts.owner.key()];

        // Timelock
        vault.timelock_duration = timelock_duration;
        vault.timelock_duration_last_changed = clock.unix_timestamp;
        vault.withdrawal_requests = Vec::new();

        msg!("Vault created for owner {}", vault.owner);
        Ok(())
    }

    // ===== Deposit (owner only) =====

    pub fn deposit(ctx: Context<Deposit>, amount: u64) -> Result<()> {
        require!(amount > 0, VaultError::ZeroAmount);
        require!(!ctx.accounts.vault.paused, VaultError::VaultPaused);

        let cpi_accounts = Transfer {
            from: ctx.accounts.owner_token_account.to_account_info(),
            to: ctx.accounts.vault_token_account.to_account_info(),
            authority: ctx.accounts.owner.to_account_info(),
        };
        let cpi_program = ctx.accounts.token_program.to_account_info();
        token::transfer(CpiContext::new(cpi_program, cpi_accounts), amount)?;

        let new_balance = ctx.accounts.vault_token_account.amount + amount;
        let vault = &mut ctx.accounts.vault;
        if new_balance > vault.peak_balance {
            vault.peak_balance = new_balance;
        }

        msg!("Deposited {} tokens", amount);
        Ok(())
    }

    // ===== Whitelist =====

    pub fn add_to_whitelist(ctx: Context<AdminUpdate>, addr: Pubkey) -> Result<()> {
        let vault = &mut ctx.accounts.vault;
        require!(
            !vault.whitelist.contains(&addr),
            VaultError::AlreadyWhitelisted
        );
        require!(
            vault.whitelist.len() < MAX_WHITELIST_SIZE,
            VaultError::WhitelistFull
        );
        vault.whitelist.push(addr);
        msg!("Address {} added to whitelist", addr);
        Ok(())
    }

    pub fn remove_from_whitelist(ctx: Context<AdminUpdate>, addr: Pubkey) -> Result<()> {
        let vault = &mut ctx.accounts.vault;
        require!(addr != vault.owner, VaultError::CannotRemoveOwner);
        let pos = vault.whitelist.iter().position(|a| *a == addr);
        match pos {
            Some(i) => {
                vault.whitelist.swap_remove(i);
                msg!("Address {} removed from whitelist", addr);
                Ok(())
            }
            None => err!(VaultError::NotWhitelisted),
        }
    }

    // ===== Withdraw (timelock) =====

    pub fn request_withdraw(
        ctx: Context<RequestWithdraw>,
        amount: u64,
        to: Pubkey,
    ) -> Result<()> {
        require!(amount > 0, VaultError::ZeroAmount);
        require!(
            ctx.accounts.vault_token_account.amount >= amount,
            VaultError::InsufficientBalance
        );

        let vault = &mut ctx.accounts.vault;
        require!(vault.whitelist.contains(&to), VaultError::NotWhitelisted);
        require!(
            vault.withdrawal_requests.len() < MAX_WITHDRAWAL_REQUESTS,
            VaultError::TooManyRequests
        );

        let clock = Clock::get()?;
        let execute_after = clock.unix_timestamp + vault.timelock_duration;

        vault.withdrawal_requests.push(WithdrawalRequest {
            to,
            amount,
            execute_after,
            executed: false,
            cancelled: false,
        });

        let request_id = vault.withdrawal_requests.len() as u64 - 1;
        msg!(
            "Withdrawal request {} created: {} tokens to {}",
            request_id,
            amount,
            to
        );
        Ok(())
    }

    pub fn execute_withdraw(ctx: Context<ExecuteWithdraw>, request_id: u64) -> Result<()> {
        let vault = &mut ctx.accounts.vault;
        let idx = request_id as usize;
        require!(
            idx < vault.withdrawal_requests.len(),
            VaultError::InvalidRequestId
        );

        // Copy request data to avoid borrow issues
        let executed = vault.withdrawal_requests[idx].executed;
        let cancelled = vault.withdrawal_requests[idx].cancelled;
        let execute_after = vault.withdrawal_requests[idx].execute_after;
        let amount = vault.withdrawal_requests[idx].amount;
        let to = vault.withdrawal_requests[idx].to;

        require!(!executed, VaultError::RequestAlreadyExecuted);
        require!(!cancelled, VaultError::RequestAlreadyCancelled);

        let clock = Clock::get()?;
        require!(
            clock.unix_timestamp >= execute_after,
            VaultError::TimelockNotExpired
        );
        require!(
            ctx.accounts.vault_token_account.amount >= amount,
            VaultError::InsufficientBalance
        );

        // Verify destination token account owner matches the request's `to`
        require!(
            ctx.accounts.destination_token_account.owner == to,
            VaultError::NotWhitelisted
        );

        // Mark as executed
        vault.withdrawal_requests[idx].executed = true;

        // PDA signs the transfer
        let owner_key = vault.owner;
        let mint_key = vault.token_mint;
        let bump = vault.bump;
        let seeds = &[VAULT_SEED, owner_key.as_ref(), mint_key.as_ref(), &[bump]];
        let signer_seeds = &[&seeds[..]];

        let cpi_accounts = Transfer {
            from: ctx.accounts.vault_token_account.to_account_info(),
            to: ctx.accounts.destination_token_account.to_account_info(),
            authority: ctx.accounts.vault.to_account_info(),
        };
        let cpi_program = ctx.accounts.token_program.to_account_info();
        token::transfer(
            CpiContext::new_with_signer(cpi_program, cpi_accounts, signer_seeds),
            amount,
        )?;

        // Reset peak to current balance so withdrawals don't trigger false drawdown
        let new_balance = ctx
            .accounts
            .vault_token_account
            .amount
            .checked_sub(amount)
            .ok_or(VaultError::InsufficientBalance)?;
        ctx.accounts.vault.peak_balance = new_balance;

        msg!(
            "Withdrawal {} executed: {} tokens to {}",
            request_id,
            amount,
            to
        );
        Ok(())
    }

    pub fn cancel_withdraw(ctx: Context<AdminUpdate>, request_id: u64) -> Result<()> {
        let vault = &mut ctx.accounts.vault;
        let idx = request_id as usize;
        require!(
            idx < vault.withdrawal_requests.len(),
            VaultError::InvalidRequestId
        );

        require!(
            !vault.withdrawal_requests[idx].executed,
            VaultError::RequestAlreadyExecuted
        );
        require!(
            !vault.withdrawal_requests[idx].cancelled,
            VaultError::RequestAlreadyCancelled
        );

        vault.withdrawal_requests[idx].cancelled = true;
        msg!("Withdrawal request {} cancelled", request_id);
        Ok(())
    }

    /// Emergency withdraw — pull everything out to owner and pause. Bypasses timelock.
    pub fn emergency_withdraw(ctx: Context<EmergencyWithdraw>) -> Result<()> {
        let amount = ctx.accounts.vault_token_account.amount;

        if amount > 0 {
            let owner_key = ctx.accounts.vault.owner;
            let mint_key = ctx.accounts.vault.token_mint;
            let seeds = &[
                VAULT_SEED,
                owner_key.as_ref(),
                mint_key.as_ref(),
                &[ctx.accounts.vault.bump],
            ];
            let signer_seeds = &[&seeds[..]];

            let cpi_accounts = Transfer {
                from: ctx.accounts.vault_token_account.to_account_info(),
                to: ctx.accounts.owner_token_account.to_account_info(),
                authority: ctx.accounts.vault.to_account_info(),
            };
            let cpi_program = ctx.accounts.token_program.to_account_info();
            token::transfer(
                CpiContext::new_with_signer(cpi_program, cpi_accounts, signer_seeds),
                amount,
            )?;
        }

        ctx.accounts.vault.paused = true;
        ctx.accounts.vault.peak_balance = 0;
        msg!("Emergency withdraw: {} tokens, vault paused", amount);
        Ok(())
    }

    // ===== Timelock Config =====

    pub fn set_timelock_duration(ctx: Context<AdminUpdate>, new_duration: i64) -> Result<()> {
        if new_duration != 0 {
            require!(
                new_duration >= MIN_TIMELOCK && new_duration <= MAX_TIMELOCK_SECS,
                VaultError::InvalidTimelockDuration
            );
        }

        let clock = Clock::get()?;
        let vault = &mut ctx.accounts.vault;
        require!(
            clock.unix_timestamp >= vault.timelock_duration_last_changed + TIMELOCK_CHANGE_COOLDOWN,
            VaultError::TimelockChangeCooldown
        );

        vault.timelock_duration = new_duration;
        vault.timelock_duration_last_changed = clock.unix_timestamp;
        msg!("Timelock duration changed to {} seconds", new_duration);
        Ok(())
    }

    // ===== Trade (trader only) =====

    pub fn take_for_trade(ctx: Context<Trade>, amount: u64) -> Result<()> {
        let vault = &mut ctx.accounts.vault;
        require!(amount > 0, VaultError::ZeroAmount);
        require!(!vault.paused, VaultError::VaultPaused);

        let vault_balance = ctx.accounts.vault_token_account.amount;
        require!(vault_balance >= amount, VaultError::InsufficientBalance);

        // Risk check: max trade size (u128 intermediate to prevent overflow >$1.8M)
        let max_trade = (vault_balance as u128)
            .checked_mul(vault.max_trade_bps as u128)
            .ok_or(VaultError::CalculationOverflow)?
            .checked_div(10_000)
            .ok_or(VaultError::CalculationOverflow)? as u64;
        require!(amount <= max_trade, VaultError::ExceedsMaxTradeSize);

        // Risk check: drawdown halt
        if vault.peak_balance > 0 {
            let drawdown_bps = ((vault.peak_balance - vault_balance) as u128)
                .checked_mul(10_000)
                .ok_or(VaultError::CalculationOverflow)?
                .checked_div(vault.peak_balance as u128)
                .ok_or(VaultError::CalculationOverflow)? as u64;
            require!(
                drawdown_bps < vault.drawdown_halt_bps,
                VaultError::DrawdownHalt
            );
        }

        // Risk check: daily loss limit
        let clock = Clock::get()?;
        let today = clock.unix_timestamp / SECONDS_PER_DAY;
        if vault.last_loss_day != today {
            vault.last_loss_day = today;
            vault.daily_loss = 0;
        }
        let max_daily_loss = (vault.peak_balance as u128)
            .checked_mul(vault.daily_loss_limit_bps as u128)
            .ok_or(VaultError::CalculationOverflow)?
            .checked_div(10_000)
            .ok_or(VaultError::CalculationOverflow)? as u64;
        require!(
            vault.daily_loss < max_daily_loss,
            VaultError::DailyLossLimitReached
        );

        // Transfer tokens from vault to trader
        let owner_key = vault.owner;
        let mint_key = vault.token_mint;
        let bump = vault.bump;
        let seeds = &[VAULT_SEED, owner_key.as_ref(), mint_key.as_ref(), &[bump]];
        let signer_seeds = &[&seeds[..]];

        let cpi_accounts = Transfer {
            from: ctx.accounts.vault_token_account.to_account_info(),
            to: ctx.accounts.trader_token_account.to_account_info(),
            authority: ctx.accounts.vault.to_account_info(),
        };
        let cpi_program = ctx.accounts.token_program.to_account_info();
        token::transfer(
            CpiContext::new_with_signer(cpi_program, cpi_accounts, signer_seeds),
            amount,
        )?;

        msg!("Trade: took {} tokens from vault", amount);
        Ok(())
    }

    pub fn return_trade_proceeds(
        ctx: Context<ReturnProceeds>,
        amount_sent: u64,
        amount_received: u64,
    ) -> Result<()> {
        if amount_received > 0 {
            let cpi_accounts = Transfer {
                from: ctx.accounts.trader_token_account.to_account_info(),
                to: ctx.accounts.vault_token_account.to_account_info(),
                authority: ctx.accounts.trader.to_account_info(),
            };
            let cpi_program = ctx.accounts.token_program.to_account_info();
            token::transfer(CpiContext::new(cpi_program, cpi_accounts), amount_received)?;
        }

        let vault = &mut ctx.accounts.vault;

        if amount_received < amount_sent {
            let loss = amount_sent - amount_received;
            let clock = Clock::get()?;
            let today = clock.unix_timestamp / SECONDS_PER_DAY;
            if vault.last_loss_day != today {
                vault.last_loss_day = today;
                vault.daily_loss = 0;
            }
            vault.daily_loss = vault.daily_loss.checked_add(loss).ok_or(VaultError::CalculationOverflow)?;
        }

        let new_balance = ctx.accounts.vault_token_account.amount + amount_received;
        if new_balance > vault.peak_balance {
            vault.peak_balance = new_balance;
        }

        msg!(
            "Trade complete: sent {}, received {}",
            amount_sent,
            amount_received
        );
        Ok(())
    }

    // ===== Admin (owner only) =====

    pub fn set_trader(ctx: Context<AdminUpdate>, new_trader: Pubkey) -> Result<()> {
        require!(new_trader != Pubkey::default(), VaultError::InvalidAddress);
        ctx.accounts.vault.trader = new_trader;
        msg!("Trader updated to {}", new_trader);
        Ok(())
    }

    pub fn set_risk_config(
        ctx: Context<AdminUpdate>,
        max_trade_bps: u64,
        daily_loss_limit_bps: u64,
        drawdown_halt_bps: u64,
    ) -> Result<()> {
        require!(
            max_trade_bps > 0 && max_trade_bps <= MAX_TRADE_BPS_CAP,
            VaultError::InvalidBps
        );
        require!(
            daily_loss_limit_bps > 0 && daily_loss_limit_bps <= MAX_BPS,
            VaultError::InvalidBps
        );
        require!(
            drawdown_halt_bps > 0 && drawdown_halt_bps <= MAX_BPS,
            VaultError::InvalidBps
        );

        let vault = &mut ctx.accounts.vault;
        vault.max_trade_bps = max_trade_bps;
        vault.daily_loss_limit_bps = daily_loss_limit_bps;
        vault.drawdown_halt_bps = drawdown_halt_bps;
        msg!("Risk config updated");
        Ok(())
    }

    pub fn pause(ctx: Context<AdminUpdate>) -> Result<()> {
        ctx.accounts.vault.paused = true;
        msg!("Vault paused");
        Ok(())
    }

    pub fn resume(ctx: Context<AdminUpdate>) -> Result<()> {
        ctx.accounts.vault.paused = false;
        msg!("Vault resumed");
        Ok(())
    }
}

// ===== Account Validation Structs =====

#[derive(Accounts)]
pub struct CreateVault<'info> {
    #[account(
        init,
        payer = owner,
        space = 8 + Vault::INIT_SPACE,
        seeds = [VAULT_SEED, owner.key().as_ref(), token_mint.key().as_ref()],
        bump,
    )]
    pub vault: Account<'info, Vault>,

    #[account(
        init,
        payer = owner,
        token::mint = token_mint,
        token::authority = vault,
    )]
    pub vault_token_account: Account<'info, TokenAccount>,

    pub token_mint: Account<'info, Mint>,

    #[account(mut)]
    pub owner: Signer<'info>,

    pub system_program: Program<'info, System>,
    pub token_program: Program<'info, Token>,
    pub rent: Sysvar<'info, Rent>,
}

#[derive(Accounts)]
pub struct Deposit<'info> {
    #[account(
        mut,
        seeds = [VAULT_SEED, owner.key().as_ref(), vault.token_mint.as_ref()],
        bump = vault.bump,
        has_one = owner,
    )]
    pub vault: Account<'info, Vault>,

    #[account(
        mut,
        constraint = vault_token_account.owner == vault.key(),
        constraint = vault_token_account.mint == vault.token_mint,
    )]
    pub vault_token_account: Account<'info, TokenAccount>,

    #[account(
        mut,
        constraint = owner_token_account.owner == owner.key(),
        constraint = owner_token_account.mint == vault.token_mint,
    )]
    pub owner_token_account: Account<'info, TokenAccount>,

    pub owner: Signer<'info>,
    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
pub struct RequestWithdraw<'info> {
    #[account(
        mut,
        seeds = [VAULT_SEED, owner.key().as_ref(), vault.token_mint.as_ref()],
        bump = vault.bump,
        has_one = owner @ VaultError::NotOwner,
    )]
    pub vault: Account<'info, Vault>,

    #[account(
        constraint = vault_token_account.owner == vault.key(),
        constraint = vault_token_account.mint == vault.token_mint,
    )]
    pub vault_token_account: Account<'info, TokenAccount>,

    pub owner: Signer<'info>,
}

#[derive(Accounts)]
pub struct ExecuteWithdraw<'info> {
    #[account(
        mut,
        seeds = [VAULT_SEED, owner.key().as_ref(), vault.token_mint.as_ref()],
        bump = vault.bump,
        has_one = owner @ VaultError::NotOwner,
    )]
    pub vault: Account<'info, Vault>,

    #[account(
        mut,
        constraint = vault_token_account.owner == vault.key(),
        constraint = vault_token_account.mint == vault.token_mint,
    )]
    pub vault_token_account: Account<'info, TokenAccount>,

    /// The destination token account. Owner verified in instruction against request's `to`.
    #[account(
        mut,
        constraint = destination_token_account.mint == vault.token_mint,
    )]
    pub destination_token_account: Account<'info, TokenAccount>,

    pub owner: Signer<'info>,
    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
pub struct EmergencyWithdraw<'info> {
    #[account(
        mut,
        seeds = [VAULT_SEED, owner.key().as_ref(), vault.token_mint.as_ref()],
        bump = vault.bump,
        has_one = owner @ VaultError::NotOwner,
    )]
    pub vault: Account<'info, Vault>,

    #[account(
        mut,
        constraint = vault_token_account.owner == vault.key(),
        constraint = vault_token_account.mint == vault.token_mint,
    )]
    pub vault_token_account: Account<'info, TokenAccount>,

    #[account(
        mut,
        constraint = owner_token_account.owner == owner.key(),
        constraint = owner_token_account.mint == vault.token_mint,
    )]
    pub owner_token_account: Account<'info, TokenAccount>,

    pub owner: Signer<'info>,
    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
pub struct Trade<'info> {
    #[account(
        mut,
        seeds = [VAULT_SEED, vault.owner.as_ref(), vault.token_mint.as_ref()],
        bump = vault.bump,
        constraint = vault.trader == trader.key() @ VaultError::NotTrader,
        constraint = !vault.paused @ VaultError::VaultPaused,
    )]
    pub vault: Account<'info, Vault>,

    #[account(
        mut,
        constraint = vault_token_account.owner == vault.key(),
        constraint = vault_token_account.mint == vault.token_mint,
    )]
    pub vault_token_account: Account<'info, TokenAccount>,

    #[account(
        mut,
        constraint = trader_token_account.owner == trader.key(),
        constraint = trader_token_account.mint == vault.token_mint,
    )]
    pub trader_token_account: Account<'info, TokenAccount>,

    pub trader: Signer<'info>,
    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
pub struct ReturnProceeds<'info> {
    #[account(
        mut,
        seeds = [VAULT_SEED, vault.owner.as_ref(), vault.token_mint.as_ref()],
        bump = vault.bump,
        constraint = vault.trader == trader.key() @ VaultError::NotTrader,
    )]
    pub vault: Account<'info, Vault>,

    #[account(
        mut,
        constraint = vault_token_account.owner == vault.key(),
        constraint = vault_token_account.mint == vault.token_mint,
    )]
    pub vault_token_account: Account<'info, TokenAccount>,

    #[account(
        mut,
        constraint = trader_token_account.owner == trader.key(),
        constraint = trader_token_account.mint == vault.token_mint,
    )]
    pub trader_token_account: Account<'info, TokenAccount>,

    pub trader: Signer<'info>,
    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
pub struct AdminUpdate<'info> {
    #[account(
        mut,
        seeds = [VAULT_SEED, vault.owner.as_ref(), vault.token_mint.as_ref()],
        bump = vault.bump,
        has_one = owner @ VaultError::NotOwner,
    )]
    pub vault: Account<'info, Vault>,

    pub owner: Signer<'info>,
}
