# solana-pubkey-cli (Неделя 1)

CLI-утилита на Rust для работы с Solana Public Key и вычисления Program Derived Address (PDA).

## Команды

- `inspect <ADDRESS>` — проверка Base58-адреса, 32-байтовое представление и проверка `is_on_curve()`.
- `find-pda --program-id <ID> [--seed <SEED>...]` — вычисление PDA и bump.
- `is-pda <ADDRESS> --program-id <ID> [--seed <SEED>...]` — проверка соответствия адреса указанным seeds.

## Запуск и тесты

```bash
cargo test
cargo run -- inspect TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA
cargo run -- find-pda --program-id TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA --seed vault --seed user
```
