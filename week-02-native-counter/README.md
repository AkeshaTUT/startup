# Solana Counter Program (Неделя 2, native Rust)

Нативная Solana-программа счётчика без Anchor (`Initialize`, `Increment(u64)`, `Reset`) с проверками `owner`, `is_writable`, `is_signer`, `authority` и overflow.

## Структура

- `program/` — on-chain программа на Rust (`solana-program`, `borsh`)
- `client/` — TypeScript-клиент (`@solana/web3.js`)

## Тесты

```bash
cd program && cargo test
```
