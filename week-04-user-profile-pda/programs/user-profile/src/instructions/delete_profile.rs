use crate::{errors::ProfileError, state::UserProfile};
use anchor_lang::prelude::*;

#[derive(Accounts)]
pub struct DeleteProfile<'info> {
    #[account(
        mut,
        close = authority,
        has_one = authority @ ProfileError::Unauthorized,
        seeds = [UserProfile::SEED_PREFIX, authority.key().as_ref()],
        bump = user_profile.bump,
    )]
    pub user_profile: Account<'info, UserProfile>,

    #[account(mut)]
    pub authority: Signer<'info>,
}

pub fn handler(_ctx: Context<DeleteProfile>) -> Result<()> {
    Ok(())
}
