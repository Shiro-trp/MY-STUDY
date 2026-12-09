"use strict";

// ===================================
// MY STUDY 数学問題生成・一括採点
// 初期対応：数ⅠA「数と式」
// ===================================

let mathCurrentQuestions = [];
let mathStartedAt = null;
let mathLastSettings = null;
let mathReviewMode = false;

const mathRandomInt = (min, max) =>
  Math.floor(Math.random() * (max - min + 1)) + min;

function mathShuffle(items) {
  return [...items].sort(() => Math.random() - 0.5);
}

function mathGcd(a, b) {
  while (b !== 0) [a, b] = [b, a % b];
  return Math.abs(a);
}

function mathFraction(numerator, denominator) {
  const sign = denominator < 0 ? -1 : 1;
  const gcd = mathGcd(numerator, denominator);
  const n = numerator / gcd * sign;
  const d = Math.abs(denominator / gcd);
  return d === 1 ? String(n) : `${n}/${d}`;
}

function mathFormatPolynomial(a, b, c) {
  const terms = [];
  const addTerm = (coefficient, variable) => {
    if (coefficient === 0) return;
    const sign = coefficient < 0 ? "-" : "+";
    const absolute = Math.abs(coefficient);
    const value = variable ? (absolute === 1 ? "" : absolute) + variable : String(absolute);
    if (terms.length === 0) terms.push((coefficient < 0 ? "-" : "") + value);
    else terms.push(" " + sign + " " + value);
  };
  addTerm(a, "x^2");
  addTerm(b, "x");
  addTerm(c, "");
  return terms.join("") || "0";
}

function mathBuildSetQuestion(difficulty, index) {
  const levelSize = difficulty === "basic" ? 5 : difficulty === "standard" ? 7 : 9;
  const universe = Array.from({ length: levelSize }, (_, i) => i + 1);
  const probability = difficulty === "basic" ? 0.45 : difficulty === "standard" ? 0.5 : 0.55;
  const A = universe.filter(() => Math.random() < probability);
  const B = universe.filter(() => Math.random() < probability);
  const setText = values => "{" + [...values].sort((a, b) => a - b).join(", ") + "}";
  const intersection = (left, right) => left.filter(value => right.includes(value));
  const union = (left, right) => [...new Set([...left, ...right])];
  const difference = (left, right) => left.filter(value => !right.includes(value));
  const complement = values => difference(universe, values);
  const type = index % 7;

  if (difficulty !== "basic" && type < 5) {
    const C = universe.filter(() => Math.random() < (difficulty === "advanced" ? 0.5 : 0.45));
    let answer;
    let expression;
    if (difficulty === "standard") {
      if (type % 3 === 0) {
        answer = union(A, intersection(B, C));
        expression = "A ∪ (B ∩ C)";
      } else if (type % 3 === 1) {
        answer = union(difference(A, B), C);
        expression = "(A \\ B) ∪ C";
      } else {
        answer = intersection(union(A, B), C);
        expression = "(A ∪ B) ∩ C";
      }
    } else {
      if (type % 3 === 0) {
        answer = intersection(union(A, B), complement(C));
        expression = "(A ∪ B) ∩ C の補集合";
      } else if (type % 3 === 1) {
        answer = difference(A, intersection(B, C));
        expression = "A \\ (B ∩ C)";
      } else {
        answer = union(intersection(A, B), difference(C, A));
        expression = "(A ∩ B) ∪ (C \\ A)";
      }
    }
    return {
      prompt: "全体集合 U = " + setText(universe) + "、\nA = " + setText(A) +
        "、B = " + setText(B) + "、C = " + setText(C) +
        " のとき、次の集合を求めよ。\n" + expression,
      answers: [setText(answer)], answerType: "set",
      explanation: "かっこの内側から順に集合の演算を行う。\n" +
        expression + " = " + setText(answer) + "。",
      unit: "集合と命題｜複合的な集合の演算", type: "set-composite"
    };
  }

  if (type === 0) {
    const answer = union(A, B);
    return {
      prompt: "全体集合 U = " + setText(universe) + "、\nA = " + setText(A) + "、B = " + setText(B) +
        " のとき、A ∪ B を求めよ。",
      answers: [setText(answer)], answerType: "set",
      explanation: "和集合は、AまたはBの少なくとも一方に属する要素全体。\nA ∪ B = " + setText(answer) + "。",
      unit: "集合と命題｜集合の演算", type: "set-union"
    };
  }
  if (type === 1) {
    const answer = intersection(A, B);
    return {
      prompt: "全体集合 U = " + setText(universe) + "、\nA = " + setText(A) + "、B = " + setText(B) +
        " のとき、A ∩ B を求めよ。",
      answers: [setText(answer)], answerType: "set",
      explanation: "共通部分は、AとBの両方に属する要素全体。\nA ∩ B = " + setText(answer) + "。",
      unit: "集合と命題｜集合の演算", type: "set-intersection"
    };
  }
  if (type === 2) {
    const answer = difference(A, B);
    return {
      prompt: "全体集合 U = " + setText(universe) + "、\nA = " + setText(A) + "、B = " + setText(B) +
        " のとき、A \\ B を求めよ。",
      answers: [setText(answer)], answerType: "set",
      explanation: "A \\ B は、Aに属しBには属さない要素全体。\nA \\ B = " + setText(answer) + "。",
      unit: "集合と命題｜集合の演算", type: "set-difference"
    };
  }
  if (type === 3) {
    const answer = complement(A);
    return {
      prompt: "全体集合 U = " + setText(universe) + "、\nA = " + setText(A) +
        " のとき、A の補集合を求めよ。",
      answers: [setText(answer)], answerType: "set",
      explanation: "補集合は、全体集合Uに属しAには属さない要素全体。\nAの補集合 = " + setText(answer) + "。",
      unit: "集合と命題｜集合の演算", type: "set-complement"
    };
  }
  if (type === 4) {
    const answer = type === 4 ? complement(union(A, B)) : complement(intersection(A, B));
    const expression = type === 4 ? "(A ∪ B) の補集合" : "(A ∩ B) の補集合";
    return {
      prompt: "全体集合 U = " + setText(universe) + "、\nA = " + setText(A) + "、B = " + setText(B) +
        " のとき、" + expression + "を求めよ。",
      answers: [setText(answer)], answerType: "set",
      explanation: "全体集合Uの要素から、指定された集合に属する要素を除く。\n答えは " + setText(answer) + "。",
      unit: "集合と命題｜ド・モルガンの法則", type: "set-de-morgan"
    };
  }
  if (type === 5) {
    const right = B.length && B.length < universe.length ? B : universe.slice(0, -1);
    const left = index % 2 === 0
      ? right.filter(() => Math.random() < 0.7)
      : union(right, [universe.find(value => !right.includes(value))]);
    const actual = left.every(value => right.includes(value));
    return {
      prompt: "A = " + setText(left) + "、B = " + setText(right) +
        " とする。命題「A ⊆ B」は真か偽か。",
      answers: [actual ? "真" : "偽"], answerType: "truth",
      explanation: actual
        ? "Aのすべての要素がBにも含まれているため、A ⊆ B は真。"
        : "AにBには含まれない要素があるため、A ⊆ B は偽。",
      unit: "集合と命題｜部分集合", type: "subset-check"
    };
  }

  const propositionType = mathRandomInt(0, 6);
  const multiple = difficulty === "advanced" ? 24 : difficulty === "standard" ? 10 : 6;
  const divisor = difficulty === "advanced" ? 6 : difficulty === "standard" ? 5 : 3;
  const base = "nが" + multiple + "の倍数ならば、nは" + divisor + "の倍数である";
  const variants = [
    { name: "もとの命題", statement: base, truth: true,
      explanation: multiple + "の倍数は必ず" + divisor + "の倍数なので、命題は真。" },
    { name: "逆", statement: "nが" + divisor + "の倍数ならば、nは" + multiple + "の倍数である", truth: false,
      explanation: "n = " + divisor + " は" + divisor + "の倍数だが" + multiple + "の倍数ではないため、偽。" },
    { name: "裏", statement: "nが" + multiple + "の倍数でないならば、nは" + divisor + "の倍数でない", truth: false,
      explanation: "n = " + divisor + " は" + multiple + "の倍数ではないが" + divisor + "の倍数なので、偽。" },
    { name: "対偶", statement: "nが" + divisor + "の倍数でないならば、nは" + multiple + "の倍数でない", truth: true,
      explanation: "もとの命題と対偶は真偽が一致するため、真。" },
    { name: "十分条件", statement: "「nが" + multiple + "の倍数である」は「nが" + divisor + "の倍数である」ための十分条件である", truth: true,
      explanation: multiple + "の倍数なら必ず" + divisor + "の倍数になるため、十分条件である。" },
    { name: "必要条件", statement: "「nが" + multiple + "の倍数である」は「nが" + divisor + "の倍数である」ための必要条件である", truth: false,
      explanation: divisor + "の倍数でも" + multiple + "の倍数とは限らないため、必要条件ではない。" },
    { name: "必要十分条件", statement: "「nが" + multiple + "の倍数である」は「nが" + divisor + "の倍数である」ための必要十分条件である", truth: false,
      explanation: "十分条件ではあるが、必要条件ではないため、必要十分条件ではない。" }
  ];
  const selected = variants[propositionType];
  return {
    prompt: propositionType >= 4
      ? "P：nが" + multiple + "の倍数である、Q：nが" + divisor + "の倍数である。\n次の記述は正しいか。\n" + selected.statement
      : "命題「" + base + "」について、次の命題は真か偽か。\n" +
        selected.name + "：「" + selected.statement + "」",
    answers: [selected.truth ? "真" : "偽"], answerType: "truth",
    explanation: selected.explanation,
    unit: propositionType >= 4
      ? "集合と命題｜必要十分条件"
      : "集合と命題｜命題の逆・裏・対偶",
    type: "proposition-" + selected.name
  };
}

function mathBuildQuestion(difficulty, index, unit) {
  return unit === "math1-sets"
    ? mathBuildSetQuestion(difficulty, index)
    : mathBuildExpressionQuestion(difficulty, index);
}

function mathBuildExpressionQuestion(difficulty, index) {
  const types = difficulty === "basic"
    ? ["expand", "factor", "radical", "absolute", "inequality"]
    : ["expand", "factor", "radical", "absolute", "inequality", "quadratic"];
  const type = types[index % types.length];
  const level = difficulty;

  if (type === "expand") {
    let a, b, c, d;
    if (level === "basic") {
      a = 1; b = mathRandomInt(1, 5); c = 1; d = mathRandomInt(1, 5);
    } else if (level === "standard") {
      a = 1; b = mathRandomInt(-6, 6) || 2; c = 1; d = mathRandomInt(-6, 6) || -3;
    } else {
      a = mathRandomInt(2, 6); b = mathRandomInt(-12, 12) || 5;
      c = mathRandomInt(2, 6); d = mathRandomInt(-12, 12) || -4;
    }
    const A = a * c, B = a * d + b * c, C = b * d;
    const answer = mathFormatPolynomial(A, B, C);
    const signed = n => (n < 0 ? "- " : "+ ") + Math.abs(n);
    const leftFactor = (a === 1 ? "x" : a + "x") + " " + signed(b);
    const rightFactor = (c === 1 ? "x" : c + "x") + " " + signed(d);
    return {
      prompt: "次の式を展開せよ。\n(" + leftFactor + ")(" + rightFactor + ")",
      answers: [answer],
      explanation: "分配法則で各項を掛ける。\n" + A + "x² + (" + B + ")x + (" + C + ") = " + answer + "。",
      unit: "数と式｜展開・因数分解", type
    };
  }

  if (type === "factor") {
    let a, b, c, d;
    if (level === "basic") {
      a = 1; c = 1; b = mathRandomInt(1, 6); d = mathRandomInt(1, 6);
    } else if (level === "standard") {
      a = 1; c = 1; b = mathRandomInt(-6, 6) || 2; d = mathRandomInt(-6, 6) || -3;
    } else {
      a = mathRandomInt(2, 6); c = mathRandomInt(2, 5);
      b = mathRandomInt(-10, 10) || 3; d = mathRandomInt(-10, 10) || -4;
    }
    const A = a * c, B = a * d + b * c, C = b * d;
    const expression = mathFormatPolynomial(A, B, C);
    const makeFactor = (p, q) => "(" + (p === 1 ? "x" : p + "x") + (q < 0 ? "-" : "+") + Math.abs(q) + ")";
    const factor = makeFactor(a, b) + makeFactor(c, d);
    const reverseFactor = makeFactor(c, d) + makeFactor(a, b);
    return {
      prompt: "次の式を因数分解せよ。\n" + expression,
      answers: [factor, reverseFactor],
      explanation: "展開したときに " + expression + " となる2つの一次式を見つける。\n" + expression + " = " + factor + "。",
      unit: "数と式｜展開・因数分解", type
    };
  }

  if (type === "quadratic") {
    const firstRoot = mathRandomInt(-8, difficulty === "advanced" ? 12 : 8);
    let secondRoot = mathRandomInt(-8, difficulty === "advanced" ? 12 : 8);
    while (secondRoot === firstRoot) secondRoot = mathRandomInt(-8, difficulty === "advanced" ? 12 : 8);
    const a = difficulty === "advanced" ? mathRandomInt(2, 6) : 1;
    const b = -a * (firstRoot + secondRoot);
    const c = a * firstRoot * secondRoot;
    const expression = mathFormatPolynomial(a, b, c);
    const roots = [firstRoot, secondRoot].sort((left, right) => left - right);
    const answer = roots.join(",");
    const firstFactor = (a === 1 ? "x" : a + "x") +
      (firstRoot < 0 ? "+" + Math.abs(firstRoot) : firstRoot > 0 ? "-" + firstRoot : "");
    const secondFactor = "x" +
      (secondRoot < 0 ? "+" + Math.abs(secondRoot) : secondRoot > 0 ? "-" + secondRoot : "");
    const factor = "(" + firstFactor + ")(" + secondFactor + ")";
    return {
      prompt: "次の二次方程式を解け。\n" + expression + " = 0\n解は小さい順に2つ答えること。",
      answers: [answer, "x=" + answer],
      answerType: "roots",
      explanation: "左辺を因数分解すると、\n" + expression + " = " + factor +
        " = 0。\nよって x = " + roots[0] + ", " + roots[1] + "。",
      unit: "数と式｜二次方程式", type
    };
  }

  if (type === "radical") {
    const options = [2, 3, 5, 6, 7, 10, 11, 13];
    const inside = options[mathRandomInt(0, options.length - 1)];
    if (level === "advanced") {
      const firstOutside = mathRandomInt(2, 9);
      const secondOutside = mathRandomInt(2, 9);
      const firstRadicand = firstOutside * firstOutside * inside;
      const secondRadicand = secondOutside * secondOutside * inside;
      const coefficient = firstOutside + secondOutside;
      const answer = coefficient + "√" + inside;
      return {
        prompt: "次の式を簡単にせよ。\n√" + firstRadicand + " + √" + secondRadicand,
        answers: [answer, coefficient + "√(" + inside + ")", coefficient + "sqrt(" + inside + ")"],
        explanation: "それぞれの平方根から平方因子を取り出して同類項をまとめる。\n" +
          firstOutside + "√" + inside + " + " + secondOutside + "√" + inside + " = " + answer + "。",
        unit: "数と式｜実数・平方根", type
      };
    }
    const outside = mathRandomInt(2, level === "standard" ? 7 : 5);
    const radicand = outside * outside * inside;
    const answer = outside + "√" + inside;
    return {
      prompt: "次の平方根を簡単にせよ。\n√" + radicand,
      answers: [answer, outside + "√(" + inside + ")", outside + "sqrt(" + inside + ")"],
      explanation: "平方因子を取り出す。\n√" + radicand + " = √(" + outside + "²×" + inside + ") = " + answer + "。",
      unit: "数と式｜実数・平方根", type
    };
  }

  if (type === "absolute") {
    const center = mathRandomInt(-5, 5);
    const distance = mathRandomInt(1, level === "advanced" ? 10 : level === "standard" ? 7 : 5);
    const multiplier = level === "basic" ? 1 : mathRandomInt(2, 4);
    const offset = -multiplier * center;
    const left = mathFraction(-offset - distance, multiplier);
    const right = mathFraction(-offset + distance, multiplier);
    const expression = (multiplier === 1 ? "" : multiplier) + "x" +
      (offset < 0 ? "-" : "+") + Math.abs(offset);
    return {
      prompt: "方程式 |" + expression + "| = " + distance + " を解け。\n解は小さい順に2つ答えること。",
      answers: ["x=" + left + "," + right, left + "," + right],
      explanation: "絶対値の定義より " + expression + " = " + distance +
        " または " + expression + " = -" + distance + "。\nx = " + left + ", " + right + "。",
      unit: "数と式｜絶対値", type
    };
  }

  const coefficient = mathRandomInt(1, level === "advanced" ? 7 : level === "standard" ? 5 : 3);
  const solution = mathRandomInt(-6, 8);
  const constant = mathRandomInt(-8, 8);
  const rightSide = coefficient * solution + constant;
  const relation = Math.random() < 0.5 ? "<" : ">";
  const negative = level !== "basic" && Math.random() < (level === "advanced" ? 0.65 : 0.35);
  const actualCoefficient = negative ? -coefficient : coefficient;
  const actualRight = negative ? -rightSide : rightSide;
  const actualConstant = negative ? -constant : constant;
  const actualRelation = negative ? (relation === "<" ? ">" : "<") : relation;
  const term = (actualConstant >= 0 ? "+ " : "- ") + Math.abs(actualConstant);
  const coefficientText = actualCoefficient === 1 ? "x" :
    actualCoefficient === -1 ? "-x" : actualCoefficient + "x";
  const answer = "x" + relation + solution;
  return {
    prompt: "次の不等式を解け。\n" + coefficientText + " " + term + " " + actualRelation + " " + actualRight,
    answers: [answer],
    explanation: "両辺から定数項を移項し、x の係数で割る。\n係数が" +
      (actualCoefficient < 0 ? "負" : "正") + "なので、不等号の向き" +
      (actualCoefficient < 0 ? "を逆にして" : "は変えずに") + "、" + answer + "。",
    unit: "数と式｜一次不等式", type
  };
}

function mathNormalizeAnswer(value) {
  return String(value ?? "")
    .toLowerCase()
    .replace(/[\s　]/g, "")
    .replace(/[０-９]/g, char => String.fromCharCode(char.charCodeAt(0) - 0xFEE0))
    .replace(/ｘ/g, "x")
    .replace(/×/g, "*")
    .replace(/[＋]/g, "+")
    .replace(/[－−]/g, "-")
    .replace(/[＝]/g, "=")
    .replace(/[、，]/g, ",")
    .replace(/²/g, "^2")
    .replace(/√\(/g, "sqrt(")
    .replace(/√/g, "sqrt")
    .replace(/\*/g, "")
    .replace(/^x=/, "");
}

function mathParsePolynomial(value) {
  const source = mathNormalizeAnswer(value).replace(/=/g, "");
  if (!source || /[^0-9x^+./-]/.test(source)) return null;

  const coefficients = [0, 0, 0];
  const tokenPattern = /([+-]?)(?:(\d+(?:\/\d+)?)?\*?x(?:\^([0-2]))?|(\d+(?:\/\d+)?))/gy;
  let position = 0;

  while (position < source.length) {
    tokenPattern.lastIndex = position;
    const match = tokenPattern.exec(source);
    if (!match || match[0].length === 0) return null;
    const sign = match[1] === "-" ? -1 : 1;
    if (match[4] !== undefined) {
      const parts = match[4].split("/");
      const number = parts.length === 2 ? Number(parts[0]) / Number(parts[1]) : Number(parts[0]);
      coefficients[2] += sign * number;
    } else {
      const parts = (match[2] || "1").split("/");
      const coefficient = parts.length === 2 ? Number(parts[0]) / Number(parts[1]) : Number(parts[0]);
      const power = match[3] === undefined ? 1 : Number(match[3]);
      coefficients[2 - power] += sign * coefficient;
    }
    position = tokenPattern.lastIndex;
  }

  if (coefficients.some(number => !Number.isFinite(number))) return null;
  return coefficients.map(number => Math.round(number * 1e8) / 1e8);
}

function mathParseSetAnswer(value) {
  const source = String(value ?? "").trim()
    .replace(/[０-９]/g, character =>
      String.fromCharCode(character.charCodeAt(0) - 0xFEE0)
    )
    .replace(/[{}［］\[\]（）()]/g, "")
    .replace(/[、，]/g, ",")
    .replace(/\s/g, "");
  if (["∅", "空集合", ""].includes(source)) return [];
  if (!/^-?\d+(?:,-?\d+)*$/.test(source)) return null;
  const values = source.split(",").map(Number);
  if (values.some(value => !Number.isSafeInteger(value))) return null;
  return [...new Set(values)].sort((a, b) => a - b);
}

function mathParseRootAnswer(value) {
  const source = String(value ?? "")
    .replace(/[０-９]/g, character =>
      String.fromCharCode(character.charCodeAt(0) - 0xFEE0)
    )
    .replace(/[\s　]/g, "")
    .replace(/[、，]/g, ",")
    .replace(/x=/gi, "");
  if (!/^-?\d+,-?\d+$/.test(source)) return null;
  const roots = source.split(",").map(Number);
  if (roots.some(root => !Number.isSafeInteger(root))) return null;
  return roots.sort((left, right) => left - right);
}

function mathNormalizeTruth(value) {
  const source = String(value ?? "").trim().toLowerCase();
  if (["真", "true", "○", "〇", "正しい", "yes"].includes(source)) return "true";
  if (["偽", "false", "×", "誤り", "no"].includes(source)) return "false";
  return source;
}

function mathIsCorrect(input, acceptedAnswers, question = null) {
  const normalized = mathNormalizeAnswer(input);
  if (!normalized) return false;

  if (question?.answerType === "set") {
    const actual = mathParseSetAnswer(input);
    if (!actual) return false;
    return acceptedAnswers.some(answer => {
      const expected = mathParseSetAnswer(answer);
      return expected && actual.length === expected.length &&
        actual.every((value, index) => value === expected[index]);
    });
  }

  if (question?.answerType === "roots") {
    const actual = mathParseRootAnswer(input);
    if (!actual) return false;
    return acceptedAnswers.some(answer => {
      const expected = mathParseRootAnswer(answer);
      return expected && actual[0] === expected[0] && actual[1] === expected[1];
    });
  }

  if (question?.answerType === "truth") {
    return acceptedAnswers.some(answer =>
      mathNormalizeTruth(input) === mathNormalizeTruth(answer)
    );
  }

  if (acceptedAnswers.some(answer => normalized === mathNormalizeAnswer(answer))) return true;

  const inputPolynomial = mathParsePolynomial(input);
  if (!inputPolynomial) return false;
  return acceptedAnswers.some(answer => {
    const expected = mathParsePolynomial(answer);
    return expected && inputPolynomial.every((value, index) =>
      Math.abs(value - expected[index]) < 1e-8
    );
  });
}

function startMathExercise() {
  const selectedUnits = [...document.querySelectorAll('input[name="math-unit"]:checked')]
    .map(input => input.value);
  const count = Number(document.getElementById("math-question-count").value);
  const difficulties = [...document.querySelectorAll('input[name="math-difficulty"]:checked')]
    .map(input => input.value);
  const mode = document.querySelector('input[name="math-exercise-mode"]:checked')?.value;

  if (selectedUnits.length === 0) {
    alert("数学の単元を1つ以上選択してください。");
    return;
  }
  if (!Number.isInteger(count) || count < 1 || count > 100) {
    alert("出題数は1〜100問で設定してください。");
    return;
  }
  if (difficulties.length === 0) {
    alert("難易度を1つ以上選択してください。");
    return;
  }
  if (selectedUnits.some(unit => !["math1-expression", "math1-sets"].includes(unit))) {
    alert("選択された単元には、まだ対応していません。");
    return;
  }

  const difficultyOrder = ["basic", "standard", "advanced"];
  const orderedDifficulties = difficultyOrder.filter(level => difficulties.includes(level));
  const baseCount = Math.floor(count / orderedDifficulties.length);
  const remainder = count % orderedDifficulties.length;

  mathLastSettings = { selectedUnits, count, difficulties: orderedDifficulties, mode };
  mathReviewMode = false;
  mathCurrentQuestions = [];

  orderedDifficulties.forEach((difficulty, difficultyIndex) => {
    const questionsForLevel = baseCount + (difficultyIndex < remainder ? 1 : 0);
    for (let localIndex = 0; localIndex < questionsForLevel; localIndex++) {
      const unitIndex = mode === "unit"
        ? Math.min(
            selectedUnits.length - 1,
            Math.floor(localIndex * selectedUnits.length / Math.max(1, questionsForLevel))
          )
        : localIndex % selectedUnits.length;
      const question = mathBuildQuestion(difficulty, localIndex, selectedUnits[unitIndex]);
      mathCurrentQuestions.push({
        ...question,
        difficulty,
        userAnswer: "",
        result: null
      });
    }
  });

  renderMathQuestions();
}

function createMathReviewItem(question, index = 0) {
  return {
    id: `math:${encodeURIComponent(question.prompt)}`,
    type: "math",
    prompt: question.prompt,
    answer: question.answers[0],
    answers: [...question.answers],
    answerType: question.answerType || "expression",
    explanation: question.explanation,
    subject: "数学",
    category: question.unit?.startsWith("集合と命題")
      ? "数ⅠA・集合と命題"
      : "数ⅠA・数と式",
    unit: question.unit,
    difficulty: question.difficulty,
    questionNumber: index + 1
  };
}

function startSavedMathReview(item) {
  const savedAnswers = Array.isArray(item.answers) && item.answers.length
    ? item.answers
    : [item.answer];

  mathLastSettings = null;
  mathReviewMode = true;
  mathCurrentQuestions = [{
    prompt: item.prompt,
    answers: savedAnswers,
    answerType: item.answerType || "expression",
    explanation: item.explanation || "保存時の解説はありません。",
    unit: item.unit || "数と式｜復習問題",
    difficulty: item.difficulty || "basic",
    type: "review",
    userAnswer: "",
    result: null
  }];

  renderMathQuestions();
  document.getElementById("math-exercise-description").textContent =
    "復習リストから選んだ問題｜解き直し";
}

function renderMathQuestions() {
  const list = document.getElementById("math-question-list");
  list.replaceChildren();

  mathCurrentQuestions.forEach((question, index) => {
    const card = document.createElement("article");
    card.className = "math-question-card";

    const heading = document.createElement("div");
    heading.className = "math-question-heading";
    const number = document.createElement("strong");
    number.textContent = `問 ${index + 1}`;
    const meta = document.createElement("span");
    const difficultyLabels = { basic: "基礎", standard: "標準", advanced: "発展" };
    meta.textContent = `${difficultyLabels[question.difficulty]}｜${question.unit.split("｜")[1]}`;
    heading.append(number, meta);

    const prompt = document.createElement("p");
    prompt.className = "math-question-prompt";
    setMathText(prompt, question.prompt);

    const label = document.createElement("label");
    label.className = "math-answer-label";
    label.textContent = "解答";
    const input = document.createElement("input");
    input.type = "text";
    input.name = `math-answer-${index}`;
    input.autocomplete = "off";
    input.placeholder = "答えを入力";
    input.dataset.index = String(index);
    input.setAttribute("aria-label", `問${index + 1}の解答`);
    label.appendChild(input);

    card.append(heading, prompt, label);
    list.appendChild(card);
  });

  document.getElementById("math-result-area").hidden = true;
  document.getElementById("math-answer-form").hidden = false;
  const unitTitles = [...new Set(mathCurrentQuestions.map(question =>
    question.unit.startsWith("集合と命題") ? "集合と命題" : "数と式"
  ))];
  document.getElementById("math-exercise-title").textContent =
    "数ⅠA｜" + unitTitles.join("・");
  document.getElementById("math-exercise-description").textContent =
    mathReviewMode
      ? "復習リストから選んだ問題｜解き直し"
      : `${mathCurrentQuestions.length}問｜すべて解答してからまとめて採点`;
  document.getElementById("math-retry-button").hidden = mathReviewMode;
  mathStartedAt = Date.now();
  document.getElementById("math-elapsed-time").textContent = "解答中";
  showView("math-exercise-view");
}

async function submitMathAnswers(event) {
  event.preventDefault();
  if (!mathCurrentQuestions.length) return;

  const inputs = [...document.querySelectorAll("#math-question-list input")];
  let correctCount = 0;
  let unansweredCount = 0;

  mathCurrentQuestions.forEach((question, index) => {
    const input = inputs[index];
    question.userAnswer = input.value.trim();
    if (!question.userAnswer) {
      question.result = "unanswered";
      unansweredCount++;
    } else if (mathIsCorrect(question.userAnswer, question.answers, question)) {
      question.result = "correct";
      correctCount++;
    } else {
      question.result = "incorrect";
    }
  });

  // 不正解・未回答の問題を復習リストへ自動保存
  try {
    await Promise.all(
      mathCurrentQuestions
        .map((question, index) => ({ question, index }))
        .filter(({ question }) => question.result !== "correct")
        .map(({ question, index }) =>
          saveReviewItem(createMathReviewItem(question, index), "auto")
        )
    );
  } catch (error) {
    console.error("数学の復習問題を自動保存できませんでした。", error);
  }

  const elapsedSeconds = Math.max(1, Math.floor((Date.now() - mathStartedAt) / 1000));
  const incorrectCount = mathCurrentQuestions.length - correctCount - unansweredCount;
  const endedAt = new Date().toISOString();

  const unitNames = [...new Set(mathCurrentQuestions.map(question =>
    question.unit.startsWith("集合と命題") ? "集合と命題" : "数と式"
  ))];
  const session = {
    startedAt: new Date(mathStartedAt).toISOString(),
    endedAt,
    material: "数学",
    materialId: "builtin-math",
    subject: "数学",
    category: "数ⅠA・" + unitNames.join("・"),
    units: unitNames,
    answeringDurationSeconds: elapsedSeconds,
    durationSeconds: elapsedSeconds,
    status: "completed",
    questionCount: mathCurrentQuestions.length,
    correctCount,
    incorrectCount,
    timeoutCount: unansweredCount,
    questions: mathCurrentQuestions.map((question, index) => ({
      id: `math-${Date.now()}-${index}`,
      word: question.prompt,
      meaning: question.answers[0],
      unit: question.unit,
      result: question.result === "unanswered" ? "timeout" : question.result,
      userAnswer: question.userAnswer,
      difficulty: question.difficulty
    }))
  };

  try {
    await dbReady;
    await addSession(session);
  } catch (error) {
    console.error("数学の学習履歴を保存できませんでした。", error);
    alert("採点は完了しましたが、学習履歴を保存できませんでした。");
  }

  displayMathResults(correctCount, unansweredCount, elapsedSeconds);
}

function displayMathResults(correctCount, unansweredCount, elapsedSeconds) {
  const form = document.getElementById("math-answer-form");
  form.hidden = true;
  const area = document.getElementById("math-result-area");
  area.hidden = false;

  const total = mathCurrentQuestions.length;
  const percent = Math.round(correctCount / total * 100);
  document.getElementById("math-result-score").textContent =
    `${correctCount} / ${total}問正解（正答率 ${percent}%）`;
  document.getElementById("math-result-time").textContent =
    `解答時間：${Math.floor(elapsedSeconds / 60)}分${elapsedSeconds % 60}秒｜未回答：${unansweredCount}問`;
  document.getElementById("math-elapsed-time").textContent = "採点完了";

  const list = document.getElementById("math-result-list");
  list.replaceChildren();

  mathCurrentQuestions.forEach((question, index) => {
    const card = document.createElement("article");
    card.className = `math-result-card ${question.result}`;

    const title = document.createElement("h3");
    title.textContent = `問 ${index + 1}｜${question.result === "correct" ? "正解" : question.result === "unanswered" ? "未回答" : "不正解"}`;

    const prompt = document.createElement("p");
    setMathText(prompt, question.prompt);

    const user = document.createElement("p");
    setMathText(user, `あなたの解答：${question.userAnswer || "（未回答）"}`);

    const answer = document.createElement("p");
    setMathText(answer, `解答例：${question.answers[0]}`);

    const explanation = document.createElement("p");
    setMathText(explanation, `解説：${question.explanation}`);

    const bookmark = document.createElement("button");
    bookmark.type = "button";
    bookmark.className = "review-bookmark-button";
    initializeReviewButton(
      bookmark,
      createMathReviewItem(question, index)
    );

    card.append(title, prompt, user, answer, explanation, bookmark);
    list.appendChild(card);
  });

  area.scrollIntoView({ behavior: "smooth", block: "start" });
}

function exitMathExercise() {
  if (document.getElementById("math-answer-form").hidden) {
    showView("instant-settings-view");
    return;
  }
  if (confirm("演習を中断して設定画面に戻りますか？今回の結果は保存されません。")) {
    showView("instant-settings-view");
  }
}

document.getElementById("math-answer-form")
  .addEventListener("submit", submitMathAnswers);
document.getElementById("math-exit-button")
  .addEventListener("click", exitMathExercise);
document.getElementById("math-back-settings-button")
  .addEventListener("click", () => showView("instant-settings-view"));
document.getElementById("math-retry-button")
  .addEventListener("click", () => {
    if (mathLastSettings) startMathExercise();
  });
