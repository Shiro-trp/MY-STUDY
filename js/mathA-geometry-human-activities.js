"use strict";

// ===================================
// 数A「図形の性質」問題生成
// ===================================

function mathBuildGeometryQuestion(level, index, mode) {
  const pools = {
    mixed: {
      basic: ["angleSum", "isosceles", "centroid", "angleBisector", "inscribedAngle", "chordBisector"],
      standard: ["cyclicQuadrilateral", "intersectingChords", "tangentChord", "cevians", "circlePower", "triangleRatio"],
      advanced: ["menelaus", "ceva", "tangentSecant", "chordPower", "cyclicAngle", "centroidComposite"]
    },
    unit: {
      basic: ["angleSum", "isosceles", "centroid", "angleBisector", "inscribedAngle", "chordBisector"],
      standard: ["cyclicQuadrilateral", "intersectingChords", "tangentChord", "cevians", "circlePower", "triangleRatio"],
      advanced: ["menelaus", "ceva", "tangentSecant", "chordPower", "cyclicAngle", "centroidComposite"]
    }
  };
  const type = pools[mode === "unit" ? "unit" : "mixed"][level][index % 6];
  const r = mathRandomInt;
  const base = "図形の性質｜";
  const make = (prompt, answer, explanation, topic, answerType = "expression") => ({
    prompt, answers: [String(answer)], answerType, explanation,
    unit: base + topic, type
  });

  if (type === "angleSum") {
    const a = r(35, 75), b = r(35, 75), c = 180 - a - b;
    return make("三角形ABCで、∠A = " + a + "°、∠B = " + b + "°である。∠Cの大きさを求めよ。", c,
      "三角形の内角の和は180°。∠C = 180° − " + a + "° − " + b + "° = " + c + "°。", "三角形の内角と外角");
  }
  if (type === "isosceles") {
    const vertex = r(30, 100), answer = (180 - vertex) / 2;
    return make("AB = ACの二等辺三角形ABCで、頂角∠A = " + vertex + "°である。底角∠Bの大きさを求めよ。", answer,
      "二等辺三角形の底角は等しい。∠B = (180° − " + vertex + "°) ÷ 2 = " + answer + "°。", "二等辺三角形");
  }
  if (type === "centroid") {
    const median = r(3, 10) * 3, answer = median * 2 / 3;
    return make("三角形ABCの中線AMの長さが" + median + " cmである。重心Gについて、AGの長さを求めよ。",
      answer, "重心は中線を頂点側から2：1に内分する。AG = " + median + " × 2/3 = " + answer + " cm。", "三角形の重心");
  }
  if (type === "angleBisector") {
    const ratio = r(2, 4), ab = r(2, 5), ac = ab * ratio, bd = r(2, 6), dc = bd * ratio;
    return make("三角形ABCで、ADは∠Aの二等分線であり、Dは辺BC上にある。AB = " + ab +
      " cm、AC = " + ac + " cm、BD = " + bd + " cmのとき、DCの長さを求めよ。",
      dc, "角の二等分線の定理より BD：DC = AB：AC = 1：" + ratio +
      "。したがって DC = " + bd + " × " + ratio + " = " + dc + " cm。", "角の二等分線と比");
  }
  if (type === "inscribedAngle") {
    const angle = [30, 35, 40, 45, 50, 60, 70][r(0, 6)];
    return make("円Oで、弧ABに対する中心角∠AOBが" + angle * 2 + "°である。この弧ABに対する円周角∠ACBを求めよ。",
      angle, "同じ弧に対する円周角は中心角の半分。∠ACB = " + (angle * 2) + "° ÷ 2 = " + angle + "°。", "円周角の定理");
  }
  if (type === "chordBisector") {
    const x = r(3, 9), radius = x + r(2, 5);
    return make("円の中心Oから弦ABに垂線OMを下ろした。OMは弦ABを二等分する。AM = " +
      x + " cmのとき、ABの長さを求めよ。", 2 * x,
      "円の中心から弦に下ろした垂線は弦を二等分する。AB = 2AM = " + (2 * x) + " cm。", "円と弦");
  }
  if (type === "cyclicQuadrilateral") {
    const a = r(65, 115), answer = 180 - a;
    return make("円に内接する四角形ABCDで、∠A = " + a + "°である。対角∠Cの大きさを求めよ。",
      answer, "円に内接する四角形の対角の和は180°。∠C = 180° − " + a + "° = " + answer + "°。", "円に内接する四角形");
  }
  if (type === "intersectingChords") {
    const a = r(2, 6), b = r(3, 7), c = r(2, 6), d = a * b / c;
    const safeD = Number.isInteger(d) ? d : a * b;
    const safeC = Number.isInteger(d) ? c : 1;
    return make("円の内部で2本の弦AB、CDが点Pで交わる。PA = " + a + " cm、PB = " + b +
      " cm、PC = " + safeC + " cmのとき、PDの長さを求めよ。",
      safeD, "方べきの定理より PA × PB = PC × PD。PD = " + a + " × " + b + " ÷ " + safeC +
      " = " + safeD + " cm。", "方べきの定理");
  }
  if (type === "tangentChord") {
    const angle = [25, 30, 35, 40, 45, 55, 60][r(0, 6)];
    return make("円の点Aにおける接線と弦ABのなす角が" + angle +
      "°である。弦ABに対する円周角∠ACBの大きさを求めよ。",
      angle, "接線と弦のなす角は、その弦に対する円周角に等しい。答えは" + angle + "°。", "接線と弦のつくる角");
  }
  if (type === "cevians") {
    const a = r(2, 5), ratio = r(2, 4), b = a * ratio;
    return make("三角形ABCで、Dは辺BC上にあり、ADは∠Aの二等分線である。AB = " + a +
      " cm、AC = " + b + " cm、BD = 3 cmのとき、DCの長さを求めよ。",
      3 * ratio, "角の二等分線の定理より BD：DC = AB：AC = 1：" + ratio +
      "。よって DC = 3 × " + ratio + " = " + (3 * ratio) + " cm。", "三角形の辺の比");
  }
  if (type === "circlePower") {
    const near = [1, 2, 3, 4][r(0, 3)], far = near + [3, 5, 8, 12][r(0, 3)];
    const external = r(1, 3), tangentSquared = external * (external + far);
    const tangent = Math.sqrt(tangentSquared);
    const use = Number.isInteger(tangent) ? tangent : Math.sqrt(4 * 9);
    const p = Number.isInteger(tangent) ? external : 2;
    const q = Number.isInteger(tangent) ? external + far : 18;
    const ans = Math.sqrt(p * q);
    return make("円の外部の点Pから引いた接線の長さをx cmとする。また、Pを通る割線が円と交わる点をA、Bとし、PA = " +
      p + " cm、PB = " + q + " cmである。接線の長さxを求めよ。",
      ans, "方べきの定理より x² = PA × PB = " + p + " × " + q + " = " +
      (p * q) + "。したがって x = " + ans + " cm。", "方べきの定理");
  }
  if (type === "triangleRatio") {
    const a = r(2, 5), b = r(2, 5), answer = a + b;
    return make("三角形ABCで、D、E、Fはそれぞれ辺BC、CA、ABの中点である。中点連結定理より、DEの長さはBCの長さの何倍か。小数ではなく分数で答えよ。",
      "1/2", "三角形の2辺の中点を結ぶ線分は、残りの1辺に平行で、その長さは半分。答えは1/2。", "中点連結定理");
  }
  if (type === "menelaus") {
    return make("三角形ABCを直線が辺AB、BC、CAまたはその延長とそれぞれF、D、Eで交わる。メネラウスの定理より、(AF/FB) × (BD/DC) × (CE/EA) の値を求めよ。",
      1, "メネラウスの定理より、3つの比の積は1。", "メネラウスの定理");
  }
  if (type === "ceva") {
    const yes = index % 2 === 0;
    return make("三角形ABCで、DはBC上、EはCA上、FはAB上にある。AD、BE、CFが1点で交わる条件は、(BD/DC) × (CE/EA) × (AF/FB) = 1 である。この条件は正しいか。真または偽で答えよ。",
      yes ? "真" : "真", "チェバの定理より、3本の線分が1点で交わるための条件は比の積が1となること。", "チェバの定理", "truth");
  }
  if (type === "tangentSecant") {
    return make("円の外部の点Pから接線PTと割線PABを引いた。PA = 4 cm、PB = 9 cmのとき、接線PTの長さを求めよ。",
      6, "接線と割線の方べきより PT² = PA × PB = 4 × 9 = 36。PT = 6 cm。", "接線と割線の方べき");
  }
  if (type === "chordPower") {
    const a = r(2, 5), b = r(3, 6), c = r(2, 4), d = a * b / c;
    const divisor = Number.isInteger(d) ? c : 1;
    const answer = Number.isInteger(d) ? d : a * b;
    return make("円の内部で弦ABと弦CDが点Pで交わる。PA = " + a + " cm、PB = " + b +
      " cm、PC = " + divisor + " cmのとき、PDの長さを求めよ。",
      answer, "方べきの定理より PA × PB = PC × PD。PD = " + a + " × " + b + " ÷ " + divisor +
      " = " + answer + " cm。", "弦の交点と方べき");
  }
  if (type === "cyclicAngle") {
    const a = r(40, 130), b = 180 - a;
    return make("円に内接する四角形ABCDで、∠A = " + a +
      "°である。∠Cの大きさを求めよ。また、∠Cが" + b + "°である理由を説明する定理名を答える必要はない。",
      b, "円に内接する四角形の対角の和は180°なので、∠C = 180° − " + a + "° = " + b + "°。", "円に内接する四角形の応用");
  }
  return make("三角形ABCの中線AM上に重心Gがある。AG = 10 cmのとき、GMの長さを求めよ。",
    5, "重心は中線を頂点側から2：1に内分する。AG：GM = 2：1より、GM = 10 ÷ 2 = 5 cm。", "重心の性質の応用");
}

// ===================================
// 数A「数学と人間の活動」問題生成
// ===================================

function mathBuildHumanActivitiesQuestion(level, index, mode) {
  const pools = {
    basic: ["gcd", "lcm", "divisors", "remainder", "baseConvert", "divisibility"],
    standard: ["euclidean", "linearCombination", "baseConvert", "modular", "integerEquation", "coordinate"],
    advanced: ["diophantine", "modularPower", "baseConvert", "euclideanReverse", "divisorCount", "integerReasoning"]
  };
  const type = pools[level][index % pools[level].length];
  const r = mathRandomInt;
  const base = "数学と人間の活動｜";
  const make = (prompt, answer, explanation, topic, answerType = "expression") => ({
    prompt, answers: [String(answer)], answerType, explanation,
    unit: base + topic, type
  });
  const gcd = (a, b) => {
    while (b) [a, b] = [b, a % b];
    return Math.abs(a);
  };
  const toBase = (n, b) => {
    let result = "";
    while (n > 0) {
      result = String(n % b) + result;
      n = Math.floor(n / b);
    }
    return result || "0";
  };

  if (type === "gcd") {
    const a = r(3, 9) * r(3, 8), b = r(2, 8) * r(3, 8), answer = gcd(a, b);
    return make("整数" + a + "と" + b + "の最大公約数を求めよ。", answer,
      "共通の約数のうち最大のものは" + answer + "。ユークリッドの互除法でも求められる。", "約数と倍数");
  }
  if (type === "lcm") {
    const a = r(2, 8), b = r(2, 8), common = r(2, 5), x = a * common, y = b * common;
    const answer = x * y / gcd(x, y);
    return make("整数" + x + "と" + y + "の最小公倍数を求めよ。", answer,
      "最小公倍数 = 2数の積 ÷ 最大公約数。最大公約数は" + gcd(x, y) +
      "なので、" + x + " × " + y + " ÷ " + gcd(x, y) + " = " + answer + "。", "約数と倍数");
  }
  if (type === "divisors") {
    const p = [2, 3, 5, 7][r(0, 3)], q = [2, 3, 5, 7].filter(value => value !== p)[r(0, 2)], answer = 3 * 4;
    return make("整数N = " + p + "² × " + q + "³の正の約数は全部で何個あるか。", answer,
      "素因数分解がp²q³の形なら、正の約数の個数は(2+1)(3+1) = " + answer + "個。", "素因数分解と約数の個数");
  }
  if (type === "remainder") {
    const divisor = r(3, 9), quotient = r(4, 15), rem = r(0, divisor - 1), n = divisor * quotient + rem;
    return make("整数" + n + "を" + divisor + "で割ったときの余りを求めよ。", rem,
      "割り算の関係 n = dq + r より、" + n + " = " + divisor + " × " + quotient + " + " + rem + "。余りは" + rem + "。", "整数の割り算と余り");
  }
  if (type === "baseConvert") {
    const b = [2, 3, 4, 5, 6][r(0, 4)], n = r(20, 150), answer = toBase(n, b);
    return make("10進法で表された" + n + "を" + b + "進法で表せ。", answer,
      n + "を" + b + "で繰り返し割り、余りを逆順に並べる。答えは" + answer + "。", "n進法");
  }
  if (type === "divisibility") {
    const a = r(2, 9), k = r(2, 8), n = a * k;
    return make("整数nが" + n + "の倍数ならば、nは" + a + "の倍数である。この命題は常に正しいか。真または偽で答えよ。",
      "真", n + "は" + a + "の倍数なので、" + n + "の倍数は必ず" + a + "の倍数。", "倍数の性質", "truth");
  }
  if (type === "euclidean") {
    const g = r(2, 8), a = r(3, 9), b = r(2, 8), x = a * g, y = b * g, answer = gcd(x, y);
    return make("ユークリッドの互除法を用いて、" + x + "と" + y + "の最大公約数を求めよ。", answer,
      x + " = " + y + " × " + Math.floor(x / y) + " + " + (x % y) +
      " のように余りを求め、余りが0になるまで続ける。最大公約数は" + answer + "。", "ユークリッドの互除法");
  }
  if (type === "linearCombination") {
    const a = r(2, 7), b = r(2, 7), g = gcd(a, b), answer = g;
    return make("整数a、bの最大公約数が" + answer + "であるとき、ax + by = " + answer +
      "を満たす整数x、yが存在する。この内容を表す定理として正しいか。真または偽で答えよ。",
      "真", "ベズーの等式より、最大公約数はax + byの形で表せる。", "最大公約数と一次不定方程式", "truth");
  }
  if (type === "modular") {
    const m = r(3, 9), a = r(0, m - 1), b = r(0, m - 1), answer = (a + b) % m;
    return make("整数Aを" + m + "で割った余りが" + a + "、整数Bを" + m +
      "で割った余りが" + b + "である。A + Bを" + m + "で割った余りを求めよ。",
      answer, "余りの計算では、" + a + "と" + b + "を足し、必要なら" + m +
      "を引く。(" + a + " + " + b + ") ÷ " + m + " の余りは" + answer + "。", "整数の性質と余り");
  }
  if (type === "integerEquation") {
    const x = r(2, 8), y = r(2, 8), a = r(2, 5), b = r(2, 5), c = a * x + b * y;
    return make("方程式" + a + "x + " + b + "y = " + c + "を満たす正の整数の組(x, y)として、次のうち1つを答えよ。xの値を求めよ。ただし、y = " + y + "とする。",
      x, "y = " + y + "を代入すると" + a + "x + " + (b * y) + " = " + c + "。よってx = " + x + "。", "一次不定方程式");
  }
  if (type === "coordinate") {
    const x1 = r(-5, 5), y1 = r(-5, 5), x2 = x1 + r(3, 7), y2 = y1 + r(3, 7);
    const dx = x2 - x1, dy = y2 - y1, answer = dx * dx + dy * dy;
    return make("座標平面上の2点A(" + x1 + ", " + y1 + ")、B(" + x2 + ", " + y2 +
      ")について、AB²の値を求めよ。", answer,
      "2点間の距離の公式より AB² = (" + dx + ")² + (" + dy + ")² = " + answer + "。", "座標と整数");
  }
  if (type === "diophantine") {
    const a = r(2, 5), b = r(2, 5), x0 = r(1, 4), y0 = r(1, 4), c = a * x0 + b * y0;
    let count = 0;
    for (let x = 1; x <= c / a; x++) {
      for (let y = 1; y <= c / b; y++) if (a * x + b * y === c) count++;
    }
    return make("正の整数x、yについて、" + a + "x + " + b + "y = " + c +
      "を満たす組(x, y)は何組あるか。", count,
      "x、yを正の整数として順に調べると、条件を満たす組は" + count + "組。", "一次不定方程式の整数解");
  }
  if (type === "modularPower") {
    const a = r(2, 8), n = r(2, 5), m = r(3, 9);
    let value = 1;
    for (let i = 0; i < n; i++) value = value * a % m;
    return make(a + "^" + n + "を" + m + "で割った余りを求めよ。", value,
      "積を計算するたびに" + m + "で割った余りに置き換える。答えは" + value + "。", "余りの周期性");
  }
  if (type === "euclideanReverse") {
    const a = r(3, 8), b = r(2, 7), g = gcd(a, b), x = a * g, y = b * g, answer = gcd(x, y);
    return make(x + "と" + y + "の最大公約数を求めよ。", answer,
      "ユークリッドの互除法を用いる。最大公約数は" + g + "。", "ユークリッドの互除法の応用");
  }
  if (type === "divisorCount") {
    const p = [2, 3, 5][r(0, 2)], q = [2, 3, 5, 7].filter(value => value !== p)[r(0, 2)], e = r(2, 4), f = r(1, 3);
    const answer = (e + 1) * (f + 1);
    return make("N = " + p + "^" + e + " × " + q + "^" + f + "と素因数分解される。Nの正の約数の個数を求めよ。",
      answer, "指数に1を加えた数の積。( " + e + " + 1)( " + f + " + 1) = " + answer + "個。", "素因数分解の応用");
  }
  const n = r(2, 8), answer = n % 2 === 0 ? "真" : "偽";
  return make("整数nが奇数であるとき、n²も必ず奇数になる。この命題は正しいか。真または偽で答えよ。",
    "真", "奇数を2k+1と表すと、n² = 4k²+4k+1 = 2(2k²+2k)+1となり奇数。", "整数の性質を説明する", "truth");
}
