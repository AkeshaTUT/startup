use std::fmt;

#[derive(Debug, PartialEq, Eq)]
pub enum AppError {
    EmptyInput,
    InvalidBase58(String),
    InvalidKeyLength { expected: usize, actual: usize },
    PubkeyParse(String),
}

impl fmt::Display for AppError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::EmptyInput => write!(f, "Пустая строка вместо публичного ключа"),
            Self::InvalidBase58(msg) => write!(f, "Невалидная Base58-строка: \"{msg}\""),
            Self::InvalidKeyLength { expected, actual } => {
                write!(f, "Неверная длина ключа: ожидалось {expected} байт, получено {actual}")
            }
            Self::PubkeyParse(msg) => write!(f, "Не удалось разобрать Pubkey: {msg}"),
        }
    }
}

impl std::error::Error for AppError {}

impl From<bs58::decode::Error> for AppError {
    fn from(err: bs58::decode::Error) -> Self {
        Self::InvalidBase58(err.to_string())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn display_empty_input() {
        assert!(AppError::EmptyInput.to_string().contains("Пустая"));
    }

    #[test]
    fn display_invalid_base58() {
        let err = AppError::InvalidBase58("bad char".into());
        assert!(err.to_string().contains("Base58"));
    }

    #[test]
    fn display_invalid_key_length() {
        let err = AppError::InvalidKeyLength { expected: 32, actual: 16 };
        let s = err.to_string();
        assert!(s.contains("32") && s.contains("16"));
    }

    #[test]
    fn display_pubkey_parse_error() {
        let err = AppError::PubkeyParse("bad".into());
        assert!(err.to_string().contains("Pubkey"));
    }

    #[test]
    fn from_bs58_error() {
        let err: AppError = bs58::decode("0OIl").into_vec().unwrap_err().into();
        assert!(matches!(err, AppError::InvalidBase58(_)));
    }
}
