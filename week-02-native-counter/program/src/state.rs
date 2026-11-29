use borsh::{BorshDeserialize, BorshSerialize};
use solana_program::pubkey::Pubkey;

#[derive(BorshSerialize, BorshDeserialize, Debug, Default, Clone, PartialEq, Eq)]
pub struct CounterAccount {
    pub is_initialized: bool,
    pub authority: Pubkey,
    pub count: u64,
}

impl CounterAccount {
    pub const LEN: usize = 1 + 32 + 8; // 41 байт
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn counter_size_and_roundtrip() {
        let state = CounterAccount {
            is_initialized: true,
            authority: Pubkey::new_unique(),
            count: 42,
        };
        let bytes = borsh::to_vec(&state).unwrap();
        assert_eq!(bytes.len(), CounterAccount::LEN);
        let decoded = CounterAccount::try_from_slice(&bytes).unwrap();
        assert_eq!(decoded, state);
    }

    #[test]
    fn counter_defaults() {
        let state = CounterAccount::default();
        assert!(!state.is_initialized);
        assert_eq!(state.count, 0);
    }
}
