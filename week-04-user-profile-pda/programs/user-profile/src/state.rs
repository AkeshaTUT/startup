use anchor_lang::prelude::*;

#[account]
pub struct UserProfile {
    pub authority: Pubkey,
    pub username: String,
    pub bio: String,
    pub created_at: i64,
    pub updated_at: i64,
    pub bump: u8,
}

impl UserProfile {
    pub const SEED_PREFIX: &'static [u8] = b"user-profile";
    pub const MAX_USERNAME_LEN: usize = 32;
    pub const MAX_BIO_LEN: usize = 256;
    pub const SPACE: usize = 8 + 32 + (4 + Self::MAX_USERNAME_LEN) + (4 + Self::MAX_BIO_LEN) + 8 + 8 + 1;
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn space_is_353_bytes() {
        assert_eq!(UserProfile::SPACE, 353);
    }

    #[test]
    fn seed_prefix_matches() {
        assert_eq!(UserProfile::SEED_PREFIX, b"user-profile");
    }
}
