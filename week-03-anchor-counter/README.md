# Anchor Counter Program (Неделя 3)

Программа счётчика на Anchor Framework 0.31.1 с декларативными constraints (`init`, `has_one = authority`, `#[error_code]`).

## Инструкции

- `initialize` — создаёт аккаунт `Counter` (`space = 48` байт)
- `increment` — увеличивает `count` на 1 с проверкой `Overflow`
- `decrement` — уменьшает `count` на 1 с проверкой `Underflow`
- `reset` — сбрасывает `count` в 0 (только `authority`)

## Проверки

```bash
cargo test
npx tsc --noEmit
```
