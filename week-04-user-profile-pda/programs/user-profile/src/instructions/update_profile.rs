use crate::{
    errors::ProfileError,
    instructions::create_profile::validate_profile_fields,
    state::UserProfile,
};
use anchor_lang::prelude::*;

#[derive(Accounts)]
pub struct UpdateProfile<'info> {
    #[account(
        mut,
        has_one = authority @ ProfileError::Unauthorized,
        seeds = [UserProfile::SEED_PREFIX, authority.key().as_ref()],
        bump = user_profile.bump,
    )]
    pub user_profile: Account<'info, UserProfile>,

    pub authority: Signer<'info>,
}

pub fn handler(ctx: Context<UpdateProfile>, username: String, bio: String) -> Result<()> {
    validate_profile_fields(&username, &bio)?;
    let profile = &mut ctx.accounts.user_profile;
    profile.username = username;
    profile.bio = bio;
    profile.updated_at = Clock::get()?.unix_timestamp;
    Ok(())
}
