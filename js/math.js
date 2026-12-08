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

function mathBuildQuestion(difficulty, index) {
  const types = ["expand", "factor", "radical", "absolute", "inequality"];
  const type = types[index % types.length];
  const level = difficulty;

  if (type === "expand") {
    let a, b, c, d;
    if (level === "basic") {
      a = 1; b = mathRandomInt(1, 5); c = 1; d = mathRandomInt(1, 5);
    } else if (level === "standard") {
      a = 1; b = mathRandomInt(-6, 6) || 2; c = 1; d = mathRandomInt(-6, 6) || -3;
    } else {
      a = mathRandomInt(2, 4); b = mathRandomInt(-7, 7) || 3;
      c = mathRandomInt(2, 4); d = mathRandomInt(-7, 7) || -2;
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
      a = mathRandomInt(2, 4); c = 1;
      b = mathRandomInt(-6, 6) || 2; d = mathRandomInt(-6, 6) || -3;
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

  if (type === "radical") {
    const outside = mathRandomInt(2, level === "advanced" ? 9 : level === "standard" ? 7 : 5);
    const options = [2, 3, 5, 6, 7, 10, 11, 13];
    const inside = options[mathRandomInt(0, options.length - 1)];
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

function mathIsCorrect(input, acceptedAnswers) {
  const normalized = mathNormalizeAnswer(input);
  if (!normalized) return false;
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
  if (selectedUnits.some(unit => unit !== "math1-expression")) {
    alert("現在は数ⅠA「数と式」のみ対応しています。");
    return;
  }

  mathLastSettings = { selectedUnits, count, difficulties, mode };
  mathReviewMode = false;
  mathCurrentQuestions = Array.from({ length: count }, (_, index) => {
    const difficulty = difficulties[index % difficulties.length];
    const question = mathBuildQuestion(difficulty, index);
    return {
      ...question,
      difficulty,
      userAnswer: "",
      result: null
    };
  });
  mathCurrentQuestions = mathShuffle(mathCurrentQuestions);
  renderMathQuestions();
}

function createMathReviewItem(question, index = 0) {
  return {
    id: `math:${encodeURIComponent(question.prompt)}`,
    type: "math",
    prompt: question.prompt,
    answer: question.answers[0],
    answers: [...question.answers],
    explanation: question.explanation,
    subject: "数学",
    category: "数ⅠA・数と式",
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
    const difficultyLabels = { basic: "基礎", standard: "標準", advanced: "応用" };
    meta.textContent = `${difficultyLabels[question.difficulty]}｜${question.unit.split("｜")[1]}`;
    heading.append(number, meta);

    const prompt = document.createElement("p");
    prompt.className = "math-question-prompt";
    prompt.textContent = question.prompt;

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

    const bookmark = document.createElement("button");
    bookmark.type = "button";
    bookmark.className = "review-bookmark-button";
    bookmark.textContent = "☆ 復習リストに保存";
    initializeReviewButton(bookmark, createMathReviewItem(question, index));

    card.append(heading, prompt, label, bookmark);
    list.appendChild(card);
  });

  document.getElementById("math-result-area").hidden = true;
  document.getElementById("math-answer-form").hidden = false;
  document.getElementById("math-exercise-title").textContent = "数ⅠA｜数と式";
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
    } else if (mathIsCorrect(question.userAnswer, question.answers)) {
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

  const session = {
    startedAt: new Date(mathStartedAt).toISOString(),
    endedAt,
    material: "数学",
    materialId: "builtin-math",
    subject: "数学",
    category: "数ⅠA・数と式",
    units: ["数と式"],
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
    prompt.textContent = question.prompt;

    const user = document.createElement("p");
    user.textContent = `あなたの解答：${question.userAnswer || "（未回答）"}`;

    const answer = document.createElement("p");
    answer.textContent = `解答例：${question.answers[0]}`;

    const explanation = document.createElement("p");
    explanation.textContent = `解説：${question.explanation}`;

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
