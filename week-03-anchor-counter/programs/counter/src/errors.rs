use anchor_lang::prelude::*;

#[error_code]
pub enum CounterError {
    #[msg("Unauthorized: only authority can modify this counter")]
    Unauthorized,
    #[msg("Underflow: counter cannot go below zero")]
    Underflow,
    #[msg("Overflow: counter exceeds u64::MAX")]
    Overflow,
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn error_discriminants_start_at_6000() {
        assert_eq!(u32::from(CounterError::Unauthorized), 6000);
        assert_eq!(u32::from(CounterError::Underflow), 6001);
        assert_eq!(u32::from(CounterError::Overflow), 6002);
    }
}
