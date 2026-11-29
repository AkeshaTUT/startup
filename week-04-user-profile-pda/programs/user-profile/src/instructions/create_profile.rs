use crate::{errors::ProfileError, state::UserProfile};
use anchor_lang::prelude::*;

pub fn validate_profile_fields(username: &str, bio: &str) -> Result<()> {
    require!(!username.trim().is_empty(), ProfileError::EmptyUsername);
    require!(username.len() <= UserProfile::MAX_USERNAME_LEN, ProfileError::UsernameTooLong);
    require!(bio.len() <= UserProfile::MAX_BIO_LEN, ProfileError::BioTooLong);
    Ok(())
}

#[derive(Accounts)]
pub struct CreateProfile<'info> {
    #[account(
        init,
        payer = authority,
        space = UserProfile::SPACE,
        seeds = [UserProfile::SEED_PREFIX, authority.key().as_ref()],
        bump,
    )]
    pub user_profile: Account<'info, UserProfile>,

    #[account(mut)]
    pub authority: Signer<'info>,

    pub system_program: Program<'info, System>,
}

pub fn handler(ctx: Context<CreateProfile>, username: String, bio: String) -> Result<()> {
    validate_profile_fields(&username, &bio)?;
    let now = Clock::get()?.unix_timestamp;

    let profile = &mut ctx.accounts.user_profile;
    profile.authority = ctx.accounts.authority.key();
    profile.username = username;
    profile.bio = bio;
    profile.created_at = now;
    profile.updated_at = now;
    profile.bump = ctx.bumps.user_profile;

    Ok(())
}
