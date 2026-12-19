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


// ===================================
// 数学Ⅱ：複素数と方程式（初期実装）
// ===================================

function mathBuildMath2ComplexEquationsQuestion(difficulty, index, mode) {
  const level = difficulty === "basic" ? 0 : difficulty === "standard" ? 1 : 2;
  const types = level === 0
    ? ["complex-real", "discriminant", "root-sum", "remainder"]
    : ["complex-real", "complex-imaginary", "discriminant", "root-sum", "root-product", "remainder", "factor-theorem", "cubic-roots"];
  const type = types[index % types.length];
  const r = mathRandomInt;

  if (type === "complex-real" || type === "complex-imaginary") {
    const a = r(-5, 5), b = r(-5, 5), c = r(-5, 5), d = r(-5, 5);
    const answer = type === "complex-real" ? a * c - b * d : a * d + b * c;
    return {
      prompt: "(" + a + (b < 0 ? " − " + Math.abs(b) : " + " + b) + "i)(" +
        c + (d < 0 ? " − " + Math.abs(d) : " + " + d) + "i) の " +
        (type === "complex-real" ? "実部" : "虚部") + "を求めよ。",
      answers: [String(answer)],
      explanation: "(a+bi)(c+di) = (ac−bd) + (ad+bc)i より、" +
        (type === "complex-real" ? "実部" : "虚部") + "は " + answer + "。",
      unit: "複素数と方程式｜複素数",
      type,
      mixedEligible: true
    };
  }

  if (type === "discriminant") {
    const a = r(1, 4), x1 = r(-5, 5), x2 = r(-5, 5);
    const b = -a * (x1 + x2);
    const c = a * x1 * x2;
    const discriminant = b * b - 4 * a * c;
    return {
      prompt: a + "x²" + (b < 0 ? " − " + Math.abs(b) + "x" : " + " + b + "x") +
        (c < 0 ? " − " + Math.abs(c) : " + " + c) +
        " = 0 の判別式 D の値を求めよ。",
      answers: [String(discriminant)],
      explanation: "D = b² − 4ac = (" + b + ")² − 4×" + a + "×" + c +
        " = " + discriminant + "。",
      unit: "複素数と方程式｜2次方程式の解と判別式",
      type,
      mixedEligible: true
    };
  }

  if (type === "root-sum" || type === "root-product") {
    const x1 = r(-6, 6), x2 = r(-6, 6);
    const sum = x1 + x2, product = x1 * x2;
    const b = -sum, c = product;
    const answer = type === "root-sum" ? sum : product;
    return {
      prompt: "2次方程式 x²" + (b < 0 ? " − " + Math.abs(b) + "x" : " + " + b + "x") +
        (c < 0 ? " − " + Math.abs(c) : " + " + c) +
        " = 0 の2つの解について、" + (type === "root-sum" ? "和" : "積") + "を求めよ。",
      answers: [String(answer)],
      explanation: "解と係数の関係より、解の和は −b/a = " + sum +
        "、積は c/a = " + product + "。",
      unit: "複素数と方程式｜解と係数の関係",
      type,
      mixedEligible: true
    };
  }

  if (type === "remainder") {
    const a = r(-4, 4), b = r(-4, 4), c = r(-4, 4), d = r(-5, 5);
    const answer = a * a * a + b * a * a + c * a + d;
    return {
      prompt: "P(x) = x³" + (b < 0 ? " − " + Math.abs(b) + "x²" : " + " + b + "x²") +
        (c < 0 ? " − " + Math.abs(c) + "x" : " + " + c + "x") +
        (d < 0 ? " − " + Math.abs(d) : " + " + d) +
        " を x − " + a + " で割ったときの余りを求めよ。",
      answers: [String(answer)],
      explanation: "剰余の定理より余りは P(" + a + ")。代入して計算すると " + answer + "。",
      unit: "複素数と方程式｜余剰の定理と因数分解",
      type,
      mixedEligible: true
    };
  }

  if (type === "factor-theorem") {
    const a = r(-4, 4), b = r(-5, 5);
    const k = -a * a - b * a;
    return {
      prompt: "多項式 P(x) = x²" + (b < 0 ? " − " + Math.abs(b) + "x" : " + " + b + "x") +
        " + k が x − (" + a + ") で割り切れるとき、定数 k を求めよ。",
      answers: [String(k)],
      explanation: "因数定理より P(" + a + ") = 0。よって " + a + "²" +
        (b < 0 ? " − " + Math.abs(b) + "×" + a : " + " + b + "×" + a) +
        " + k = 0 から k = " + k + "。",
      unit: "複素数と方程式｜余剰の定理と因数分解",
      type,
      mixedEligible: true
    };
  }

  const roots = [r(-4, 4), r(-4, 4), r(-4, 4)];
  const answer = roots[0] + roots[1] + roots[2];
  return {
    prompt: "3次方程式 (x − (" + roots[0] + "))(x − (" + roots[1] + "))(x − (" +
      roots[2] + ")) = 0 の3つの解の和を求めよ。",
    answers: [String(answer)],
    explanation: "それぞれの因数から解は " + roots.join("、") +
      "。したがって解の和は " + answer + "。",
    unit: "複素数と方程式｜高次方程式",
    type: "cubic-roots",
    mixedEligible: true
  };
}

// ===================================
// 数学Ⅱ：図形と方程式（初期実装）
// 数値で短時間採点できる基本計算を収録。
// ===================================

function mathBuildMath2CoordinateGeometryQuestion(difficulty, index, mode) {
  const level = difficulty === 'basic' ? 0 : difficulty === 'standard' ? 1 : 2;
  const types = level === 0
    ? ['distance-squared', 'midpoint-x', 'midpoint-y', 'slope', 'circle-radius-squared']
    : ['distance-squared', 'midpoint-x', 'midpoint-y', 'slope', 'line-y-intercept', 'line-x-intercept', 'circle-radius-squared', 'point-line-distance-numerator'];
  const type = types[index % types.length];
  const r = mathRandomInt;

  if (type === 'distance-squared') {
    const x1 = r(-5, 5), y1 = r(-5, 5);
    const dx = r(1, 5) * (r(0, 1) ? 1 : -1);
    const dy = r(1, 5) * (r(0, 1) ? 1 : -1);
    const x2 = x1 + dx, y2 = y1 + dy;
    const answer = dx * dx + dy * dy;
    return { prompt: '2点 A(' + x1 + ', ' + y1 + ')、B(' + x2 + ', ' + y2 + ') 間の距離の2乗を求めよ。', answers: [String(answer)], explanation: '距離の2乗は (' + x2 + '−' + x1 + ')² + (' + y2 + '−' + y1 + ')² = ' + answer + '。', unit: '図形と方程式｜平面上の点', type, mixedEligible: true };
  }

  if (type === 'midpoint-x' || type === 'midpoint-y') {
    const x1 = r(-8, 8), y1 = r(-8, 8), x2 = r(-8, 8), y2 = r(-8, 8);
    const sum = type === 'midpoint-x' ? x1 + x2 : y1 + y2;
    const answer = sum / 2;
    return { prompt: '2点 A(' + x1 + ', ' + y1 + ')、B(' + x2 + ', ' + y2 + ') の中点の' + (type === 'midpoint-x' ? 'x座標' : 'y座標') + 'を求めよ。', answers: [String(answer)], explanation: '中点の座標は各座標の平均。' + sum + ' ÷ 2 = ' + answer + '。', unit: '図形と方程式｜平面上の点', type, mixedEligible: true };
  }

  if (type === 'slope') {
    let x1 = r(-6, 6), x2 = r(-6, 6);
    while (x1 === x2) x2 = r(-6, 6);
    const y1 = r(-6, 6), y2 = y1 + (x2 - x1) * r(-4, 4);
    const answer = (y2 - y1) / (x2 - x1);
    return { prompt: '2点 A(' + x1 + ', ' + y1 + ')、B(' + x2 + ', ' + y2 + ') を通る直線の傾きを求めよ。', answers: [String(answer)], explanation: '傾きは (' + y2 + '−' + y1 + ') ÷ (' + x2 + '−' + x1 + ') = ' + answer + '。', unit: '図形と方程式｜直線の方程式', type, mixedEligible: true };
  }

  if (type === 'line-y-intercept' || type === 'line-x-intercept') {
    const a = r(1, 5), b = r(-6, 6), c = r(-8, 8);
    const answer = type === 'line-y-intercept' ? -c / b : -c / a;
    if (!Number.isFinite(answer)) return mathBuildMath2CoordinateGeometryQuestion(difficulty, index + 1, mode);
    return { prompt: '直線 ' + a + 'x' + (b < 0 ? ' − ' + Math.abs(b) : ' + ' + b) + 'y' + (c < 0 ? ' − ' + Math.abs(c) : ' + ' + c) + ' = 0 の' + (type === 'line-y-intercept' ? 'y切片' : 'x切片') + 'を求めよ。', answers: [String(answer)], explanation: (type === 'line-y-intercept' ? 'x=0' : 'y=0') + ' を代入して解くと ' + answer + '。', unit: '図形と方程式｜直線の方程式', type, mixedEligible: true };
  }

  if (type === 'circle-radius-squared') {
    const h = r(-5, 5), k = r(-5, 5), radius = r(1, 6);
    const answer = radius * radius;
    return { prompt: '円 (x' + (h < 0 ? ' + ' + Math.abs(h) : ' − ' + h) + ')² + (y' + (k < 0 ? ' + ' + Math.abs(k) : ' − ' + k) + ')² = ' + answer + ' の半径の2乗を求めよ。', answers: [String(answer)], explanation: '円の標準形では右辺が半径の2乗なので ' + answer + '。', unit: '図形と方程式｜円の方程式', type, mixedEligible: true };
  }

  const a = r(1, 5), b = r(-5, 5), c = r(-5, 5), x = r(-4, 4), y = r(-4, 4);
  const numerator = a * x + b * y + c;
  const answer = numerator * numerator;
  return { prompt: '点 (' + x + ', ' + y + ') と直線 ' + a + 'x' + (b < 0 ? ' − ' + Math.abs(b) : ' + ' + b) + 'y' + (c < 0 ? ' − ' + Math.abs(c) : ' + ' + c) + ' = 0 について、点と直線の距離の公式の分子 (ax₁+by₁+c) の2乗を求めよ。', answers: [String(answer)], explanation: '分子は (' + a + '×' + x + ' + ' + b + '×' + y + ' + ' + c + ')² = ' + answer + '。', unit: '図形と方程式｜円と直線', type: 'point-line-distance-numerator', mixedEligible: true };
}

// ===================================
// 数学Ⅱ：三角関数（初期実装）
// 正確な整数で採点できる短問を中心に収録。
// ===================================

function mathBuildMath2TrigonometryQuestion(difficulty, index, mode) {
  const level = difficulty === "basic" ? 0 : difficulty === "standard" ? 1 : 2;
  const types = level === 0
    ? ["sin-cardinal", "cos-cardinal", "period", "amplitude"]
    : ["sin-cardinal", "cos-cardinal", "tan-cardinal", "period", "amplitude", "coterminal-angle", "addition-formula"];
  const type = types[index % types.length];
  const r = mathRandomInt;

  if (type === "sin-cardinal" || type === "cos-cardinal") {
    const angles = [0, 90, 180, 270, 360];
    const angle = angles[r(0, angles.length - 1)];
    const values = type === "sin-cardinal"
      ? [0, 1, 0, -1, 0]
      : [1, 0, -1, 0, 1];
    const answer = values[angles.indexOf(angle)];
    const fn = type === "sin-cardinal" ? "sin" : "cos";
    return {
      prompt: fn + angle + "° の値を求めよ。",
      answers: [String(answer)],
      explanation: "単位円より " + fn + angle + "° = " + answer + "。",
      unit: "三角関数｜一般角と三角関数",
      type,
      mixedEligible: true
    };
  }

  if (type === "tan-cardinal") {
    const angles = [0, 45, 135, 180, 225, 315];
    const angle = angles[r(0, angles.length - 1)];
    const values = [0, 1, -1, 0, 1, -1];
    const answer = values[angles.indexOf(angle)];
    return {
      prompt: "tan" + angle + "° の値を求めよ。",
      answers: [String(answer)],
      explanation: "tanθ = sinθ/cosθ より、tan" + angle + "° = " + answer + "。",
      unit: "三角関数｜一般角と三角関数",
      type,
      mixedEligible: true
    };
  }

  if (type === "addition-formula") {
    const a = r(0, 3) * 90;
    const b = r(0, 3) * 90;
    const angle = (a + b) % 360;
    const values = [0, 1, 0, -1];
    const answer = values[angle / 90];
    return {
      prompt: "加法定理を利用して sin(" + a + "° + " + b + "°) の値を求めよ。",
      answers: [String(answer)],
      explanation: "sin(α+β) = sinαcosβ + cosαsinβ。与えられた角を代入すると sin" + angle + "° = " + answer + "。",
      unit: "三角関数｜加法定理",
      type,
      mixedEligible: true
    };
  }

  if (type === "period") {
    const k = r(1, level === 0 ? 4 : 6);
    const answer = 360 / k;
    return {
      prompt: "y = sin(" + k + "x) の周期を度数法で求めよ。",
      answers: [String(answer)],
      explanation: "sin(kx) の周期は 360°/k。したがって 360°/" + k + " = " + answer + "°。",
      unit: "三角関数｜三角関数のグラフと応用",
      type,
      mixedEligible: true
    };
  }

  if (type === "amplitude") {
    const coefficient = r(-5, 5) || 1;
    const answer = Math.abs(coefficient);
    return {
      prompt: "y = " + coefficient + "sin x の振幅を求めよ。",
      answers: [String(answer)],
      explanation: "y = a sin x の振幅は |a|。よって |" + coefficient + "| = " + answer + "。",
      unit: "三角関数｜三角関数のグラフと応用",
      type,
      mixedEligible: true
    };
  }

  const angle = r(-8, 8) * 90 + r(-1, 1) * 30;
  const answer = ((angle % 360) + 360) % 360;
  return {
    prompt: angle + "° と同じ終辺をもつ、0°以上360°未満の角を求めよ。",
    answers: [String(answer)],
    explanation: "360°を足し引きして範囲に直すと " + answer + "°。",
    unit: "三角関数｜一般角と三角関数",
    type,
    mixedEligible: true
  };
}

// ===================================
// 数学Ⅱ：指数関数と対数関数（初期実装）
// 整数で一意に採点できる短問を中心に収録。
// ===================================

function mathBuildMath2ExponentialLogarithmsQuestion(difficulty, index, mode) {
  const level = difficulty === "basic" ? 0 : difficulty === "standard" ? 1 : 2;
  const types = level === 0
    ? ["power-value", "power-product", "log-basic", "log-value"]
    : ["power-value", "power-product", "power-quotient", "power-power", "exponential-equation", "log-basic", "log-value", "log-product", "log-quotient", "log-power"];
  const type = types[index % types.length];
  const r = mathRandomInt;
  const base = [2, 3, 5][r(0, 2)];

  if (type === "power-value") {
    const exponent = r(2, level === 0 ? 4 : 5);
    const answer = Math.pow(base, exponent);
    return {
      prompt: base + " の " + exponent + " 乗の値を求めよ。",
      answers: [String(answer)],
      explanation: base + "^" + exponent + " = " + answer + "。",
      unit: "指数関数と対数関数｜指数法則",
      type,
      mixedEligible: true
    };
  }

  if (type === "power-product") {
    const m = r(1, 4), n = r(1, 4);
    const exponent = m + n;
    const answer = Math.pow(base, exponent);
    return {
      prompt: base + "^" + m + " × " + base + "^" + n + " の値を求めよ。",
      answers: [String(answer)],
      explanation: "底が同じ累乗の積では指数を足す。 " + base + "^(" + m + "+" + n + ") = " + base + "^" + exponent + " = " + answer + "。",
      unit: "指数関数と対数関数｜指数法則",
      type,
      mixedEligible: true
    };
  }

  if (type === "power-quotient") {
    const n = r(1, 3), m = n + r(1, 3);
    const exponent = m - n;
    const answer = Math.pow(base, exponent);
    return {
      prompt: base + "^" + m + " ÷ " + base + "^" + n + " の値を求めよ。",
      answers: [String(answer)],
      explanation: "底が同じ累乗の商では指数を引く。 " + base + "^(" + m + "−" + n + ") = " + base + "^" + exponent + " = " + answer + "。",
      unit: "指数関数と対数関数｜指数法則",
      type,
      mixedEligible: true
    };
  }

  if (type === "power-power") {
    const m = r(2, 3), n = r(2, 3);
    const exponent = m * n;
    const answer = Math.pow(base, exponent);
    return {
      prompt: "(" + base + "^" + m + ")^" + n + " の値を求めよ。",
      answers: [String(answer)],
      explanation: "累乗の累乗では指数を掛ける。 " + base + "^(" + m + "×" + n + ") = " + base + "^" + exponent + " = " + answer + "。",
      unit: "指数関数と対数関数｜指数法則",
      type,
      mixedEligible: true
    };
  }

  if (type === "exponential-equation") {
    const exponent = r(2, 5);
    const value = Math.pow(base, exponent);
    return {
      prompt: base + "^x = " + value + " を満たす x の値を求めよ。",
      answers: [String(exponent)],
      explanation: base + "^" + exponent + " = " + value + " なので x = " + exponent + "。",
      unit: "指数関数と対数関数｜指数方程式",
      type,
      mixedEligible: true
    };
  }

  if (type === "log-basic") {
    const exponent = r(1, 5);
    const value = Math.pow(base, exponent);
    return {
      prompt: "log_" + base + "(" + value + ") の値を求めよ。",
      answers: [String(exponent)],
      explanation: base + "^" + exponent + " = " + value + " より、log_" + base + "(" + value + ") = " + exponent + "。",
      unit: "指数関数と対数関数｜対数の定義",
      type,
      mixedEligible: true
    };
  }

  if (type === "log-value") {
    const exponent = r(1, 4);
    const value = Math.pow(base, exponent);
    return {
      prompt: "log_" + base + "(" + value + ") を計算せよ。",
      answers: [String(exponent)],
      explanation: "対数の定義より、" + base + "^" + exponent + " = " + value + " なので答えは " + exponent + "。",
      unit: "指数関数と対数関数｜対数の定義",
      type,
      mixedEligible: true
    };
  }

  if (type === "log-product" || type === "log-quotient") {
    const m = r(1, 4), n = r(1, 4);
    const exponent = type === "log-product" ? m + n : m - n;
    const symbol = type === "log-product" ? " + " : " − ";
    const answer = exponent;
    return {
      prompt: "log_" + base + "(" + Math.pow(base, m) + ")" + symbol + "log_" + base + "(" + Math.pow(base, n) + ") の値を求めよ。",
      answers: [String(answer)],
      explanation: type === "log-product"
        ? "log_a M + log_a N = log_a(MN) より、" + m + " + " + n + " = " + answer + "。"
        : "log_a M − log_a N = log_a(M/N) より、" + m + " − " + n + " = " + answer + "。",
      unit: "指数関数と対数関数｜対数の性質",
      type,
      mixedEligible: true
    };
  }

  const exponent = r(2, 4);
  const value = Math.pow(base, exponent);
  return {
    prompt: "log_" + base + "(" + value + ") を求めよ。",
    answers: [String(exponent)],
    explanation: base + "^" + exponent + " = " + value + " より、対数の値は " + exponent + "。",
    unit: "指数関数と対数関数｜対数の性質",
    type: "log-power",
    mixedEligible: true
  };
}

// ===================================
// 数学Ⅱ：微分法と積分法（初期実装）
// 整数で採点できる短時間の計算問題を中心に収録。
// ===================================

function mathBuildMath2DifferentiationIntegrationQuestion(difficulty, index, mode) {
  const level = difficulty === "basic" ? 0 : difficulty === "standard" ? 1 : 2;
  const basicTypes = ["power-derivative-value", "quadratic-derivative-value", "tangent-slope", "indefinite-integral-coefficient"];
  const standardTypes = [
    "power-derivative-value", "quadratic-derivative-value", "tangent-slope",
    "stationary-point", "indefinite-integral-coefficient", "definite-integral-linear",
    "definite-integral-quadratic"
  ];
  const advancedTypes = [
    "quadratic-derivative-value", "tangent-slope", "stationary-point",
    "indefinite-integral-coefficient", "definite-integral-linear",
    "definite-integral-quadratic", "cubic-derivative-value"
  ];
  const types = level === 0 ? basicTypes : level === 1 ? standardTypes : advancedTypes;
  const type = types[index % types.length];
  const r = mathRandomInt;

  if (type === "power-derivative-value") {
    const n = r(2, 5), a = r(1, 4);
    const answer = n * Math.pow(a, n - 1);
    return {
      prompt: "関数 f(x) = x^" + n + " について、f'(" + a + ") の値を求めよ。",
      answers: [String(answer)],
      explanation: "f'(x) = " + n + "x^" + (n - 1) + " より、f'(" + a + ") = " + n + "×" + a + "^" + (n - 1) + " = " + answer + "。",
      unit: "微分法と積分法｜導関数と微分係数",
      type,
      mixedEligible: true
    };
  }

  if (type === "quadratic-derivative-value" || type === "tangent-slope") {
    const a = r(1, 4), b = r(-4, 4), c = r(-5, 5), x = r(-2, 3);
    const answer = 2 * a * x + b;
    const label = type === "tangent-slope"
      ? "曲線 y = " + a + "x^2 " + (b < 0 ? "− " + Math.abs(b) : "+ " + b) + "x " + (c < 0 ? "− " + Math.abs(c) : "+ " + c) + " 上の x = " + x + " における接線の傾きを求めよ。"
      : "関数 f(x) = " + a + "x^2 " + (b < 0 ? "− " + Math.abs(b) : "+ " + b) + "x " + (c < 0 ? "− " + Math.abs(c) : "+ " + c) + " について、f'(" + x + ") を求めよ。";
    return {
      prompt: label,
      answers: [String(answer)],
      explanation: "導関数は f'(x) = " + (2 * a) + "x " + (b < 0 ? "− " + Math.abs(b) : "+ " + b) + "。x = " + x + " を代入すると " + answer + "。",
      unit: "微分法と積分法｜導関数と微分係数",
      type,
      mixedEligible: true
    };
  }

  if (type === "stationary-point") {
    const p = r(1, 6);
    return {
      prompt: "関数 f(x) = x^2 − " + (2 * p) + "x + 3 の導関数が 0 となる x の値を求めよ。",
      answers: [String(p)],
      explanation: "f'(x) = 2x − " + (2 * p) + "。これが0となるのは x = " + p + "。",
      unit: "微分法と積分法｜関数の値の変化",
      type,
      mixedEligible: true
    };
  }

  if (type === "indefinite-integral-coefficient") {
    const n = r(1, 4), coefficient = n * (n + 1);
    return {
      prompt: "∫ " + coefficient + "x^" + n + " dx の不定積分を " + "Cx^" + (n + 1) + " + C₀ と表すとき、係数 C を求めよ。",
      answers: [String(n)],
      explanation: "∫ " + coefficient + "x^" + n + " dx = (" + coefficient + "/" + (n + 1) + ")x^" + (n + 1) + " + C₀ = " + n + "x^" + (n + 1) + " + C₀。",
      unit: "微分法と積分法｜不定積分",
      type,
      mixedEligible: true
    };
  }

  if (type === "definite-integral-linear") {
    const a = r(1, 5);
    const upper = r(2, 5);
    const answer = a * upper * upper;
    return {
      prompt: "定積分 ∫₀^" + upper + " " + (2 * a) + "x dx の値を求めよ。",
      answers: [String(answer)],
      explanation: "∫ " + (2 * a) + "x dx = " + a + "x^2。よって [" + a + "x^2]₀^" + upper + " = " + answer + "。",
      unit: "微分法と積分法｜定積分",
      type,
      mixedEligible: true
    };
  }

  if (type === "definite-integral-quadratic") {
    const a = r(1, 4), upper = r(1, 4);
    const answer = a * upper * upper * upper;
    return {
      prompt: "定積分 ∫₀^" + upper + " " + (3 * a) + "x^2 dx の値を求めよ。",
      answers: [String(answer)],
      explanation: "∫ " + (3 * a) + "x^2 dx = " + a + "x^3。よって [" + a + "x^3]₀^" + upper + " = " + answer + "。",
      unit: "微分法と積分法｜定積分",
      type,
      mixedEligible: true
    };
  }

  const a = r(1, 3), b = r(1, 3), x = r(1, 3);
  const answer = 3 * a * x * x + 2 * b * x;
  return {
    prompt: "関数 f(x) = " + a + "x^3 + " + b + "x^2 について、f'(" + x + ") の値を求めよ。",
    answers: [String(answer)],
    explanation: "f'(x) = " + (3 * a) + "x^2 + " + (2 * b) + "x。x = " + x + " を代入すると " + answer + "。",
    unit: "微分法と積分法｜導関数と微分係数",
    type: "cubic-derivative-value",
    mixedEligible: true
  };
}

// ===================================
// 数学B：数列（初期実装）
// 整数で一意に採点できる短答問題を中心に収録。
// 証明を要する数学的帰納法の論述問題は未公開。
// ===================================

function mathBuildMathBSequencesQuestion(difficulty, index, mode) {
  const level = difficulty === "basic" ? 0 : difficulty === "standard" ? 1 : 2;
  const basicTypes = ["arithmetic-difference", "arithmetic-term", "geometric-ratio", "geometric-term"];
  const standardTypes = [
    "arithmetic-difference", "arithmetic-term", "arithmetic-sum",
    "geometric-ratio", "geometric-term", "geometric-sum",
    "arithmetic-recurrence", "geometric-recurrence"
  ];
  const advancedTypes = [
    "arithmetic-term", "arithmetic-sum", "geometric-term", "geometric-sum",
    "arithmetic-recurrence", "geometric-recurrence", "sigma-natural", "sigma-odd"
  ];
  const types = level === 0 ? basicTypes : level === 1 ? standardTypes : advancedTypes;
  const type = types[index % types.length];
  const r = mathRandomInt;

  if (type === "arithmetic-difference") {
    const first = r(-5, 8), difference = r(2, 7), second = first + difference;
    return {
      prompt: "等差数列 " + first + ", " + second + ", … の公差を求めよ。",
      answers: [String(difference)],
      explanation: "公差は隣り合う項の差なので、" + second + " − (" + first + ") = " + difference + "。",
      unit: "数列｜等差数列",
      type,
      mixedEligible: true
    };
  }

  if (type === "arithmetic-term") {
    const first = r(1, 8), difference = r(2, 5), n = r(4, 10);
    const answer = first + (n - 1) * difference;
    return {
      prompt: "初項 " + first + "、公差 " + difference + " の等差数列の第" + n + "項を求めよ。",
      answers: [String(answer)],
      explanation: "一般項は aₙ = a₁ + (n−1)d。よって " + first + " + (" + n + "−1)×" + difference + " = " + answer + "。",
      unit: "数列｜等差数列",
      type,
      mixedEligible: true
    };
  }

  if (type === "arithmetic-sum") {
    const first = r(1, 6), difference = r(1, 4), n = r(4, 9);
    const last = first + (n - 1) * difference;
    const answer = n * (first + last) / 2;
    return {
      prompt: "初項 " + first + "、公差 " + difference + " の等差数列の初項から第" + n + "項までの和を求めよ。",
      answers: [String(answer)],
      explanation: "第" + n + "項は " + last + "。和は " + n + "×(" + first + "+" + last + ")÷2 = " + answer + "。",
      unit: "数列｜等差数列の和",
      type,
      mixedEligible: true
    };
  }

  if (type === "geometric-ratio") {
    const first = r(1, 6), ratio = r(2, 5), second = first * ratio;
    return {
      prompt: "初項 " + first + "、第2項 " + second + " の等比数列の公比を求めよ。",
      answers: [String(ratio)],
      explanation: "公比は第2項÷第1項なので、" + second + "÷" + first + " = " + ratio + "。",
      unit: "数列｜等比数列",
      type,
      mixedEligible: true
    };
  }

  if (type === "geometric-term") {
    const first = r(1, 4), ratio = r(2, 3), n = r(3, 6);
    const answer = first * Math.pow(ratio, n - 1);
    return {
      prompt: "初項 " + first + "、公比 " + ratio + " の等比数列の第" + n + "項を求めよ。",
      answers: [String(answer)],
      explanation: "一般項は aₙ = a₁r^(n−1)。よって " + first + "×" + ratio + "^(" + n + "−1) = " + answer + "。",
      unit: "数列｜等比数列",
      type,
      mixedEligible: true
    };
  }

  if (type === "geometric-sum") {
    const first = r(1, 3), ratio = r(2, 3), n = r(3, 5);
    const answer = first * (Math.pow(ratio, n) - 1) / (ratio - 1);
    return {
      prompt: "初項 " + first + "、公比 " + ratio + " の等比数列の初項から第" + n + "項までの和を求めよ。",
      answers: [String(answer)],
      explanation: "等比数列の和は Sₙ = a₁(r^n−1)/(r−1)。よって " + first + "×(" + ratio + "^" + n + "−1)/(" + ratio + "−1) = " + answer + "。",
      unit: "数列｜等比数列の和",
      type,
      mixedEligible: true
    };
  }

  if (type === "arithmetic-recurrence") {
    const first = r(1, 8), difference = r(2, 5), n = r(3, 7);
    const answer = first + (n - 1) * difference;
    return {
      prompt: "数列 {aₙ} が a₁ = " + first + "、aₙ₊₁ = aₙ + " + difference + " を満たすとき、a_" + n + " を求めよ。",
      answers: [String(answer)],
      explanation: "各項で " + difference + " ずつ増えるので、a_" + n + " = " + first + " + (" + n + "−1)×" + difference + " = " + answer + "。",
      unit: "数列｜漸化式",
      type,
      mixedEligible: true
    };
  }

  if (type === "geometric-recurrence") {
    const first = r(1, 3), ratio = r(2, 3), n = r(3, 5);
    const answer = first * Math.pow(ratio, n - 1);
    return {
      prompt: "数列 {aₙ} が a₁ = " + first + "、aₙ₊₁ = " + ratio + "aₙ を満たすとき、a_" + n + " を求めよ。",
      answers: [String(answer)],
      explanation: "各項に " + ratio + " を掛けるので、a_" + n + " = " + first + "×" + ratio + "^(" + n + "−1) = " + answer + "。",
      unit: "数列｜漸化式",
      type,
      mixedEligible: true
    };
  }

  if (type === "sigma-natural") {
    const n = r(5, 12);
    const answer = n * (n + 1) / 2;
    return {
      prompt: "Σ(k=1から" + n + ") k の値を求めよ。",
      answers: [String(answer)],
      explanation: "1から" + n + "までの和は n(n+1)/2。よって " + n + "×(" + n + "+1)÷2 = " + answer + "。",
      unit: "数列｜和の計算",
      type,
      mixedEligible: true
    };
  }

  const n = r(3, 8);
  const answer = n * n;
  return {
    prompt: "Σ(k=1から" + n + ") (2k−1) の値を求めよ。",
    answers: [String(answer)],
    explanation: "初項1、公差2の等差数列の和であり、奇数を" + n + "個足した値は " + n + "^2 = " + answer + "。",
    unit: "数列｜和の計算",
    type: "sigma-odd",
    mixedEligible: true
  };
}

// ===================================
// 数学B：統計的な推測（初期実装）
// 確率分布・二項分布・正規分布・標本・推定・検定の短答問題。
// ===================================

function mathBuildMathBStatisticsQuestion(difficulty, index, mode, unitId = "mathB-statistics") {
  const level = difficulty === "basic" ? 0 : difficulty === "standard" ? 1 : 2;
  const topicTypes = {
    "mathB-statistics": {
      basic: ["expectation", "variance", "binomial-mean", "binomial-variance", "binomial-probability", "normal-z", "normal-x", "sample-mean", "standard-error", "sample-proportion"],
      standard: ["binomial-at-least", "normal-range", "sample-mean-range", "sample-mean-z", "proportion-error", "confidence-width", "confidence-lower", "hypothesis-result"],
      advanced: ["expectation-unknown-probability", "binomial-reverse-n", "normal-threshold", "sample-mean-required-n", "confidence-upper", "sample-size", "hypothesis-critical-mean", "proportion-hypothesis"]
    },
    "mathB-statistics-sample-mean": {
      basic: ["sample-mean", "standard-error"],
      standard: ["sample-mean-range", "sample-mean-z"],
      advanced: ["sample-mean-required-n", "sample-mean-backsolve"]
    },
    "mathB-statistics-estimation": {
      basic: ["sample-proportion"],
      standard: ["confidence-width", "confidence-lower", "proportion-error"],
      advanced: ["confidence-upper", "sample-size", "proportion-margin-reverse"]
    },
    "mathB-statistics-hypothesis": {
      basic: ["hypothesis-z"],
      standard: ["hypothesis-result"],
      advanced: ["hypothesis-critical-mean", "proportion-hypothesis"]
    }
  };
  const levelName = level === 0 ? "basic" : level === 1 ? "standard" : "advanced";
  const types = topicTypes[unitId]?.[levelName] || topicTypes["mathB-statistics"][levelName];
  const type = types[index % types.length];
  const r = mathRandomInt;
  const fmt = value => String(Number(value.toFixed(4)));
  const make = (prompt, answer, explanation, category) => ({
    prompt, answers: [String(answer)], explanation,
    unit: "統計的な推測｜" + category, type, mixedEligible: true
  });

  if (type === "expectation" || type === "variance") {
    const base = r(0, 5), step = r(1, 3) * 2;
    const values = [base, base + step, base + 2 * step], probs = [0.25, 0.5, 0.25];
    const mean = values.reduce((sum, value, i) => sum + value * probs[i], 0);
    const variance = values.reduce((sum, value, i) => sum + probs[i] * Math.pow(value - mean, 2), 0);
    const answer = type === "expectation" ? mean : variance;
    return make("確率変数Xが " + values.join(", ") + " をそれぞれ確率0.25, 0.5, 0.25でとる。 " +
      (type === "expectation" ? "期待値E(X)" : "分散V(X)") + "を求めよ。",
      fmt(answer), type === "expectation" ? "E(X)=Σxp=" + fmt(mean) + "。" :
      "E(X)=" + fmt(mean) + "。V(X)=E(X²)−{E(X)}²=" + fmt(variance) + "。", "確率変数と確率分布");
  }

  if (type === "expectation-unknown-probability") {
    const p = [0.25, 0.5, 0.75][r(0, 2)];
    const answer = p;
    return make("確率変数Xは0, 2, 4をとり、P(X=0)=0.25、P(X=2)=p、P(X=4)=0.75−pである。E(X)=" +
      fmt(2*p + 4*(0.75-p)) + "のとき、pを求めよ。",
      fmt(answer), "期待値は0×0.25+2p+4(0.75−p)=3−2p。これが与えられた値に等しいのでp=" + fmt(answer) + "。",
      "確率変数と確率分布");
  }

  if (type === "binomial-mean" || type === "binomial-variance") {
    const n = r(2, 8) * 4, p = 0.5;
    const answer = type === "binomial-mean" ? n*p : n*p*(1-p);
    return make("成功確率0.5の独立な試行を" + n + "回行う。成功回数Xの" +
      (type === "binomial-mean" ? "期待値" : "分散") + "を求めよ。",
      fmt(answer), type === "binomial-mean" ? "E(X)=np=" + fmt(answer) + "。" :
      "V(X)=np(1−p)=" + fmt(answer) + "。", "二項分布");
  }

  if (type === "binomial-probability" || type === "binomial-at-least") {
    const n = 4, p = 0.5, k = type === "binomial-probability" ? r(0, 4) : r(1, 3);
    let answer = 0;
    if (type === "binomial-probability") answer = math2Choose(n,k)*Math.pow(p,k)*Math.pow(1-p,n-k);
    else for(let j=k;j<=n;j++) answer += math2Choose(n,j)*Math.pow(p,j)*Math.pow(1-p,n-j);
    return make("成功確率0.5の独立な試行を4回行う。成功回数Xについて" +
      (type === "binomial-probability" ? "P(X=" + k + ")" : "P(X≧" + k + ")") + "を求めよ（小数で答えよ）。",
      fmt(answer), "二項分布の確率を求め、必要な場合は該当する確率を合計すると " + fmt(answer) + "。",
      "二項分布");
  }

  if (type === "binomial-reverse-n") {
    const p = 0.25, mean = [3,4,5,6][r(0,3)], answer = mean/p;
    return make("成功確率0.25の独立な試行をn回行うとき、成功回数の期待値が" + mean +
      "であった。試行回数nを求めよ。", answer,
      "二項分布の期待値はnp。0.25n=" + mean + "よりn=" + answer + "。", "二項分布");
  }

  if (type === "normal-z" || type === "normal-x") {
    const mean = r(40,70)*2, sd = r(3,8)*2, z = [-2,-1,1,2][r(0,3)], x = mean+z*sd;
    return make(type === "normal-z"
      ? "平均" + mean + "、標準偏差" + sd + "の正規分布に従うXについて、X=" + x + "のとき標準化した値zを求めよ。"
      : "平均" + mean + "、標準偏差" + sd + "の正規分布に従うXについて、z=" + z + "となるXの値を求めよ。",
      type === "normal-z" ? z : x,
      type === "normal-z" ? "z=(x−μ)/σ=(" + x + "−" + mean + ")÷" + sd + "=" + z + "。" :
      "x=μ+zσ=" + mean + "+(" + z + ")×" + sd + "=" + x + "。", "正規分布と標準化");
  }

  if (type === "normal-range") {
    const z = [1,2][r(0,1)], percent = z===1 ? 68 : 95;
    return make("正規分布で、平均±" + z + "σの範囲に含まれるデータの割合は約何％か。",percent,
      "正規分布の経験則より約" + percent + "％。","正規分布と標準化");
  }

  if (type === "normal-threshold") {
    const mean = [40,50,60,80][r(0,3)], sd = [5,10,15][r(0,2)], z = [-2,-1,1,2][r(0,3)];
    const answer = mean + z*sd;
    return make("平均" + mean + "、標準偏差" + sd + "の正規分布で、平均から" + z +
      "標準偏差離れた値を求めよ。",answer,
      "x=μ+zσ=" + mean + "+(" + z + ")×" + sd + "=" + answer + "。","正規分布と標準化");
  }

  if (type === "sample-mean") {
    const mean = r(12,40)*5;
    return make("母平均が" + mean + "の母集団から無作為標本を抽出する。標本平均の期待値を求めよ。",
      mean,"標本平均の期待値は母平均に等しいため" + mean + "。","標本平均とその分布");
  }

  if (type === "standard-error" || type === "sample-mean-z" || type === "sample-mean-range") {
    const rootN = [2,3,4,5][r(0,3)], sigma = rootN*r(2,4), n=rootN*rootN, se=sigma/rootN;
    if(type==="standard-error") return make("母標準偏差が" + sigma + "、標本の大きさが" + n + "のとき、標本平均の標準偏差を求めよ。",
      se,"σ/√n=" + sigma + "/√" + n + "=" + se + "。","標本平均とその分布");
    if(type==="sample-mean-z") {
      const mu = r(40,70)*2, observed = mu + se*r(-2,2);
      return make("母平均" + mu + "、母標準偏差" + sigma + "、標本の大きさ" + n +
        "のとき、標本平均が" + observed + "であった。標準化した値zを求めよ。",
        (observed-mu)/se,"標本平均の標準偏差は" + se + "。z=(" + observed + "−" + mu + ")÷" + se +
        "=" + fmt((observed-mu)/se) + "。","標本平均とその分布");
    }
    const z = [1,2][r(0,1)], percent=z===1?68:95;
    return make("母標準偏差" + sigma + "、標本の大きさ" + n +
      "のとき、標本平均が母平均から" + z + "標準偏差以内に入る割合は約何％か。",
      percent,"標本平均の分布も正規分布に従い、平均±" + z + "標準偏差には約" + percent + "％。","標本平均とその分布");
  }

  if (type === "sample-mean-required-n") {
    const sigma = [6,8,10,12][r(0,3)], target = [1,2,3][r(0,2)];
    const answer = Math.pow(sigma/target,2);
    return make("母標準偏差が" + sigma + "のとき、標本平均の標準偏差を" + target +
      "以下にするために必要な標本の大きさnの最小値を求めよ。",
      answer,"σ/√n≦" + target + "よりn≧(" + sigma + "/" + target + ")²=" + answer + "。","標本平均とその分布");
  }

  if (type === "sample-mean-backsolve") {
    const sigma = [8,10,12][r(0,2)], n=[16,25,36][r(0,2)], se=sigma/Math.sqrt(n);
    return make("母標準偏差が" + sigma + "、標本の大きさが" + n +
      "のとき、標本平均の標準偏差を求めよ。さらに標本の大きさを4倍にすると、この値はいくらになるか。",
      se/2,"標本平均の標準偏差はσ/√n。標本の大きさを4倍にすると標準偏差は半分になるため" + fmt(se/2) + "。","標本平均とその分布");
  }

  if (type === "sample-proportion") {
    const n=[40,50,80,100][r(0,3)], count=r(10,n-10);
    return make("大きさ" + n + "の標本で、ある性質をもつものが" + count +
      "個あった。標本比率を求めよ（小数で答えよ）。",
      fmt(count/n),"標本比率は" + count + "/" + n + "=" + fmt(count/n) + "。","推定");
  }

  if (type === "proportion-error") {
    const n=[100,400,1600][r(0,2)], p=0.5, answer=Math.sqrt(p*(1-p)/n);
    return make("母比率を0.5、標本の大きさを" + n + "とするとき、標本比率の標準偏差を求めよ。",
      fmt(answer),"√{p(1−p)/n}=" + fmt(answer) + "。","推定");
  }

  if (type === "confidence-width" || type === "confidence-lower" || type === "confidence-upper") {
    const rootN=[2,3,4,5][r(0,3)], sigma=rootN*r(2,4), n=rootN*rootN;
    const xbar=r(30,70)*2, margin=2*sigma/rootN;
    const answer=type==="confidence-width" ? margin : type==="confidence-lower" ? xbar-margin : xbar+margin;
    const label=type==="confidence-width" ? "片側の幅" : type==="confidence-lower" ? "下端" : "上端";
    return make("標本平均" + xbar + "、母標準偏差" + sigma + "、標本の大きさ" + n +
      "のとき、信頼係数約95％の母平均の信頼区間の" + label + "を求めよ（1.96を2とする）。",
      fmt(answer),"誤差の幅は2σ/√n=" + fmt(margin) + "。区間の" + label + "は" + fmt(answer) + "。","推定");
  }

  if (type === "sample-size") {
    const sigma=[6,8,10,12,15][r(0,4)], error=[2,3,4,5][r(0,3)];
    const answer=Math.ceil(Math.pow(2*sigma/error,2));
    const rawN=Math.pow(2*sigma/error,2);
    return make("母標準偏差が" + sigma + "。信頼係数約95％で母平均を推定するとき、誤差の幅を" +
      error + "以下にするために必要な標本の大きさnの最小値を求めよ（1.96を2とする）。",
      answer,"2σ/√n≦" + error + "よりn≧(2×" + sigma + "/" + error + ")²=" + fmt(rawN) + "。nは整数なので最小値は" + answer + "。","推定");
  }

  if (type === "proportion-margin-reverse") {
    const p=0.5, margin=[0.1,0.05,0.025][r(0,2)];
    const answer=p*(1-p)/(margin*margin);
    return make("母比率を0.5とする。標本比率の標準偏差を" + margin +
      "以下にするために必要な標本の大きさnの最小値を求めよ。",
      answer,"√{p(1−p)/n}≦" + margin + "を解くとn≧p(1−p)/" + margin + "²=" + answer + "。","推定");
  }

  if (type === "hypothesis-z" || type === "hypothesis-result" || type === "hypothesis-critical-mean") {
    const mu0=[40,45,50,55,60,65,70,75][r(0,7)], rootN=[2,3,4,5,6,7][r(0,5)];
    const sigma=rootN*[2,3,4,5][r(0,3)], n=rootN*rootN, se=sigma/rootN;
    const observed=mu0+se*[-2,-1,1,2,3][r(0,4)], z=(observed-mu0)/se;
    if(type==="hypothesis-z") return make("母標準偏差10、標本の大きさ100、帰無仮説の母平均50とする。標本平均が" +
      observed + "のとき、検定統計量zを求めよ。",fmt(z),
      "z=(x̄−μ₀)/(σ/√n)=(" + observed + "−50)/(10/√100)=" + fmt(z) + "。","仮説検定");
    if(type==="hypothesis-result") {
      const reject=Math.abs(z)>1.96;
      return make("帰無仮説の母平均を50、母標準偏差を10、標本の大きさを100とする。標本平均が" +
        observed + "のとき、有意水準5％の両側検定で帰無仮説をどう判断するか。",
        reject?"棄却する":"棄却しない","z=" + fmt(z) + "で、棄却域は|z|>1.96。したがって「" +
        (reject?"棄却する":"棄却しない") + "」。","仮説検定");
    }
    const critical=mu0+1.96*se;
    return make("帰無仮説の母平均を" + mu0 + "、母標準偏差を" + sigma +
      "、標本の大きさを" + n + "とする。有意水準5％の両側検定で、上側の棄却域が始まる標本平均の値を求めよ。",
      critical,"上側境界はμ₀+1.96×σ/√n=" + critical + "。","仮説検定");
  }

  if (type === "proportion-hypothesis") {
    const n=100, p0=0.5, count=56, phat=count/n;
    const z=(phat-p0)/Math.sqrt(p0*(1-p0)/n);
    return make("母比率の帰無仮説をp=0.5、標本の大きさを100とする。標本で56個が該当したとき、検定統計量zを求めよ。",
      fmt(z),"z=(" + phat + "−0.5)/√{0.5×0.5/100}=" + fmt(z) + "。","仮説検定");
  }

  throw new Error("未対応の統計問題タイプ: " + type);
}

// ===================================
// 数学Ⅲ：関数（初期実装）
// 分数関数・無理関数・逆関数・合成関数の短答問題。
// ===================================

function mathBuildMath3FunctionsQuestion(difficulty, index, mode) {
  const level = difficulty === "basic" ? 0 : difficulty === "standard" ? 1 : 2;
  const types = level === 0
    ? ["fraction-value", "irrational-value", "inverse-value", "composite-value"]
    : ["fraction-value", "fraction-asymptote", "irrational-value", "irrational-domain", "inverse-value", "inverse-intercept", "composite-value", "composite-reverse"];
  const type = types[index % types.length];
  const r = mathRandomInt;

  if (type === "fraction-value") {
    const a = r(1, 6), b = r(-5, 5), x = b + 1;
    const answer = x + a;
    return {
      prompt: "分数関数 f(x) = (x + " + a + ") / (x − (" + b + ")) について、f(" + x + ") の値を求めよ。",
      answers: [String(answer)],
      explanation: "x = " + x + " を代入すると、(" + x + " + " + a + ") ÷ (" + x + " − (" + b + ")) = " + answer + "。",
      unit: "関数｜分数関数",
      type,
      mixedEligible: true
    };
  }

  if (type === "fraction-asymptote") {
    const a = r(1, 5), b = r(-6, 6), constant = a * b + 1;
    return {
      prompt: "分数関数 f(x) = (" + a + "x + " + constant + ") / (x − (" + b + ")) のグラフの垂直漸近線を x = k とする。k の値を求めよ。",
      answers: [String(b)],
      explanation: "分母が0となる x = " + b + " が垂直漸近線なので、k = " + b + "。",
      unit: "関数｜分数関数",
      type,
      mixedEligible: true
    };
  }

  if (type === "irrational-value") {
    const root = r(2, 9), x = r(-4, 4), a = root * root - x;
    return {
      prompt: "無理関数 f(x) = √(x + (" + a + ")) について、f(" + x + ") の値を求めよ。",
      answers: [String(root)],
      explanation: "√(" + x + " + (" + a + ")) = √" + (root * root) + " = " + root + "。",
      unit: "関数｜無理関数",
      type,
      mixedEligible: true
    };
  }

  if (type === "irrational-domain") {
    const a = r(-8, 8);
    return {
      prompt: "無理関数 f(x) = √(x − (" + a + ")) の定義域を x ≥ k と表す。k の値を求めよ。",
      answers: [String(a)],
      explanation: "根号内が0以上である必要があるため、x − (" + a + ") ≥ 0。よって x ≥ " + a + "。",
      unit: "関数｜無理関数",
      type,
      mixedEligible: true
    };
  }

  if (type === "inverse-value") {
    const a = r(2, 5), b = r(-6, 6), targetX = r(-4, 4);
    const y = a * targetX + b;
    return {
      prompt: "一次関数 f(x) = " + a + "x " + (b < 0 ? "− " + Math.abs(b) : "+ " + b) +
        " の逆関数を f⁻¹ とする。f⁻¹(" + y + ") の値を求めよ。",
      answers: [String(targetX)],
      explanation: "f(" + targetX + ") = " + a + "×" + targetX + (b < 0 ? "−" + Math.abs(b) : "+" + b) +
        " = " + y + "。したがって f⁻¹(" + y + ") = " + targetX + "。",
      unit: "関数｜逆関数",
      type,
      mixedEligible: true
    };
  }

  if (type === "inverse-intercept") {
    const a = [-1, 1][r(0, 1)], b = r(-7, 7);
    const intercept = -b / a;
    return {
      prompt: "一次関数 f(x) = " + (a === 1 ? "x" : "−x") + (b < 0 ? " − " + Math.abs(b) : " + " + b) +
        " の逆関数 y = f⁻¹(x) の y切片を求めよ。",
      answers: [String(intercept)],
      explanation: "x と y を入れ替えて解くと y = " + (a === 1 ? "x" : "−x") +
        (intercept < 0 ? " − " + Math.abs(intercept) : " + " + intercept) + "。y切片は " + intercept + "。",
      unit: "関数｜逆関数",
      type,
      mixedEligible: true
    };
  }

  if (type === "composite-reverse") {
    const a = r(1, 4), b = r(-4, 4), x = r(-3, 3);
    const inner = 2 * x + b, answer = inner * inner + a;
    return {
      prompt: "f(x) = x² + " + a + "、g(x) = 2x " + (b < 0 ? "− " + Math.abs(b) : "+ " + b) +
        " とする。合成関数 (f∘g)(" + x + ") の値を求めよ。",
      answers: [String(answer)],
      explanation: "g(" + x + ") = " + inner + "。したがって f(g(" + x + ")) = " +
        inner + "² + " + a + " = " + answer + "。",
      unit: "関数｜合成関数",
      type,
      mixedEligible: true
    };
  }

  const a = r(1, 5), b = r(-5, 5), x = r(-3, 3);
  const inner = x * x + b, answer = inner + a;
  return {
    prompt: "f(x) = x + " + a + "、g(x) = x² " + (b < 0 ? "− " + Math.abs(b) : "+ " + b) +
      " とする。合成関数 (f∘g)(" + x + ") の値を求めよ。",
    answers: [String(answer)],
    explanation: "g(" + x + ") = " + inner + "。f(g(" + x + ")) = " + inner + " + " + a + " = " + answer + "。",
    unit: "関数｜合成関数",
    type: "composite-value",
    mixedEligible: true
  };
}


// ===================================
// 数学Ⅲ：極限（初期実装）
// 数列の極限・無限級数・関数の極限の短答問題。
// ===================================

function mathBuildMath3LimitsQuestion(difficulty, index, mode) {
  const level = difficulty === "basic" ? 0 : difficulty === "standard" ? 1 : 2;
  const basicTypes = ["sequence-zero", "sequence-ratio", "series-sum", "function-substitution"];
  const otherTypes = [
    "sequence-zero", "sequence-ratio", "sequence-diverge",
    "series-sum", "series-diverge",
    "function-substitution", "function-cancel", "function-infinity"
  ];
  const types = level === 0 ? basicTypes : otherTypes;
  const type = types[index % types.length];
  const r = mathRandomInt;

  if (type === "sequence-zero") {
    const a = r(2, 9), b = r(1, 5);
    return {
      prompt: "数列 aₙ = " + a + " / (n + " + b + ") の極限 lim(n→∞) aₙ を求めよ。",
      answers: ["0"],
      explanation: "分母は n→∞ で限りなく大きくなるため、aₙ は 0 に収束する。",
      unit: "極限｜数列の極限",
      type,
      mixedEligible: true
    };
  }

  if (type === "sequence-ratio") {
    const a = r(2, 8), b = r(1, 6);
    return {
      prompt: "数列 aₙ = (" + a + "n + " + b + ") / (n + " + r(2, 7) + ") の極限 lim(n→∞) aₙ を求めよ。",
      answers: [String(a)],
      explanation: "分子・分母を n で割ると、定数項を含む n の逆数の項は 0 に近づく。よって極限は " + a + "。",
      unit: "極限｜数列の極限",
      type,
      mixedEligible: true
    };
  }

  if (type === "sequence-diverge") {
    const a = r(2, 7), b = r(1, 5);
    return {
      prompt: "数列 aₙ = " + a + "n + " + b + " の n→∞ における極限について、収束するか発散するか答えよ。",
      answers: ["発散"],
      explanation: "n が大きくなると aₙ は限りなく大きくなるため、有限の値には収束せず発散する。",
      unit: "極限｜数列の極限",
      type,
      mixedEligible: true
    };
  }

  if (type === "series-sum") {
    const ratio = [2, 3, 4, 5][r(0, 3)];
    const a = r(1, 8) * (ratio - 1);
    const sum = a * ratio / (ratio - 1);
    return {
      prompt: "初項 " + a + "、公比 1/" + ratio + " の無限等比級数の和を求めよ。",
      answers: [String(sum)],
      explanation: "公比の絶対値が1未満なので収束する。和は a₁/(1−r) = " + a + "/(1−1/" + ratio + ") = " + sum + "。",
      unit: "極限｜無限級数",
      type,
      mixedEligible: true
    };
  }

  if (type === "series-diverge") {
    const a = r(1, 6), ratio = r(2, 4);
    return {
      prompt: "初項 " + a + "、公比 " + ratio + " の無限等比級数は収束するか発散するか答えよ。",
      answers: ["発散"],
      explanation: "無限等比級数は公比の絶対値が1未満のときに限り収束する。今回は |r| > 1 なので発散する。",
      unit: "極限｜無限級数",
      type,
      mixedEligible: true
    };
  }

  if (type === "function-cancel") {
    const a = r(-5, 5);
    return {
      prompt: "lim(x→" + a + ") (x² − " + (a * a) + ") / (x − (" + a + ")) を求めよ。",
      answers: [String(2 * a)],
      explanation: "x²−" + (a * a) + " = (x−" + a + ")(x+" + a + ") と因数分解できる。約分後の極限は " + a + "+" + a + " = " + (2 * a) + "。",
      unit: "極限｜関数の極限",
      type,
      mixedEligible: true
    };
  }

  if (type === "function-infinity") {
    const a = r(2, 8), b = r(1, 7);
    return {
      prompt: "lim(x→∞) (" + a + "x + " + b + ") / (x + " + r(2, 8) + ") を求めよ。",
      answers: [String(a)],
      explanation: "分子・分母を x で割ると、x→∞ で定数項を含む項は0に近づく。極限は最高次の係数の比 " + a + "。",
      unit: "極限｜関数の極限",
      type,
      mixedEligible: true
    };
  }

  const a = r(-5, 5), b = r(1, 6);
  const value = a * a + b * a + 1;
  return {
    prompt: "関数 f(x) = x² + " + b + "x + 1 について、lim(x→" + a + ") f(x) を求めよ。",
    answers: [String(value)],
    explanation: "多項式関数は連続なので、x = " + a + " を代入すればよい。極限は " + value + "。",
    unit: "極限｜関数の極限",
    type: "function-substitution",
    mixedEligible: true
  };
}


// ===================================
// 数学Ⅲ：微分法（初期実装）
// 導関数・接線法線・増減・応用の短答問題。
// ===================================

function mathBuildMath3DifferentiationQuestion(difficulty, index, mode) {
  const level = difficulty === "basic" ? 0 : difficulty === "standard" ? 1 : 2;
  const basicTypes = ["power-derivative", "polynomial-derivative", "trig-derivative", "exp-log-derivative"];
  const allTypes = [
    "power-derivative", "polynomial-derivative", "trig-derivative", "exp-log-derivative",
    "tangent-slope", "normal-slope", "stationary-point", "quadratic-extreme",
    "equation-root-count", "velocity", "linear-approximation"
  ];
  const types = level === 0 ? basicTypes : allTypes;
  const type = types[index % types.length];
  const r = mathRandomInt;

  if (type === "power-derivative") {
    const n = r(2, 6), a = r(-4, 4), x = r(-3, 3);
    const value = n * a * Math.pow(x, n - 1);
    return {
      prompt: "関数 f(x) = " + a + "x^" + n + " の導関数を f'(x) とする。f'(" + x + ") の値を求めよ。",
      answers: [String(value)],
      explanation: "f'(x) = " + (a * n) + "x^" + (n - 1) + " より、f'(" + x + ") = " + value + "。",
      unit: "微分法｜導関数の計算",
      type,
      mixedEligible: true
    };
  }

  if (type === "polynomial-derivative") {
    const a = r(1, 5), b = r(-5, 5), x = r(-3, 3);
    const value = 2 * a * x + b;
    return {
      prompt: "関数 f(x) = " + a + "x² " + (b < 0 ? "− " + Math.abs(b) : "+ " + b) + "x + 3 の導関数について、f'(" + x + ") を求めよ。",
      answers: [String(value)],
      explanation: "f'(x) = " + 2 * a + "x " + (b < 0 ? "− " + Math.abs(b) : "+ " + b) + "。x = " + x + " を代入して " + value + "。",
      unit: "微分法｜多項式の導関数",
      type,
      mixedEligible: true
    };
  }

  if (type === "trig-derivative") {
    const choices = [
      { name: "sin x", value: 1, detail: "cos x" },
      { name: "cos x", value: 0, detail: "−sin x" }
    ];
    const c = choices[r(0, 1)];
    return {
      prompt: "f(x) = " + c.name + " とする。f'(0) の値を求めよ。",
      answers: [String(c.value)],
      explanation: "f'(x) = " + c.detail + "。したがって f'(0) = " + c.value + "。",
      unit: "微分法｜三角関数の導関数",
      type,
      mixedEligible: true
    };
  }

  if (type === "exp-log-derivative") {
    const c = r(0, 1);
    return {
      prompt: c === 0
        ? "f(x) = e^x とする。f'(0) の値を求めよ。"
        : "f(x) = ln x とする。f'(1) の値を求めよ。",
      answers: ["1"],
      explanation: c === 0
        ? "e^x の導関数は e^x なので、f'(0) = e⁰ = 1。"
        : "ln x の導関数は 1/x なので、f'(1) = 1。",
      unit: "微分法｜指数・対数関数の導関数",
      type,
      mixedEligible: true
    };
  }

  if (type === "tangent-slope") {
    const a = r(1, 5), x = r(-3, 3), slope = 2 * a * x;
    return {
      prompt: "曲線 y = " + a + "x² 上の x = " + x + " における接線の傾きを求めよ。",
      answers: [String(slope)],
      explanation: "導関数は y' = " + 2 * a + "x。x = " + x + " での傾きは " + slope + "。",
      unit: "微分法｜接線の傾き",
      type,
      mixedEligible: true
    };
  }

  if (type === "normal-slope") {
    const x = r(1, 4), tangent = 2 * x, normal = -1 / tangent;
    return {
      prompt: "曲線 y = x² 上の点 x = " + x + " における法線の傾きを求めよ。分数の場合は a/b の形で答えよ。",
      answers: [String(normal), (-1) + "/" + tangent],
      explanation: "接線の傾きは 2x = " + tangent + "。法線の傾きはその負の逆数なので −1/" + tangent + "。",
      unit: "微分法｜接線と法線",
      type,
      mixedEligible: true
    };
  }

  if (type === "stationary-point") {
    const a = r(1, 5), b = r(-8, 8), x = -b / (2 * a);
    return {
      prompt: "関数 f(x) = " + a + "x² " + (b < 0 ? "− " + Math.abs(b) : "+ " + b) + "x + 2 の導関数が0となる x の値を求めよ。",
      answers: [String(x)],
      explanation: "f'(x) = " + 2 * a + "x " + (b < 0 ? "− " + Math.abs(b) : "+ " + b) + "。これを0とおくと x = " + x + "。",
      unit: "微分法｜関数の値の変化",
      type,
      mixedEligible: true
    };
  }

  if (type === "quadratic-extreme") {
    const a = r(1, 4), h = r(-4, 4), k = r(-6, 6);
    return {
      prompt: "関数 f(x) = " + a + "(x " + (h < 0 ? "+ " + Math.abs(h) : "− " + h) + ")² " + (k < 0 ? "− " + Math.abs(k) : "+ " + k) + " の最小値を求めよ。",
      answers: [String(k)],
      explanation: "a は正なので、平方部分が0となるとき最小。最小値は " + k + "。",
      unit: "微分法｜最大値と最小値",
      type,
      mixedEligible: true
    };
  }

  if (type === "equation-root-count") {
    const a = r(1, 5), c = r(1, 5);
    return {
      prompt: "関数 f(x) = x³ − " + (3 * a * a) + "x + " + (2 * a * a * a) + " の極大値と極小値を調べる。方程式 f'(x) = 0 の異なる実数解の個数を求めよ。",
      answers: ["2"],
      explanation: "f'(x) = 3x² − " + (3 * a * a) + " = 0 より x = ±" + a + "。異なる実数解は2個。",
      unit: "微分法｜方程式への応用",
      type,
      mixedEligible: true
    };
  }

  if (type === "velocity") {
    const a = r(1, 5), t = r(1, 4);
    const velocity = 2 * a * t;
    return {
      prompt: "時刻 t における位置が s(t) = " + a + "t² + 2t で表される。時刻 t = " + t + " における速度を求めよ。",
      answers: [String(velocity + 2)],
      explanation: "速度は位置の導関数 v(t) = s'(t) = " + 2 * a + "t + 2。t = " + t + " で " + (velocity + 2) + "。",
      unit: "微分法｜速度",
      type,
      mixedEligible: true
    };
  }

  const a = r(1, 5), h = r(1, 4);
  return {
    prompt: "f(x) = x² とする。x = 2 の近くでの一次近似を用いて f(2 + " + h + ") を近似せよ。",
    answers: [String(4 + 4 * h)],
    explanation: "f(2) = 4、f'(2) = 4 より、f(2+h) ≈ f(2)+f'(2)h = 4+4×" + h + " = " + (4 + 4 * h) + "。",
    unit: "微分法｜近似式",
    type: "linear-approximation",
    mixedEligible: true
  };
}


// ===================================
// 数学Ⅲ：積分法（初期実装）
// 自動採点可能な短答問題を中心に構成。
// ===================================

function mathBuildMath3IntegrationQuestion(difficulty, index, mode) {
  const level = difficulty === "basic" ? 0 : difficulty === "standard" ? 1 : 2;
  const basicTypes = ["power-integral", "definite-integral", "trig-integral", "exponential-integral"];
  const allTypes = [
    "power-integral", "definite-integral", "trig-integral", "exponential-integral",
    "substitution-integral", "parts-integral", "area-integral",
    "volume-integral", "integral-limit", "differential-equation", "integral-function"
  ];
  const types = level === 0 ? basicTypes : allTypes;
  const type = types[index % types.length];
  const r = mathRandomInt;

  if (type === "power-integral") {
    const n = r(1, 4), k = r(1, 5), c = (n + 1) * k;
    return {
      prompt: "∫ " + c + "x^" + n + " dx の不定積分を求める。x^" + (n + 1) + " の係数を答えよ。",
      answers: [String(k)],
      explanation: "∫ " + c + "x^" + n + " dx = " + k + "x^" + (n + 1) + " + C。係数は " + k + "。",
      unit: "積分法｜不定積分",
      type,
      mixedEligible: true
    };
  }

  if (type === "definite-integral") {
    const n = r(1, 3), k = r(1, 4), c = (n + 1) * k, b = r(1, 3);
    const value = k * Math.pow(b, n + 1);
    return {
      prompt: "定積分 ∫[0," + b + "] " + c + "x^" + n + " dx の値を求めよ。",
      answers: [String(value)],
      explanation: "原始関数は " + k + "x^" + (n + 1) + "。上端と下端を代入すると " + value + "。",
      unit: "積分法｜定積分",
      type,
      mixedEligible: true
    };
  }

  if (type === "trig-integral") {
    const c = r(0, 1);
    return {
      prompt: c === 0
        ? "∫ cos x dx の不定積分を F(x) とする。F(x) = sin x + C と表せるとき、sin x の係数を答えよ。"
        : "∫ sin x dx の不定積分を F(x) とする。F(x) = −cos x + C と表せるとき、−cos x の係数を答えよ。",
      answers: ["1"],
      explanation: c === 0 ? "∫ cos x dx = sin x + C。" : "∫ sin x dx = −cos x + C。",
      unit: "積分法｜三角関数の積分",
      type,
      mixedEligible: true
    };
  }

  if (type === "exponential-integral") {
    const c = r(0, 1);
    return {
      prompt: c === 0
        ? "∫ e^x dx = A e^x + C と表す。定数 A を求めよ。"
        : "∫ (1/x) dx = ln x + C (x>0) と表す。ln x の係数を求めよ。",
      answers: ["1"],
      explanation: c === 0 ? "e^x の原始関数は e^x + C。" : "∫(1/x)dx = ln x + C。",
      unit: "積分法｜指数・対数関数の積分",
      type,
      mixedEligible: true
    };
  }

  if (type === "substitution-integral") {
    const n = r(1, 3), k = r(1, 4), a = r(1, 5);
    const c = 2 * k * (n + 1);
    return {
      prompt: "∫ " + c + "x(x² + " + a + ")^" + n + " dx を置換積分する。u = x² + " + a + " とおいたとき、u^" + (n + 1) + " の係数を答えよ。",
      answers: [String(k)],
      explanation: "u = x² + " + a + " とおくと du = 2x dx。積分は " + k + "u^" + (n + 1) + " + C となる。",
      unit: "積分法｜置換積分法",
      type,
      mixedEligible: true
    };
  }

  if (type === "parts-integral") {
    return {
      prompt: "部分積分を用いる。∫ x e^x dx = e^x(ax − 1) + C と表すとき、定数 a を求めよ。",
      answers: ["1"],
      explanation: "部分積分より ∫xe^x dx = xe^x − ∫e^x dx = e^x(x−1)+C。したがって a = 1。",
      unit: "積分法｜部分積分法",
      type,
      mixedEligible: true
    };
  }

  if (type === "area-integral") {
    const a = r(1, 4), b = r(1, 3);
    const area = a * b * b;
    return {
      prompt: "曲線 y = " + (2 * a) + "x と x軸、および直線 x = 0、x = " + b + " で囲まれた部分の面積を求めよ。",
      answers: [String(area)],
      explanation: "面積は ∫[0," + b + "] " + (2 * a) + "x dx = " + a + "x²｜[0," + b + "] = " + area + "。",
      unit: "積分法｜面積",
      type,
      mixedEligible: true
    };
  }

  if (type === "volume-integral") {
    const b = 3;
    const coefficient = b * b * b / 3;
    return {
      prompt: "曲線 y = x を x軸のまわりに x = 0 から x = " + b + " まで回転させてできる立体の体積を V = kπ と表す。k の値を求めよ。",
      answers: [String(coefficient)],
      explanation: "V = π∫[0," + b + "] x² dx = π[x³/3]_[0," + b + "] = " + coefficient + "π。よって k = " + coefficient + "。",
      unit: "積分法｜体積",
      type,
      mixedEligible: true
    };
  }

  if (type === "integral-limit") {
    const n = r(1, 4), c = r(1, 5);
    return {
      prompt: "lim(h→0) (1/h)∫[0,h] " + c + "x^" + n + " dx の値を求めよ。",
      answers: ["0"],
      explanation: "積分すると c h^(" + (n + 1) + ")/(" + (n + 1) + ")。これを h で割って h→0 とすると0。",
      unit: "積分法｜定積分と極限",
      type,
      mixedEligible: true
    };
  }

  if (type === "differential-equation") {
    const k = r(1, 5), c = r(-4, 4), value = c + k;
    return {
      prompt: "微分方程式 y' = " + k + " を満たし、y(0) = " + c + " である関数について、y(1) の値を求めよ。",
      answers: [String(value)],
      explanation: "積分して y = " + k + "x + C。y(0) = " + c + " より C = " + c + "。したがって y(1) = " + value + "。",
      unit: "積分法｜微分方程式",
      type,
      mixedEligible: true
    };
  }

  const a = r(1, 4), b = r(1, 4);
  return {
    prompt: "F(x) = ∫[0,x] " + (2 * a) + "t dt とする。F(" + b + ") の値を求めよ。",
    answers: [String(a * b * b)],
    explanation: "F(x) = [ " + a + "t² ]_[0,x] = " + a + "x²。よって F(" + b + ") = " + (a * b * b) + "。",
    unit: "積分法｜定積分で表された関数",
    type: "integral-function",
    mixedEligible: true
  };
}


// ===================================
// 数学C：平面ベクトル（初期実装）
// ===================================

function mathBuildMathCPlaneVectorsQuestion(difficulty, index, mode) {
  const level = difficulty === "basic" ? 0 : difficulty === "standard" ? 1 : 2;
  const basicTypes = ["component-add", "scalar-multiply", "magnitude-square", "dot-product"];
  const allTypes = [
    "component-add", "scalar-multiply", "magnitude-square", "dot-product",
    "distance-square", "midpoint", "position-vector", "perpendicular-condition",
    "linear-combination", "division-point", "vector-parameter", "inner-product-angle"
  ];
  const types = level === 0 ? basicTypes : allTypes;
  const type = types[index % types.length];
  const r = mathRandomInt;

  if (type === "component-add") {
    const ax = r(-5, 5), ay = r(-5, 5), bx = r(-5, 5), by = r(-5, 5);
    return {
      prompt: "ベクトル a = (" + ax + ", " + ay + ")、ベクトル b = (" + bx + ", " + by + ") とする。ベクトル a + b の x 成分を求めよ。",
      answers: [String(ax + bx)],
      explanation: "x 成分どうしを加えて " + ax + " + " + bx + " = " + (ax + bx) + "。",
      unit: "平面ベクトル｜ベクトルの演算",
      type,
      mixedEligible: true
    };
  }

  if (type === "scalar-multiply") {
    const x = r(-5, 5), y = r(-5, 5);
    return {
      prompt: "ベクトル a = (" + x + ", " + y + ") とする。2a の y 成分を求めよ。",
      answers: [String(2 * y)],
      explanation: "各成分を2倍するので、y成分は 2 × " + y + " = " + (2 * y) + "。",
      unit: "平面ベクトル｜ベクトルの演算",
      type,
      mixedEligible: true
    };
  }

  if (type === "magnitude-square") {
    const x = r(-5, 5), y = r(-5, 5);
    return {
      prompt: "ベクトル a = (" + x + ", " + y + ") の大きさ |a| の2乗を求めよ。",
      answers: [String(x * x + y * y)],
      explanation: "|a|² = " + x + "² + " + y + "² = " + (x * x + y * y) + "。",
      unit: "平面ベクトル｜ベクトルの成分",
      type,
      mixedEligible: true
    };
  }

  if (type === "dot-product") {
    const ax = r(-4, 4), ay = r(-4, 4), bx = r(-4, 4), by = r(-4, 4);
    return {
      prompt: "ベクトル a = (" + ax + ", " + ay + ")、b = (" + bx + ", " + by + ") の内積 a・b を求めよ。",
      answers: [String(ax * bx + ay * by)],
      explanation: "a・b = " + ax + "×" + bx + " + " + ay + "×" + by + " = " + (ax * bx + ay * by) + "。",
      unit: "平面ベクトル｜ベクトルの内積",
      type,
      mixedEligible: true
    };
  }

  if (type === "distance-square") {
    const ax = r(-4, 4), ay = r(-4, 4), bx = r(-4, 4), by = r(-4, 4);
    const dx = bx - ax, dy = by - ay;
    return {
      prompt: "2点 A(" + ax + ", " + ay + ")、B(" + bx + ", " + by + ") 間の距離 AB の2乗を求めよ。",
      answers: [String(dx * dx + dy * dy)],
      explanation: "AB² = (" + bx + "−" + ax + ")² + (" + by + "−" + ay + ")² = " + (dx * dx + dy * dy) + "。",
      unit: "平面ベクトル｜ベクトルと図形",
      type,
      mixedEligible: true
    };
  }

  if (type === "midpoint") {
    const ax = r(-5, 5), ay = r(-5, 5), bx = r(-5, 5), by = r(-5, 5);
    return {
      prompt: "2点 A(" + ax + ", " + ay + ")、B(" + bx + ", " + by + ") の中点の x 座標を求めよ。",
      answers: [String((ax + bx) / 2)],
      explanation: "中点のx座標は (" + ax + " + " + bx + ")/2 = " + ((ax + bx) / 2) + "。",
      unit: "平面ベクトル｜位置ベクトル",
      type,
      mixedEligible: true
    };
  }

  if (type === "position-vector") {
    const ax = r(-4, 4), ay = r(-4, 4), bx = r(-4, 4), by = r(-4, 4);
    return {
      prompt: "点 A(" + ax + ", " + ay + ")、B(" + bx + ", " + by + ") に対し、ベクトル AB の y 成分を求めよ。",
      answers: [String(by - ay)],
      explanation: "AB = OB − OA なので、y成分は " + by + " − (" + ay + ") = " + (by - ay) + "。",
      unit: "平面ベクトル｜位置ベクトル",
      type,
      mixedEligible: true
    };
  }

  if (type === "perpendicular-condition") {
    const ax = r(1, 5), ay = r(1, 5), bx = r(-5, 5);
    return {
      prompt: "ベクトル a = (" + ax + ", " + ay + ")、b = (x, " + bx + ") が垂直であるとき、x の値を求めよ。",
      answers: [String((-ay * bx) / ax)],
      explanation: "垂直条件 a・b = 0 より " + ax + "x + " + ay * bx + " = 0。x = " + ((-ay * bx) / ax) + "。",
      unit: "平面ベクトル｜ベクトルの内積",
      type,
      mixedEligible: true
    };
  }

  if (type === "linear-combination") {
    const p = r(1, 4), q = r(1, 4), x = r(-4, 4), y = r(-4, 4);
    const target = p * x;
    return {
      prompt: "ベクトル a = (" + x + ", " + y + ")、b = (1, 0) とする。ベクトル " + p + "a + " + q + "b の x 成分を求めよ。",
      answers: [String(target + q)],
      explanation: "x成分は " + p + "×" + x + " + " + q + "×1 = " + (target + q) + "。",
      unit: "平面ベクトル｜ベクトルの演算",
      type,
      mixedEligible: true
    };
  }

  if (type === "division-point") {
    const ax = r(-4, 4), ay = r(-4, 4), bx = r(-4, 4), by = r(-4, 4), m = r(1, 3), n = r(1, 3);
    const x = (n * ax + m * bx) / (m + n);
    return {
      prompt: "点 A(" + ax + ", " + ay + ")、B(" + bx + ", " + by + ") を m:n = " + m + ":" + n + " に内分する点 P の x 座標を求めよ。",
      answers: [String(x)],
      explanation: "内分点のx座標は (n×" + ax + " + m×" + bx + ")/(" + m + "+" + n + ") = " + x + "。",
      unit: "平面ベクトル｜位置ベクトル",
      type,
      mixedEligible: true
    };
  }

  if (type === "vector-parameter") {
    const ax = r(-4, 4), ay = r(-4, 4), bx = r(-4, 4), by = r(-4, 4), t = r(1, 3);
    return {
      prompt: "点 P は A(" + ax + ", " + ay + ") を始点、B(" + bx + ", " + by + ") を終点とする線分上にあり、AP = " + t + "/4 AB である。P の x 座標を求めよ。",
      answers: [String(ax + (bx - ax) * t / 4)],
      explanation: "P = A + (" + t + "/4)AB より、x座標は " + ax + " + (" + t + "/4)×(" + bx + "−(" + ax + ")) = " + (ax + (bx - ax) * t / 4) + "。",
      unit: "平面ベクトル｜ベクトルと図形",
      type,
      mixedEligible: true
    };
  }

  const ax = r(1, 4), ay = r(1, 4), bx = r(1, 4), by = r(1, 4);
  return {
    prompt: "ベクトル a = (" + ax + ", " + ay + ")、b = (" + bx + ", " + by + ") の内積を求めよ。",
    answers: [String(ax * bx + ay * by)],
    explanation: "内積は " + ax + "×" + bx + " + " + ay + "×" + by + " = " + (ax * bx + ay * by) + "。",
    unit: "平面ベクトル｜ベクトルの内積",
    type: "inner-product-angle",
    mixedEligible: true
  };
}


// ===================================
// 数学C：空間ベクトル（初期実装）
// ===================================

function mathBuildMathCSpaceVectorsQuestion(difficulty, index, mode) {
  const level = difficulty === "basic" ? 0 : difficulty === "standard" ? 1 : 2;
  const basicTypes = ["component-add", "scalar-multiply", "magnitude-square", "dot-product"];
  const allTypes = [...basicTypes, "distance-square", "midpoint", "position-vector", "perpendicular-condition", "linear-combination", "division-point", "vector-parameter", "projection-component"];
  const type = (level === 0 ? basicTypes : allTypes)[index % (level === 0 ? basicTypes : allTypes).length];
  const r = mathRandomInt;

  if (type === "component-add") {
    const a = [r(-4, 4), r(-4, 4), r(-4, 4)];
    const b = [r(-4, 4), r(-4, 4), r(-4, 4)];
    return { prompt: `空間ベクトル a = (${a.join(", ")})、b = (${b.join(", ")}) とする。a + b の z 成分を求めよ。`,
      answers: [String(a[2] + b[2])], explanation: `z成分は ${a[2]} + ${b[2]} = ${a[2] + b[2]}。`,
      unit: "空間ベクトル｜空間ベクトルの成分", type, mixedEligible: true };
  }
  if (type === "scalar-multiply") {
    const a = [r(-4, 4), r(-4, 4), r(-4, 4)], k = r(2, 4);
    return { prompt: `空間ベクトル a = (${a.join(", ")}) とする。${k}a の x 成分を求めよ。`,
      answers: [String(k * a[0])], explanation: `${k}×${a[0]} = ${k * a[0]}。`,
      unit: "空間ベクトル｜空間ベクトルの成分", type, mixedEligible: true };
  }
  if (type === "magnitude-square") {
    const a = [r(-4, 4), r(-4, 4), r(-4, 4)], value = a.reduce((sum, v) => sum + v * v, 0);
    return { prompt: `空間ベクトル a = (${a.join(", ")}) の大きさ |a| の2乗を求めよ。`,
      answers: [String(value)], explanation: `|a|² = ${a[0]}² + ${a[1]}² + ${a[2]}² = ${value}。`,
      unit: "空間ベクトル｜空間ベクトルの成分", type, mixedEligible: true };
  }
  if (type === "dot-product") {
    const a = [r(-3, 3), r(-3, 3), r(-3, 3)], b = [r(-3, 3), r(-3, 3), r(-3, 3)];
    const value = a.reduce((sum, v, i) => sum + v * b[i], 0);
    return { prompt: `a = (${a.join(", ")})、b = (${b.join(", ")}) の内積 a・b を求めよ。`,
      answers: [String(value)], explanation: `a・b = ${a[0]}×${b[0]} + ${a[1]}×${b[1]} + ${a[2]}×${b[2]} = ${value}。`,
      unit: "空間ベクトル｜空間ベクトルの内積", type, mixedEligible: true };
  }
  if (type === "distance-square") {
    const a = [r(-3, 3), r(-3, 3), r(-3, 3)], b = [r(-3, 3), r(-3, 3), r(-3, 3)];
    const d = b.map((v, i) => v - a[i]), value = d.reduce((sum, v) => sum + v * v, 0);
    return { prompt: `2点 A(${a.join(", ")})、B(${b.join(", ")}) 間の距離 AB の2乗を求めよ。`,
      answers: [String(value)], explanation: `AB² = ${d.map(v => `(${v})²`).join(" + ")} = ${value}。`,
      unit: "空間ベクトル｜空間の座標", type, mixedEligible: true };
  }
  if (type === "midpoint") {
    const a = [r(-4, 4), r(-4, 4), r(-4, 4)], b = [r(-4, 4), r(-4, 4), r(-4, 4)];
    const value = (a[2] + b[2]) / 2;
    return { prompt: `A(${a.join(", ")})、B(${b.join(", ")}) の中点の z 座標を求めよ。`,
      answers: [String(value)], explanation: `(${a[2]} + ${b[2]})/2 = ${value}。`,
      unit: "空間ベクトル｜位置ベクトル", type, mixedEligible: true };
  }
  if (type === "position-vector") {
    const a = [r(-3, 3), r(-3, 3), r(-3, 3)], b = [r(-3, 3), r(-3, 3), r(-3, 3)];
    return { prompt: `A(${a.join(", ")})、B(${b.join(", ")}) に対し、ベクトル AB の x 成分を求めよ。`,
      answers: [String(b[0] - a[0])], explanation: `AB = OB − OA より、x成分は ${b[0]} − (${a[0]}) = ${b[0] - a[0]}。`,
      unit: "空間ベクトル｜位置ベクトル", type, mixedEligible: true };
  }
  if (type === "perpendicular-condition") {
    const ax = r(1, 4), ay = r(-3, 3), az = r(-3, 3), by = r(-3, 3), bz = r(-3, 3);
    const value = -ay * by - az * bz;
    return { prompt: `a = (${ax}, ${ay}, ${az})、b = (x, ${by}, ${bz}) が垂直であるとき、x を求めよ。`,
      answers: [String(value / ax)], explanation: `a・b = 0 より ${ax}x + ${ay * by + az * bz} = 0。x = ${value / ax}。`,
      unit: "空間ベクトル｜空間ベクトルの内積", type, mixedEligible: true };
  }
  if (type === "linear-combination") {
    const a = [r(-3, 3), r(-3, 3), r(-3, 3)], b = [r(-3, 3), r(-3, 3), r(-3, 3)];
    const p = r(1, 3), q = r(1, 3), value = p * a[1] + q * b[1];
    return { prompt: `a = (${a.join(", ")}), b = (${b.join(", ")}) とする。${p}a + ${q}b の y 成分を求めよ。`,
      answers: [String(value)], explanation: `y成分は ${p}×${a[1]} + ${q}×${b[1]} = ${value}。`,
      unit: "空間ベクトル｜空間ベクトルの成分", type, mixedEligible: true };
  }
  if (type === "division-point") {
    const az = r(-4, 4), bz = r(-4, 4), m = r(1, 3), n = r(1, 3);
    const value = (n * az + m * bz) / (m + n);
    return { prompt: `A の z 座標が ${az}、B の z 座標が ${bz} である。P が AB を ${m}:${n} に内分するとき、P の z 座標を求めよ。`,
      answers: [String(value)], explanation: `(${n}×${az} + ${m}×${bz})/(${m}+${n}) = ${value}。`,
      unit: "空間ベクトル｜位置ベクトル", type, mixedEligible: true };
  }
  if (type === "vector-parameter") {
    const a = [r(-3, 3), r(-3, 3), r(-3, 3)], b = [r(-3, 3), r(-3, 3), r(-3, 3)];
    const value = (a[1] + b[1]) / 2;
    return { prompt: `P = A + (1/2)AB とする。A(${a.join(", ")})、B(${b.join(", ")}) のとき、P の y 座標を求めよ。`,
      answers: [String(value)], explanation: `PはABの中点なので、y座標は (${a[1]} + ${b[1]})/2 = ${value}。`,
      unit: "空間ベクトル｜ベクトルと図形", type, mixedEligible: true };
  }
  const a = [r(-3, 3), r(-3, 3), r(-3, 3)];
  return { prompt: `空間ベクトル a = (${a.join(", ")}) の x 成分を答えよ。`,
    answers: [String(a[0])], explanation: `x成分は ${a[0]}。`,
    unit: "空間ベクトル｜空間ベクトルの成分", type: "projection-component", mixedEligible: true };
}


// ===================================
// 数学C：複素数平面（初期実装）
// 短時間で数値採点できる基本問題を収録。
// ===================================

function mathBuildMathCComplexPlaneQuestion(difficulty, index, mode) {
  const level = difficulty === "basic" ? 0 : difficulty === "standard" ? 1 : 2;
  const basicTypes = ["real-part", "imaginary-part", "conjugate-imaginary", "modulus-square"];
  const allTypes = [
    ...basicTypes, "conjugate-real", "argument-axis", "polar-modulus",
    "polar-angle", "multiply-real", "multiply-imaginary",
    "de-moivre-real", "distance-square"
  ];
  const types = level === 0 ? basicTypes : allTypes;
  const type = types[index % types.length];
  const r = mathRandomInt;

  if (type === "real-part" || type === "imaginary-part" ||
      type === "conjugate-real" || type === "conjugate-imaginary") {
    const a = r(-8, 8), b = r(-8, 8);
    const conjugate = type.startsWith("conjugate");
    const imaginary = type.includes("imaginary");
    const answer = imaginary ? (conjugate ? -b : b) : a;
    const label = imaginary ? "虚部" : "実部";
    const shown = conjugate ? (a + (b < 0 ? " − " + Math.abs(b) : " + " + b) + "i の共役複素数") :
      (a + (b < 0 ? " − " + Math.abs(b) : " + " + b) + "i");
    return {
      prompt: shown + " の" + label + "を求めよ。",
      answers: [String(answer)],
      explanation: conjugate
        ? "共役複素数は " + a + (b < 0 ? " + " + Math.abs(b) : " − " + b) + "i。よって" + label + "は " + answer + "。"
        : "a + bi の実部は a、虚部は b。よって " + label + "は " + answer + "。",
      unit: "複素数平面｜複素数平面",
      type,
      mixedEligible: true
    };
  }

  if (type === "modulus-square") {
    const a = r(-7, 7), b = r(-7, 7), value = a * a + b * b;
    return {
      prompt: "複素数 z = " + a + (b < 0 ? " − " + Math.abs(b) : " + " + b) +
        "i について、|z|² の値を求めよ。",
      answers: [String(value)],
      explanation: "|z|² = a² + b² = " + a + "² + " + b + "² = " + value + "。",
      unit: "複素数平面｜複素数平面",
      type,
      mixedEligible: true
    };
  }

  if (type === "argument-axis" || type === "polar-angle") {
    const angles = [0, 90, 180, 270];
    const angle = angles[r(0, angles.length - 1)];
    const prompt = type === "argument-axis"
      ? "複素数 z = " + (angle === 0 ? "3" : angle === 90 ? "3i" : angle === 180 ? "−3" : "−3i") +
        " の偏角 θ を 0°以上360°未満で求めよ。"
      : "z = 2(cos " + angle + "° + i sin " + angle + "°) の偏角 θ を求めよ。";
    return {
      prompt,
      answers: [String(angle)],
      explanation: "複素数平面上の点の方向から、偏角は " + angle + "°。",
      unit: "複素数平面｜複素数の極形式",
      type,
      mixedEligible: true
    };
  }

  if (type === "polar-modulus") {
    const modulus = r(1, 9);
    const angle = [0, 90, 180, 270][r(0, 3)];
    return {
      prompt: "複素数 z = " + modulus + "(cos " + angle + "° + i sin " + angle +
        "°) の絶対値 |z| を求めよ。",
      answers: [String(modulus)],
      explanation: "極形式 z = r(cosθ+i sinθ) の絶対値は r。したがって " + modulus + "。",
      unit: "複素数平面｜複素数の極形式",
      type,
      mixedEligible: true
    };
  }

  if (type === "multiply-real" || type === "multiply-imaginary") {
    const a = r(-5, 5), b = r(-5, 5), c = r(-5, 5), d = r(-5, 5);
    const value = type === "multiply-real" ? a * c - b * d : a * d + b * c;
    const label = type === "multiply-real" ? "実部" : "虚部";
    return {
      prompt: "(" + a + (b < 0 ? " − " + Math.abs(b) : " + " + b) + "i)(" +
        c + (d < 0 ? " − " + Math.abs(d) : " + " + d) + "i) の" + label + "を求めよ。",
      answers: [String(value)],
      explanation: "(a+bi)(c+di) = (ac−bd) + (ad+bc)i より、" + label + "は " + value + "。",
      unit: "複素数平面｜複素数と図形",
      type,
      mixedEligible: true
    };
  }

  if (type === "de-moivre-real") {
    const angle = [0, 90, 180, 270][r(0, 3)];
    const exponent = r(2, 5);
    const resultAngle = (angle * exponent) % 360;
    const value = [1, 0, -1, 0][resultAngle / 90];
    return {
      prompt: "ド・モアブルの定理を用いて、(cos " + angle + "° + i sin " +
        angle + "°)^" + exponent + " の実部を求めよ。",
      answers: [String(value)],
      explanation: "(cosθ+i sinθ)^n = cos(nθ)+i sin(nθ)。実部は cos(" +
        angle + "°×" + exponent + ") = " + value + "。",
      unit: "複素数平面｜ド・モアブルの定理",
      type,
      mixedEligible: true
    };
  }

  const a = r(-5, 5), b = r(-5, 5);
  const value = a * a + b * b;
  return {
    prompt: "複素数平面上の点 A(" + a + ", " + b + ") と原点 O の距離 OA の2乗を求めよ。",
    answers: [String(value)],
    explanation: "OA² = " + a + "² + " + b + "² = " + value + "。",
    unit: "複素数平面｜複素数と図形",
    type: "distance-square",
    mixedEligible: true
  };
}


// ===================================
// 数学C：式と曲線（初期実装）
// 2次曲線・媒介変数・極座標の短答問題。
// ===================================

function mathBuildMathCEquationsCurvesQuestion(difficulty, index, mode) {
  const level = difficulty === "basic" ? 0 : difficulty === "standard" ? 1 : 2;
  const basic = [
    "parabola-focus", "parabola-directrix", "parabola-latus",
    "ellipse-c2", "ellipse-major", "ellipse-minor",
    "hyperbola-c2", "hyperbola-asymptote",
    "identify-parabola", "identify-ellipse", "identify-hyperbola", "ellipse-eccentricity"
  ];
  const standard = [
    ...basic, "parabola-vertex", "parabola-shift-focus", "parabola-coordinate",
    "ellipse-focus", "ellipse-center", "ellipse-axis-direction",
    "hyperbola-focus", "hyperbola-center", "hyperbola-axis",
    "ellipse-find-b2", "hyperbola-find-b2"
  ];
  const advanced = [
    ...standard, "parabola-equation", "ellipse-equation", "hyperbola-equation",
    "translated-parabola-focus", "translated-ellipse-focus",
    "hyperbola-shift-asymptote", "ellipse-point-coordinate",
    "parabola-point-coordinate", "conic-identification"
  ];
  const types = level === 0 ? basic : level === 1 ? standard : advanced;
  const type = types[index % types.length];
  const r = mathRandomInt;
  const make = (prompt, answer, explanation) => ({
    prompt, answers: [String(answer)], explanation,
    unit: "式と曲線｜2次曲線", type, mixedEligible: true
  });
  const triples = [[5, 4, 3], [13, 12, 5], [10, 8, 6], [17, 15, 8]];
  const triple = () => triples[r(0, triples.length - 1)];

  if (type.startsWith("parabola") || type === "identify-parabola" || type === "translated-parabola-focus") {
    const p = r(1, 8), h = r(-4, 4), k = r(-4, 4);
    if (type === "parabola-focus") return make("放物線y²=" + (4*p) + "xの焦点のx座標を求めよ。",
      p, "y²=4pxの焦点は(p,0)。よってx座標は" + p + "。");
    if (type === "parabola-directrix") return make("放物線y²=" + (4*p) + "xの準線をx=mとする。mを求めよ。",
      -p, "準線はx=−pなのでm=" + (-p) + "。");
    if (type === "parabola-latus") return make("放物線y²=" + (4*p) + "xの通径の長さを求めよ。",
      4*p, "通径の長さは4p=" + (4*p) + "。");
    if (type === "parabola-vertex") return make("(y−(" + k + "))²=" + (4*p) + "(x−(" + h + "))の頂点のy座標を求めよ。",
      k, "頂点は(" + h + "," + k + ")。");
    if (type === "parabola-shift-focus" || type === "translated-parabola-focus") return make("(y−(" + k + "))²=" + (4*p) +
      "(x−(" + h + "))の焦点のx座標を求めよ。",
      h+p, "焦点は頂点から右にpだけ進んだ(" + (h+p) + "," + k + ")。");
    if (type === "parabola-coordinate" || type === "parabola-point-coordinate") {
      const multiplier = r(-2, 2);
      const y = 2 * p * multiplier;
      const x = p * multiplier * multiplier;
      return make("放物線y²=" + (4*p) + "x上でy=" + y + "のとき、x座標を求めよ。",
        x, "y²=4pxよりx=y²/(4p)=" + (y*y) + "/" + (4*p) + "=" + x + "。");
    }
    if (type === "parabola-equation") return make("頂点(" + h + "," + k + ")、焦点(" + (h+p) + "," + k +
      ")の放物線を(y−k)²=A(x−h)と表す。Aを求めよ。",
      4*p, "焦点までの距離はpなのでA=4p=" + (4*p) + "。");
    if (type === "identify-parabola") return make("x²=" + (4*p) + "yが表す2次曲線の種類を答えよ。",
      "放物線", "x²=4pyの形なので放物線。");
  }

  if (type.startsWith("ellipse") || type === "identify-ellipse" || type === "translated-ellipse-focus") {
    const [a,b,c] = triple(), aa = a*a, bb = b*b;
    const h = r(-4,4), k = r(-4,4);
    if (type === "ellipse-c2") return make("楕円x²/" + aa + "+y²/" + bb + "=1の焦点距離cについてc²を求めよ。",
      c*c, "楕円ではc²=a²−b²=" + aa + "−" + bb + "=" + (c*c) + "。");
    if (type === "ellipse-major") return make("楕円x²/" + aa + "+y²/" + bb + "=1の長軸の長さを求めよ。",
      2*a, "a>bなので長軸の長さは2a=" + (2*a) + "。");
    if (type === "ellipse-minor") return make("楕円x²/" + aa + "+y²/" + bb + "=1の短軸の長さを求めよ。",
      2*b, "短軸の長さは2b=" + (2*b) + "。");
    if (type === "ellipse-eccentricity") return make("楕円x²/" + aa + "+y²/" + bb + "=1の離心率eを求めよ（分数でよい）。",
      mathFraction(c,a), "e=c/a=" + c + "/" + a + "=" + mathFraction(c,a) + "。");
    if (type === "ellipse-focus") return make("楕円x²/" + aa + "+y²/" + bb + "=1の焦点の正のx座標を求めよ。",
      c, "焦点距離c=√(a²−b²)=" + c + "。");
    if (type === "ellipse-center") return make("(x−(" + h + "))²/" + aa + "+(y−(" + k + "))²/" + bb +
      "=1の中心のx座標を求めよ。", h, "中心は(" + h + "," + k + ")。");
    if (type === "ellipse-axis-direction") return make("楕円x²/" + bb + "+y²/" + aa +
      "=1の長軸はx軸・y軸のどちらに平行か答えよ。",
      "y", "分母が大きいy方向が長軸。");
    if (type === "ellipse-find-b2") return make("焦点が(±" + c + ",0)、長半径が" + a +
      "の楕円をx²/" + aa + "+y²/B=1と表す。Bを求めよ。",
      bb, "c²=a²−b²よりb²=a²−c²=" + aa + "−" + c*c + "=" + bb + "。");
    if (type === "ellipse-equation") return make("焦点が(±" + c + ",0)、長半径が" + a +
      "の楕円について、x²/" + aa + "+y²/B=1のBを求めよ。",
      bb, "b²=a²−c²=" + aa + "−" + c*c + "=" + bb + "。");
    if (type === "translated-ellipse-focus") return make("(x−(" + h + "))²/" + aa +
      "+(y−(" + k + "))²/" + bb + "=1の焦点の正のx座標を求めよ。",
      h+c, "中心のx座標hに焦点距離cを加えて" + (h+c) + "。");
    if (type === "ellipse-point-coordinate") {
      const x = [0, a, -a][r(0, 2)];
      const answer = x === 0 ? bb : 0;
      return make("楕円x²/" + aa + "+y²/" + bb + "=1上でx=" + x + "のとき、y²を求めよ。",
        answer, "y²=b²(1−x²/a²)=" + bb + "×(1−" + (x*x) + "/" + aa + ")=" + answer + "。");
    }
    if (type === "identify-ellipse") return make("x²/" + aa + "+y²/" + bb +
      "=1が表す2次曲線の種類を答えよ。", "楕円", "x²とy²の係数がともに正で分母が異なる標準形なので楕円。");
  }

  if (type.startsWith("hyperbola") || type === "identify-hyperbola") {
    const [a,b,c] = triple(), aa = a*a, bb = b*b;
    const h = r(-4,4), k = r(-4,4);
    if (type === "hyperbola-c2") return make("双曲線x²/" + aa + "−y²/" + bb + "=1の焦点距離cについてc²を求めよ。",
      c*c, "双曲線ではc²=a²+b²=" + aa + "+" + bb + "=" + (c*c) + "。");
    if (type === "hyperbola-asymptote") return make("双曲線x²/" + aa + "−y²/" + bb +
      "=1の漸近線y=±(b/a)xの正の傾きを求めよ。",
      mathFraction(b,a), "漸近線の正の傾きはb/a=" + mathFraction(b,a) + "。");
    if (type === "hyperbola-focus") return make("双曲線x²/" + aa + "−y²/" + bb + "=1の焦点の正のx座標を求めよ。",
      c, "焦点距離c=√(a²+b²)=" + c + "。");
    if (type === "hyperbola-center") return make("(x−(" + h + "))²/" + aa + "−(y−(" + k + "))²/" + bb +
      "=1の中心のy座標を求めよ。", k, "中心は(" + h + "," + k + ")。");
    if (type === "hyperbola-axis") return make("双曲線x²/" + aa + "−y²/" + bb + "=1の実軸の長さを求めよ。",
      2*a, "実軸の長さは2a=" + (2*a) + "。");
    if (type === "hyperbola-find-b2" || type === "hyperbola-equation") return make("双曲線x²/" + aa +
      "−y²/B=1の焦点距離が" + c + "である。Bを求めよ。",
      bb, "c²=a²+b²よりb²=c²−a²=" + c*c + "−" + aa + "=" + bb + "。");
    if (type === "hyperbola-shift-asymptote") return make("(x−(" + h + "))²/" + aa +
      "−(y−(" + k + "))²/" + bb + "=1の漸近線の正の傾きを求めよ。",
      mathFraction(b,a), "平行移動しても傾きは変わらずb/a=" + mathFraction(b,a) + "。");
    if (type === "identify-hyperbola") return make("x²/" + aa + "−y²/" + bb +
      "=1が表す2次曲線の種類を答えよ。", "双曲線", "x²とy²の項の符号が異なる標準形なので双曲線。");
  }

  if (type === "conic-identification") {
    const kind = ["放物線","楕円","双曲線"][r(0,2)];
    const prompt = kind === "放物線" ? "y²=8x" : kind === "楕円" ? "x²/25+y²/16=1" : "x²/25−y²/16=1";
    return make("方程式 " + prompt + " が表す2次曲線の種類を答えよ。",
      kind, "標準形を見分けると " + kind + "。");
  }

  return make("楕円x²/25+y²/16=1の焦点距離cを求めよ。",
    3, "c²=25−16=9よりc=3。");
}
