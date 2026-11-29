use crate::{error::CounterError, instruction::CounterInstruction, state::CounterAccount};
use borsh::BorshDeserialize;
use solana_program::{
    account_info::{next_account_info, AccountInfo},
    entrypoint::ProgramResult,
    msg,
    pubkey::Pubkey,
};

pub struct Processor;

impl Processor {
    pub fn process(
        program_id: &Pubkey,
        accounts: &[AccountInfo],
        instruction_data: &[u8],
    ) -> ProgramResult {
        let instruction = CounterInstruction::unpack(instruction_data)?;
        let iter = &mut accounts.iter();
        let counter_info = next_account_info(iter)?;
        let authority_info = next_account_info(iter)?;

        if counter_info.owner != program_id {
            return Err(CounterError::IncorrectProgramId.into());
        }
        if !counter_info.is_writable {
            return Err(CounterError::NotWritable.into());
        }
        if !authority_info.is_signer {
            return Err(CounterError::MissingSigner.into());
        }

        let mut counter = {
            let data = counter_info.data.borrow();
            CounterAccount::try_from_slice(&data)
                .map_err(|_| CounterError::InvalidInstruction)?
        };

        match instruction {
            CounterInstruction::Initialize => {
                if counter.is_initialized {
                    return Err(CounterError::AlreadyInitialized.into());
                }
                counter.is_initialized = true;
                counter.authority = *authority_info.key;
                counter.count = 0;
                msg!("Counter initialized for {}", counter.authority);
            }
            CounterInstruction::Increment { amount } => {
                if !counter.is_initialized {
                    return Err(CounterError::NotInitialized.into());
                }
                if counter.authority != *authority_info.key {
                    return Err(CounterError::Unauthorized.into());
                }
                counter.count = counter
                    .count
                    .checked_add(amount)
                    .ok_or(CounterError::Overflow)?;
                msg!("Counter incremented by {} -> {}", amount, counter.count);
            }
            CounterInstruction::Reset => {
                if !counter.is_initialized {
                    return Err(CounterError::NotInitialized.into());
                }
                if counter.authority != *authority_info.key {
                    return Err(CounterError::Unauthorized.into());
                }
                counter.count = 0;
                msg!("Counter reset to 0");
            }
        }

        let mut data = counter_info.data.borrow_mut();
        borsh::to_writer(&mut data[..], &counter)
            .map_err(|_| CounterError::InvalidInstruction)?;

        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    struct MockAccount {
        key: Pubkey,
        owner: Pubkey,
        lamports: u64,
        data: Vec<u8>,
        is_signer: bool,
        is_writable: bool,
    }

    impl MockAccount {
        fn as_info(&mut self) -> AccountInfo<'_> {
            AccountInfo::new(
                &self.key,
                self.is_signer,
                self.is_writable,
                &mut self.lamports,
                &mut self.data,
                &self.owner,
                false,
                0,
            )
        }
    }

    fn setup() -> (Pubkey, MockAccount, MockAccount) {
        let program_id = Pubkey::new_unique();
        let counter = MockAccount {
            key: Pubkey::new_unique(),
            owner: program_id,
            lamports: 1_000_000,
            data: vec![0u8; CounterAccount::LEN],
            is_signer: false,
            is_writable: true,
        };
        let authority = MockAccount {
            key: Pubkey::new_unique(),
            owner: Pubkey::default(),
            lamports: 1_000_000,
            data: vec![],
            is_signer: true,
            is_writable: false,
        };
        (program_id, counter, authority)
    }

    #[test]
    fn initialize_increment_reset_flow() {
        let (pid, mut counter, mut auth) = setup();
        let init = borsh::to_vec(&CounterInstruction::Initialize).unwrap();
        Processor::process(&pid, &[counter.as_info(), auth.as_info()], &init).unwrap();

        let inc = borsh::to_vec(&CounterInstruction::Increment { amount: 7 }).unwrap();
        Processor::process(&pid, &[counter.as_info(), auth.as_info()], &inc).unwrap();

        let state = CounterAccount::try_from_slice(&counter.data).unwrap();
        assert!(state.is_initialized);
        assert_eq!(state.count, 7);

        let reset = borsh::to_vec(&CounterInstruction::Reset).unwrap();
        Processor::process(&pid, &[counter.as_info(), auth.as_info()], &reset).unwrap();
        assert_eq!(CounterAccount::try_from_slice(&counter.data).unwrap().count, 0);
    }

    #[test]
    fn security_checks() {
        let (pid, mut counter, mut auth) = setup();
        let init = borsh::to_vec(&CounterInstruction::Initialize).unwrap();

        // Wrong owner
        counter.owner = Pubkey::new_unique();
        assert_eq!(
            Processor::process(&pid, &[counter.as_info(), auth.as_info()], &init),
            Err(CounterError::IncorrectProgramId.into())
        );
        counter.owner = pid;

        // Not writable
        counter.is_writable = false;
        assert_eq!(
            Processor::process(&pid, &[counter.as_info(), auth.as_info()], &init),
            Err(CounterError::NotWritable.into())
        );
        counter.is_writable = true;

        // Missing signer
        auth.is_signer = false;
        assert_eq!(
            Processor::process(&pid, &[counter.as_info(), auth.as_info()], &init),
            Err(CounterError::MissingSigner.into())
        );
        auth.is_signer = true;

        // Double init
        Processor::process(&pid, &[counter.as_info(), auth.as_info()], &init).unwrap();
        assert_eq!(
            Processor::process(&pid, &[counter.as_info(), auth.as_info()], &init),
            Err(CounterError::AlreadyInitialized.into())
        );

        // Unauthorized
        let mut stranger = MockAccount {
            key: Pubkey::new_unique(),
            owner: Pubkey::default(),
            lamports: 1_000_000,
            data: vec![],
            is_signer: true,
            is_writable: false,
        };
        let inc = borsh::to_vec(&CounterInstruction::Increment { amount: 1 }).unwrap();
        assert_eq!(
            Processor::process(&pid, &[counter.as_info(), stranger.as_info()], &inc),
            Err(CounterError::Unauthorized.into())
        );

        // Overflow
        let max_inc = borsh::to_vec(&CounterInstruction::Increment { amount: u64::MAX }).unwrap();
        Processor::process(&pid, &[counter.as_info(), auth.as_info()], &max_inc).unwrap();
        assert_eq!(
            Processor::process(&pid, &[counter.as_info(), auth.as_info()], &inc),
            Err(CounterError::Overflow.into())
        );
    }
}
