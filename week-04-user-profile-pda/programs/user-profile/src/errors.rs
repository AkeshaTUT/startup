use anchor_lang::prelude::*;

#[error_code]
pub enum ProfileError {
    #[msg("Username cannot be empty")]
    EmptyUsername,
    #[msg("Username exceeds 32 bytes")]
    UsernameTooLong,
    #[msg("Bio exceeds 256 bytes")]
    BioTooLong,
    #[msg("Unauthorized: only profile authority can modify or delete")]
    Unauthorized,
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn error_codes_match() {
        assert_eq!(u32::from(ProfileError::EmptyUsername), 6000);
        assert_eq!(u32::from(ProfileError::UsernameTooLong), 6001);
        assert_eq!(u32::from(ProfileError::BioTooLong), 6002);
        assert_eq!(u32::from(ProfileError::Unauthorized), 6003);
    }
}
