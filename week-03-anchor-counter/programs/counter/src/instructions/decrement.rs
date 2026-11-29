use crate::{errors::CounterError, state::Counter};
use anchor_lang::prelude::*;

#[derive(Accounts)]
pub struct Decrement<'info> {
    #[account(
        mut,
        has_one = authority @ CounterError::Unauthorized,
    )]
    pub counter: Account<'info, Counter>,

    pub authority: Signer<'info>,
}

pub fn handler(ctx: Context<Decrement>) -> Result<()> {
    let counter = &mut ctx.accounts.counter;
    require!(counter.count > 0, CounterError::Underflow);
    counter.count -= 1;
    Ok(())
}
