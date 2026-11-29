pub const BASE_MINT_WITH_METADATA_POINTER_LEN: usize = 234;
pub const TLV_TYPE_LEN: usize = 2;
pub const TLV_LENGTH_LEN: usize = 2;

/// Размер упакованной структуры TokenMetadata:
/// update_authority (32) + mint (32) + name (4 + len) + symbol (4 + len) + uri (4 + len) + additional_vec (4 + sum(4+k + 4+v)).
pub fn metadata_body_len(name: &str, symbol: &str, uri: &str, additional: &[(&str, &str)]) -> usize {
    let extra: usize = additional.iter().map(|(k, v)| 4 + k.len() + 4 + v.len()).sum();
    32 + 32 + (4 + name.len()) + (4 + symbol.len()) + (4 + uri.len()) + 4 + extra
}

pub fn total_mint_space(name: &str, symbol: &str, uri: &str, additional: &[(&str, &str)]) -> usize {
    BASE_MINT_WITH_METADATA_POINTER_LEN
        + TLV_TYPE_LEN
        + TLV_LENGTH_LEN
        + metadata_body_len(name, symbol, uri, additional)
}

pub fn parse_token_amount(input: &str, decimals: u8) -> Result<u64, String> {
    let text = input.trim();
    if text.is_empty() {
        return Err("Пустая сумма".into());
    }
    let mut parts = text.split('.');
    let whole_str = parts.next().unwrap_or("");
    let frac_str = parts.next().unwrap_or("");
    if parts.next().is_some() || whole_str.is_empty() || !whole_str.chars().all(|c| c.is_ascii_digit()) || !frac_str.chars().all(|c| c.is_ascii_digit()) {
        return Err(format!("Некорректная сумма: {input}"));
    }
    if frac_str.len() > decimals as usize {
        return Err(format!("Слишком много знаков после точки (макс. {decimals})"));
    }
    let base = 10u64.checked_pow(decimals as u32).ok_or("Слишком большой decimals")?;
    let whole = whole_str.parse::<u64>().map_err(|_| "Переполнение целой части")?;
    let padded_frac = format!("{frac_str:0<width$}", width = decimals as usize);
    let frac = if decimals == 0 {
        0
    } else {
        padded_frac.parse::<u64>().map_err(|_| "Переполнение дробной части")?
    };
    whole
        .checked_mul(base)
        .and_then(|v| v.checked_add(frac))
        .ok_or_else(|| "Переполнение u64".into())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn calculates_mint_space() {
        let space = total_mint_space("Token", "TKN", "", &[]);
        assert_eq!(space, 234 + 4 + (32 + 32 + 9 + 7 + 4 + 4));
    }

    #[test]
    fn parses_decimals_without_float() {
        assert_eq!(parse_token_amount("1.25", 6).unwrap(), 1_250_000);
        assert_eq!(parse_token_amount("42", 0).unwrap(), 42);
        assert!(parse_token_amount("1.1234567", 6).is_err());
    }
}
