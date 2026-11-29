use rust_token_cli::{parse_token_amount, total_mint_space};

fn main() {
    let space = total_mint_space("Akesha Ecosystem Token", "AKSH", "https://example.com/token.json", &[]);
    let raw = parse_token_amount("250000.5", 6).expect("valid amount");
    println!("Token-2022 Mint + TokenMetadata space: {space} bytes");
    println!("250000.5 AKSH (6 decimals) -> {raw} raw units");
}
