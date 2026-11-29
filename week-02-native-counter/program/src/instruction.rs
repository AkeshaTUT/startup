use crate::error::CounterError;
use borsh::{BorshDeserialize, BorshSerialize};
use solana_program::program_error::ProgramError;

#[derive(BorshSerialize, BorshDeserialize, Debug, Clone, PartialEq, Eq)]
pub enum CounterInstruction {
    Initialize,
    Increment { amount: u64 },
    Reset,
}

impl CounterInstruction {
    pub fn unpack(input: &[u8]) -> Result<Self, ProgramError> {
        Self::try_from_slice(input).map_err(|_| CounterError::InvalidInstruction.into())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn serialize_and_unpack_all_variants() {
        for ix in [
            CounterInstruction::Initialize,
            CounterInstruction::Increment { amount: 15 },
            CounterInstruction::Reset,
        ] {
            let encoded = borsh::to_vec(&ix).unwrap();
            assert_eq!(CounterInstruction::unpack(&encoded).unwrap(), ix);
        }
    }

    #[test]
    fn invalid_instruction_data_rejected() {
        assert_eq!(
            CounterInstruction::unpack(&[99]),
            Err(CounterError::InvalidInstruction.into())
        );
        assert_eq!(
            CounterInstruction::unpack(&[1, 0, 0]),
            Err(CounterError::InvalidInstruction.into())
        );
    }
}
