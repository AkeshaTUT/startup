mod error;
mod pda;
mod pubkey_utils;

use clap::{Parser, Subcommand};
use error::AppError;
use pda::{derive_pda, verify_pda};
use pubkey_utils::{inspect_pubkey, parse_pubkey};

#[derive(Parser)]
#[command(name = "solana-pubkey-cli", about = "CLI-утилита для работы с Solana Pubkey и PDA")]
struct Cli {
    #[command(subcommand)]
    command: Commands,
}

#[derive(Subcommand)]
enum Commands {
    /// Валидация Base58-ключа, вывод байтов и проверка ed25519 curve
    Inspect { address: String },
    /// Вычислить PDA и bump по Program ID и строковым seeds
    FindPda {
        #[arg(long)]
        program_id: String,
        #[arg(long = "seed")]
        seeds: Vec<String>,
    },
    /// Проверить, соответствует ли адрес PDA для указанных seeds и Program ID
    IsPda {
        address: String,
        #[arg(long)]
        program_id: String,
        #[arg(long = "seed")]
        seeds: Vec<String>,
    },
}

fn run() -> Result<(), AppError> {
    let cli = Cli::parse();
    match cli.command {
        Commands::Inspect { address } => {
            let info = inspect_pubkey(&address)?;
            println!("Публичный ключ (Base58) : {}", info.base58);
            println!("Байты (32 шт.)          : {:?}", info.bytes);
            println!("На кривой ed25519?      : {}", if info.on_curve { "Да" } else { "Нет" });
        }
        Commands::FindPda { program_id, seeds } => {
            let pid = parse_pubkey(&program_id)?;
            let res = derive_pda(&pid, &seeds);
            println!("Program ID           : {}", res.program_id);
            println!("Seeds                : {:?}", res.seeds);
            println!("PDA (Base58)         : {}", res.address);
            println!("Bump                 : {}", res.bump);
            println!("Байты PDA            : {:?}", res.address.to_bytes());
        }
        Commands::IsPda {
            address,
            program_id,
            seeds,
        } => {
            let addr = parse_pubkey(&address)?;
            let pid = parse_pubkey(&program_id)?;
            let valid = verify_pda(&addr, &pid, &seeds);
            println!("Адрес        : {addr}");
            println!("Program ID   : {pid}");
            println!("Seeds        : {seeds:?}");
            println!("Это PDA?     : {}", if valid { "Да" } else { "Нет" });
        }
    }
    Ok(())
}

fn main() {
    if let Err(err) = run() {
        eprintln!("Ошибка: {err}");
        std::process::exit(1);
    }
}
