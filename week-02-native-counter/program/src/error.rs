use solana_program::program_error::ProgramError;
use std::fmt;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
#[repr(u32)]
pub enum CounterError {
    InvalidInstruction = 0,
    AlreadyInitialized = 1,
    NotInitialized = 2,
    Unauthorized = 3,
    Overflow = 4,
    NotWritable = 5,
    MissingSigner = 6,
    IncorrectProgramId = 7,
}

impl fmt::Display for CounterError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        let msg = match self {
            Self::InvalidInstruction => "Некорректные данные инструкции",
            Self::AlreadyInitialized => "Аккаунт счётчика уже инициализирован",
            Self::NotInitialized => "Аккаунт счётчика ещё не инициализирован",
            Self::Unauthorized => "Только authority может изменять счётчик",
            Self::Overflow => "Переполнение u64 при увеличении счётчика",
            Self::NotWritable => "Аккаунт счётчика должен быть доступен для записи",
            Self::MissingSigner => "Отсутствует подпись authority",
            Self::IncorrectProgramId => "Аккаунт счётчика принадлежит другой программе",
        };
        write!(f, "{msg}")
    }
}

impl std::error::Error for CounterError {}

impl From<CounterError> for ProgramError {
    fn from(err: CounterError) -> Self {
        ProgramError::Custom(err as u32)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn error_codes_are_sequential() {
        assert_eq!(CounterError::InvalidInstruction as u32, 0);
        assert_eq!(CounterError::AlreadyInitialized as u32, 1);
        assert_eq!(CounterError::NotInitialized as u32, 2);
        assert_eq!(CounterError::Unauthorized as u32, 3);
        assert_eq!(CounterError::Overflow as u32, 4);
        assert_eq!(CounterError::NotWritable as u32, 5);
        assert_eq!(CounterError::MissingSigner as u32, 6);
        assert_eq!(CounterError::IncorrectProgramId as u32, 7);
    }

    #[test]
    fn converts_to_custom_program_error() {
        let pe: ProgramError = CounterError::Unauthorized.into();
        assert_eq!(pe, ProgramError::Custom(3));
        assert!(!CounterError::Overflow.to_string().is_empty());
    }
}
