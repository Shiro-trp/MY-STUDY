"use strict";

// ===================================
// 数学Ⅱ：式と証明（初期実装）
// 短時間で採点できる計算問題のみ小問集合に出題する。
// 証明問題は自動採点の信頼性を確保できるまで未実装。
// ===================================

function math2Choose(n, r) {
  if (r < 0 || r > n) return 0;
  let value = 1;
  for (let i = 1; i <= Math.min(r, n - r); i++) {
    value = value * (n - i + 1) / i;
  }
  return Math.round(value);
}

function mathBuildMath2ExpressionProofQuestion(difficulty, index, mode) {
  const level = difficulty === "basic" ? 0 : difficulty === "standard" ? 1 : 2;
  const types = level === 0
    ? ["cube-coefficient", "binomial", "remainder", "fraction-value"]
    : level === 1
      ? ["cube-coefficient", "cube-constant", "binomial", "remainder", "fraction-value", "identity-coefficient"]
      : ["cube-coefficient", "cube-constant", "binomial", "remainder", "fraction-value", "identity-coefficient"];
  const type = types[index % types.length];
  const a = mathRandomInt(2, level === 0 ? 4 : 7);

  if (type === "cube-coefficient") {
    const coefficient = 3 * a;
    return {
      prompt: "(x + " + a + ")³ を展開したときの x² の係数を求めよ。",
      answers: [String(coefficient)],
      explanation: "(x+a)³ = x³ + 3ax² + 3a²x + a³。x²の係数は 3a = " + coefficient + "。",
      unit: "式と証明｜3次式の展開と因数分解",
      type,
      mixedEligible: true
    };
  }

  if (type === "cube-constant") {
    const coefficient = a * a * a;
    return {
      prompt: "(2x + " + a + ")³ を展開したときの定数項を求めよ。",
      answers: [String(coefficient)],
      explanation: "定数項は a³ なので、" + a + "³ = " + coefficient + "。",
      unit: "式と証明｜3次式の展開と因数分解",
      type,
      mixedEligible: true
    };
  }

  if (type === "binomial") {
    const n = level === 0 ? mathRandomInt(3, 5) : mathRandomInt(5, 8);
    const r = mathRandomInt(1, n - 1);
    const coefficient = math2Choose(n, r) * Math.pow(a, r);
    return {
      prompt: "(1 + " + a + "x)^" + n + " を展開したときの x^" + r + " の係数を求めよ。",
      answers: [String(coefficient)],
      explanation: "二項定理より係数は nCr × " + a + "^" + r + " = " +
        math2Choose(n, r) + " × " + Math.pow(a, r) + " = " + coefficient + "。",
      unit: "式と証明｜二項定理",
      type,
      mixedEligible: true
    };
  }

  if (type === "remainder") {
    const b = mathRandomInt(-5, 5);
    const c = mathRandomInt(-6, 6);
    const remainder = a * a + b * a + c;
    const bText = b < 0 ? " − " + Math.abs(b) + "x" : " + " + b + "x";
    const cText = c < 0 ? " − " + Math.abs(c) : " + " + c;
    return {
      prompt: "多項式 P(x) = x²" + bText + cText + " を x − " + a +
        " で割ったときの余りを求めよ。",
      answers: [String(remainder)],
      explanation: "剰余の定理より余りは P(" + a + ")。代入すると " +
        a + "²" + (b < 0 ? " − " + Math.abs(b) + "×" + a : " + " + b + "×" + a) +
        (c < 0 ? " − " + Math.abs(c) : " + " + c) + " = " + remainder + "。",
      unit: "式と証明｜多項式の割り算、分数式",
      type,
      mixedEligible: true
    };
  }

  if (type === "fraction-value") {
    let x = mathRandomInt(-4, 6);
    while (x === a) x = mathRandomInt(-4, 6);
    const answer = x + a;
    return {
      prompt: "x = " + x + " のとき、(x² − " + (a * a) + ") / (x − " + a +
        ") の値を求めよ。",
      answers: [String(answer)],
      explanation: "x² − a² = (x−a)(x+a) より、式は x+a。したがって " +
        x + " + " + a + " = " + answer + "。",
      unit: "式と証明｜多項式の割り算、分数式",
      type,
      mixedEligible: true
    };
  }

  const b = mathRandomInt(1, 6);
  const coefficient = a + b;
  return {
    prompt: "(x + " + a + ")(x² + " + b + "x + 1) = x³ + px² + qx + " +
      a + " が恒等式であるとき、p の値を求めよ。",
    answers: [String(coefficient)],
    explanation: "左辺を展開すると x³ + (" + a + " + " + b +
      ")x² + (" + a * b + " + 1)x + " + a + "。よって p = " + coefficient + "。",
    unit: "式と証明｜恒等式",
    type: "identity-coefficient",
    mixedEligible: true
  };
}
