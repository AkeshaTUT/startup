import { expect } from "chai";
import { formatTokenAmount, parseTokenAmount } from "../src/decimal_utils";

describe("Decimal Precision & Token Math Tests", () => {
  it("parseTokenAmount: целые и дробные суммы без float-потерь", () => {
    expect(parseTokenAmount("100", 6)).to.equal(100_000_000n);
    expect(parseTokenAmount("12.345678", 6)).to.equal(12_345_678n);
    expect(parseTokenAmount("0.000000001", 9)).to.equal(1n);
    expect(parseTokenAmount("7", 0)).to.equal(7n);
  });

  it("parseTokenAmount: отклоняет лишние знаки и некорректный ввод", () => {
    expect(() => parseTokenAmount("1.0000001", 6)).to.throw();
    expect(() => parseTokenAmount("-5", 6)).to.throw();
    expect(() => parseTokenAmount("abc", 6)).to.throw();
    expect(() => parseTokenAmount("1", -1)).to.throw();
  });

  it("formatTokenAmount: корректное форматирование и round-trip", () => {
    expect(formatTokenAmount(100_000_000n, 6)).to.equal("100");
    expect(formatTokenAmount(12_340_000n, 6)).to.equal("12.34");
    expect(formatTokenAmount(7n, 0)).to.equal("7");
    const raw = parseTokenAmount("9007199254.740993", 6);
    expect(formatTokenAmount(raw, 6)).to.equal("9007199254.740993");
  });
});
