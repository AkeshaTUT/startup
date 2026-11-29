# User Profile PDA Program (Неделя 4)

Anchor-программа для управления профилем пользователя через PDA (`seeds = [b"user-profile", authority]`).

## Инструкции

- `create_profile(username, bio)` — создаёт профиль PDA (`space = 353` байт)
- `update_profile(username, bio)` — обновляет имя и описание профиля (`has_one = authority`)
- `delete_profile()` — закрывает PDA-аккаунт (`close = authority`) с возвратом ренты

## Проверки

```bash
cargo test
npx tsc --noEmit
```
