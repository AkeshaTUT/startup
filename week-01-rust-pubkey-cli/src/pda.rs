use solana_pubkey::Pubkey;

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct PdaResult {
    pub program_id: Pubkey,
    pub seeds: Vec<String>,
    pub address: Pubkey,
    pub bump: u8,
}

pub fn derive_pda(program_id: &Pubkey, seeds: &[String]) -> PdaResult {
    let seed_slices: Vec<&[u8]> = seeds.iter().map(|s| s.as_bytes()).collect();
    let (address, bump) = Pubkey::find_program_address(&seed_slices, program_id);
    PdaResult {
        program_id: *program_id,
        seeds: seeds.to_vec(),
        address,
        bump,
    }
}

pub fn verify_pda(address: &Pubkey, program_id: &Pubkey, seeds: &[String]) -> bool {
    derive_pda(program_id, seeds).address == *address
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::pubkey_utils::parse_pubkey;

    fn token_program() -> Pubkey {
        parse_pubkey("TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA").unwrap()
    }

    #[test]
    fn find_pda_deterministic() {
        let prog = token_program();
        let seeds = vec!["vault".to_string(), "user".to_string()];
        let r1 = derive_pda(&prog, &seeds);
        let r2 = derive_pda(&prog, &seeds);
        assert_eq!(r1.address, r2.address);
        assert_eq!(r1.bump, r2.bump);
    }

    #[test]
    fn different_seeds_different_pda() {
        let prog = token_program();
        let r1 = derive_pda(&prog, &["a".into()]);
        let r2 = derive_pda(&prog, &["b".into()]);
        assert_ne!(r1.address, r2.address);
    }

    #[test]
    fn pda_is_off_curve() {
        let prog = token_program();
        let res = derive_pda(&prog, &["vault".into()]);
        assert!(!res.address.is_on_curve());
    }

    #[test]
    fn is_pda_positive_and_negative() {
        let prog = token_program();
        let seeds = vec!["vault".to_string(), "user".to_string()];
        let res = derive_pda(&prog, &seeds);
        assert!(verify_pda(&res.address, &prog, &seeds));
        assert!(!verify_pda(&prog, &prog, &seeds));
    }

    #[test]
    fn empty_seeds_supported() {
        let prog = token_program();
        let res = derive_pda(&prog, &[]);
        assert!(verify_pda(&res.address, &prog, &[]));
    }
}
