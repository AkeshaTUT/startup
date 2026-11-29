# Solana — Учебные проекты (Недели 1–5 и 8–14)

Последовательная реализация учебных заданий по разработке на Solana (Rust, Native Solana, Anchor 0.31.1, PDA, Token-2022, Simple Vault, Raydium CLMM и Web UI).

## Недели 1–5 — Основы Solana

| Папка | Неделя | Что реализовано |
|---|---|---|
| `week-01-rust-pubkey-cli/` | Неделя 1 | CLI-утилита на Rust (`solana-pubkey-cli`) для проверки Pubkey и вычисления PDA (`inspect`, `find-pda`, `is-pda`) |
| `week-02-native-counter/` | Неделя 2 | Нативная Solana-программа счётчика на Rust без Anchor (`Initialize`, `Increment`, `Reset`) + TS-клиент |
| `week-03-anchor-counter/` | Неделя 3 | Программа счётчика на Anchor Framework (`counter`) + тесты и TS-клиент |
| `week-04-user-profile-pda/` | Неделя 4 | Anchor-программа `user_profile` — PDA-профили пользователей (`create_profile`, `update_profile`, `delete_profile`) |
| `week-05-token-2022-manager/` | Неделя 5 | TypeScript SDK/CLI и Rust layout-утилита для Token-2022 (`spl-token-2022`) и Token Metadata Extension |

## Недели 8–14 — Simple Vault (`students-vault-card`)

| Папка | Неделя | Что реализовано |
|---|---|---|
| `week-08-vault-card/` | Неделя 8 | `initialize_vault`, личная карточка пользователя `UserCard` PDA (`create_user_card`), базовые тесты |
| `week-09-deposit-shares/` | Неделя 9 | `deposit(amount)` и выпуск share-токенов пропорционально доле |
| `week-10-withdraw-cpi/` | Неделя 10 | `withdraw(shares)` — сжигание shares и вывод токенов через CPI с подписью vault PDA |
| `week-11-raydium-pool/` | Неделя 11 | Скрипт `scripts/create-clmm-pool.ts` — создание тестовых SPL-токенов и CLMM-пула Raydium на Devnet |
| `week-12-raydium-swap/` | Неделя 12 | `add_pair_token`, `swap` через Raydium CLMM CPI (`swap_v2`), режим `in_market` и `sync_vault` |
| `week-13-clmm-position/` | Неделя 13 | Позиция с концентрированной ликвидностью: `open_position`, `collect_fees`, `close_position` + тесты `tests/raydium.ts` |
| `week-14-web-ui/` | Неделя 14 + практика | Веб-интерфейс (`app/`), скрипты `setup-demo` и `faucet`, синхронизированный IDL и все 12 практических заданий (комиссия 1% на `fee_wallet`, `min_deposit`, `paused` + `set_paused`, `withdraw_all`, закрытие `UserCard`, тест на 3 пользователей, лимит `swap` ≤ 50%, `increase_liquidity`, учёт комиссий CLMM, история операций, панель админа `sync_vault`, live-обновление через `onAccountChange`) |

## Быстрый старт

### Недели 1–5
```bash
# Неделя 1
cd week-01-rust-pubkey-cli && cargo test

# Неделя 2
cd week-02-native-counter/program && cargo test

# Недели 3–4
cd week-03-anchor-counter && cargo test
cd week-04-user-profile-pda && cargo test

# Неделя 5
cd week-05-token-2022-manager && npm install && npm test && npm run build
cd week-05-token-2022-manager/rust-token-cli && cargo test
```

### Финальная версия Simple Vault (`week-14-web-ui`)
```bash
# Контракт (юнит-тесты)
cd week-14-web-ui && cargo test

# Веб-интерфейс
cd week-14-web-ui/app
yarn install
yarn test
yarn dev
```

Для деплоя контракта в Solana Devnet (при установленных Solana CLI и Anchor CLI):
```bash
cd week-14-web-ui
anchor build && anchor deploy --provider.cluster devnet
yarn sync-idl
yarn setup-demo
```
