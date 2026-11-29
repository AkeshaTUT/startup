use crate::{errors::CounterError, state::Counter};
use anchor_lang::prelude::*;

#[derive(Accounts)]
pub struct Reset<'info> {
    #[account(
        mut,
        has_one = authority @ CounterError::Unauthorized,
    )]
    pub counter: Account<'info, Counter>,

    pub authority: Signer<'info>,
}

pub fn handler(ctx: Context<Reset>) -> Result<()> {
    ctx.accounts.counter.count = 0;
    Ok(())
}
