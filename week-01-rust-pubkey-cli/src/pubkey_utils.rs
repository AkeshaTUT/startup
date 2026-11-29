use crate::error::AppError;
use solana_pubkey::Pubkey;

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct PubkeyInfo {
    pub base58: String,
    pub bytes: [u8; 32],
    pub on_curve: bool,
}

pub fn parse_pubkey(input: &str) -> Result<Pubkey, AppError> {
    let trimmed = input.trim();
    if trimmed.is_empty() {
        return Err(AppError::EmptyInput);
    }
    let decoded = bs58::decode(trimmed).into_vec()?;
    if decoded.len() != 32 {
        return Err(AppError::InvalidKeyLength {
            expected: 32,
            actual: decoded.len(),
        });
    }
    let array: [u8; 32] = decoded
        .try_into()
        .map_err(|_| AppError::PubkeyParse("Ошибка преобразования массива байт".into()))?;
    Ok(Pubkey::new_from_array(array))
}

pub fn inspect_pubkey(input: &str) -> Result<PubkeyInfo, AppError> {
    let pubkey = parse_pubkey(input)?;
    let bytes = pubkey.to_bytes();
    Ok(PubkeyInfo {
        base58: pubkey.to_string(),
        bytes,
        on_curve: pubkey.is_on_curve(),
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parse_system_program() {
        let pk = parse_pubkey("11111111111111111111111111111111").unwrap();
        assert_eq!(pk.to_bytes(), [0u8; 32]);
    }

    #[test]
    fn parse_token_program() {
        let info = inspect_pubkey("TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA").unwrap();
        assert_eq!(info.base58, "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA");
        assert!(info.on_curve);
    }

    #[test]
    fn reject_empty_string() {
        assert_eq!(parse_pubkey("   "), Err(AppError::EmptyInput));
    }

    #[test]
    fn reject_invalid_base58() {
        assert!(matches!(parse_pubkey("not-base58-0OIl!"), Err(AppError::InvalidBase58(_))));
    }

    #[test]
    fn reject_short_key() {
        let short = bs58::encode([1u8; 8]).into_string();
        assert_eq!(
            parse_pubkey(&short),
            Err(AppError::InvalidKeyLength { expected: 32, actual: 8 })
        );
    }

    #[test]
    fn system_program_on_curve() {
        let info = inspect_pubkey("11111111111111111111111111111111").unwrap();
        assert!(info.on_curve);
    }
}
