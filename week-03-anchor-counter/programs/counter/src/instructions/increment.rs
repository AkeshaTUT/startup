use crate::{errors::CounterError, state::Counter};
use anchor_lang::prelude::*;

#[derive(Accounts)]
pub struct Increment<'info> {
    #[account(
        mut,
        has_one = authority @ CounterError::Unauthorized,
    )]
    pub counter: Account<'info, Counter>,

    pub authority: Signer<'info>,
}

pub fn handler(ctx: Context<Increment>) -> Result<()> {
    let counter = &mut ctx.accounts.counter;
    counter.count = counter.count.checked_add(1).ok_or(CounterError::Overflow)?;
    Ok(())
}
