"use strict";

// ===================================
// MY STUDY 数学問題生成・一括採点
// 初期対応：数ⅠA「数と式」
// ===================================

let mathCurrentQuestions = [];
let mathStartedAt = null;
let mathLastSettings = null;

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

function mathBuildQuestion(difficulty, index) {
  const types = ["expand", "factor", "radical", "absolute", "inequality"];
  const type = types[index % types.length];
  const level = difficulty;

  if (type === "expand") {
    const a = mathRandomInt(level === "basic" ? 1 : 2, level === "advanced" ? 9 : 6);
    const b = mathRandomInt(level === "basic" ? 1 : 2, level === "advanced" ? 9 : 6);
    const sum = a + b;
    const product = a * b;
    const sign = Math.random() < 0.5 ? 1 : -1;
    const signedB = b * sign;
    const middle = a + signedB;
    const answer = middle === 0
      ? `x^2 + ${product * sign}`
      : `x^2 ${middle > 0 ? "+" : "-"} ${Math.abs(middle)}x ${product * sign >= 0 ? "+" : "-"} ${Math.abs(product * sign)}`;
    return {
      prompt: `次の式を展開せよ。\n(x + ${a})(x ${signedB >= 0 ? "+" : "-"} ${Math.abs(signedB)})`,
      answers: [answer],
      explanation: `分配法則より x² + (${a} ${signedB >= 0 ? "+" : "-"} ${Math.abs(signedB)})x + ${a * signedB}。`,
      unit: "数と式｜展開・因数分解",
      type
    };
  }

  if (type === "factor") {
    const a = mathRandomInt(1, level === "advanced" ? 9 : 6);
    const b = mathRandomInt(1, level === "advanced" ? 9 : 6);
    const sum = a + b;
    const product = a * b;
    const answer = `(x+${a})(x+${b})`;
    return {
      prompt: `次の式を因数分解せよ。\nx² + ${sum}x + ${product}`,
      answers: [answer, `(x+${b})(x+${a})`],
      explanation: `積が ${product}、和が ${sum} となる2数は ${a} と ${b}。したがって (x+${a})(x+${b})。`,
      unit: "数と式｜展開・因数分解",
      type
    };
  }

  if (type === "radical") {
    const outside = mathRandomInt(2, level === "advanced" ? 8 : 5);
    const inside = [2, 3, 5, 6, 7, 10, 11, 13][mathRandomInt(0, 7)];
    const radicand = outside * outside * inside;
    const answer = `${outside}√${inside}`;
    return {
      prompt: `次の平方根を簡単にせよ。\n√${radicand}`,
      answers: [answer, `${outside}√(${inside})`, `${outside}sqrt(${inside})`],
      explanation: `√${radicand} = √(${outside}²×${inside}) = ${outside}√${inside}。`,
      unit: "数と式｜実数・平方根",
      type
    };
  }

  if (type === "absolute") {
    const center = mathRandomInt(-5, 5);
    const distance = mathRandomInt(1, level === "advanced" ? 9 : 6);
    const left = center - distance;
    const right = center + distance;
    const expression = center >= 0 ? `x-${center}` : `x+${Math.abs(center)}`;
    return {
      prompt: `方程式 | ${expression} | = ${distance} を解け。\n解は x= を用いて2つ答えること。`,
      answers: [`x=${left},${right}`, `${left},${right}`, `x=${right},${left}`, `${right},${left}`],
      explanation: `絶対値の定義より ${expression}=${distance} または ${expression}=-${distance}。よって x=${left}, ${right}。`,
      unit: "数と式｜絶対値",
      type
    };
  }

  const coefficient = mathRandomInt(1, level === "advanced" ? 7 : 4);
  const solution = mathRandomInt(-6, 8);
  const constant = mathRandomInt(-8, 8);
  const rightSide = coefficient * solution + constant;
  const relation = Math.random() < 0.5 ? "<" : ">";
  const answerRelation = relation;
  const answer = `x${answerRelation}${solution}`;
  const term = constant >= 0 ? `+${constant}` : `-${Math.abs(constant)}`;
  return {
    prompt: `次の不等式を解け。\n${coefficient}x ${term} ${relation} ${rightSide}`,
    answers: [answer],
    explanation: `両辺から ${constant} を引き、正の数 ${coefficient} で割る。${coefficient} が正なので不等号の向きは変わらず、${answer}。`,
    unit: "数と式｜一次不等式",
    type
  };
}

function mathNormalizeAnswer(value) {
  return String(value ?? "")
    .toLowerCase()
    .replace(/[\s　]/g, "")
    .replace(/[０-９]/g, char => String.fromCharCode(char.charCodeAt(0) - 0xFEE0))
    .replace(/ｘ/g, "x")
    .replace(/×/g, "*")
    .replace(/＋/g, "+")
    .replace(/－|−/g, "-")
    .replace(/＝/g, "=")
    .replace(/²/g, "^2")
    .replace(/√\(/g, "sqrt(")
    .replace(/√/g, "sqrt")
    .replace(/\*/g, "");
}

function mathIsCorrect(input, acceptedAnswers) {
  const normalized = mathNormalizeAnswer(input);
  if (!normalized) return false;
  return acceptedAnswers.some(answer =>
    normalized === mathNormalizeAnswer(answer)
  );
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
  mathCurrentQuestions = Array.from({ length: count }, (_, index) => {
    const difficulty = difficulties[index % difficulties.length];
    const question = mathBuildQuestion(difficulty, index);
    return { ...question, difficulty, userAnswer: "", result: null };
  });
  mathCurrentQuestions = mathShuffle(mathCurrentQuestions);
  renderMathQuestions();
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

    card.append(heading, prompt, label);
    list.appendChild(card);
  });

  document.getElementById("math-result-area").hidden = true;
  document.getElementById("math-answer-form").hidden = false;
  document.getElementById("math-exercise-title").textContent = "数ⅠA｜数と式";
  document.getElementById("math-exercise-description").textContent =
    `${mathCurrentQuestions.length}問｜すべて解答してからまとめて採点`;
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
    incorrectCount: incorrectCount + unansweredCount,
    timeoutCount: 0,
    questions: mathCurrentQuestions.map((question, index) => ({
      id: `math-${Date.now()}-${index}`,
      word: question.prompt,
      meaning: question.answers[0],
      unit: question.unit,
      result: question.result === "correct" ? "correct" : "incorrect",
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

    card.append(title, prompt, user, answer, explanation);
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
