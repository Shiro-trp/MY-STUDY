"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const contextMath = Object.create(Math);
let randomState = 1;
contextMath.random = () => {
  randomState = (randomState * 1664525 + 1013904223) >>> 0;
  return randomState / 0x100000000;
};

const documentStub = {
  querySelectorAll: () => [],
  getElementById: () => ({ addEventListener() {} })
};
const context = vm.createContext({
  Math: contextMath,
  console,
  document: documentStub,
  returnToExerciseSettings() {},
  submitMathAnswers() {},
  exitMathExercise() {},
  returnFromExerciseResult() {},
  renderMathQuestions() {}
});
const sourceFiles = [
  "js/math.js",
  "js/math2.js",
  "js/math-counting-probability.js",
  "js/math-data-analysis.js",
  "js/mathA-geometry-human-activities.js"
];

for (const file of sourceFiles) {
  const source = fs.readFileSync(path.join(root, file), "utf8");
  vm.runInContext(source, context, { filename: file });
}

const units = [
  "math1-expression",
  "math1-sets",
  "math1-quadratic",
  "math1-trigonometry",
  "math1-data-analysis",
  "mathA-counting-probability",
  "mathA-geometry",
  "mathA-human-activities",
  "math2-expression-proof",
  "math2-complex-equations",
  "math2-coordinate-geometry",
  "math2-trigonometry",
  "math2-exponential-logarithms",
  "math2-differentiation-integration",
  "mathB-sequences",
  "mathB-statistics",
  "mathB-statistics-sample-mean",
  "mathB-statistics-estimation",
  "mathB-statistics-hypothesis",
  "math3-functions",
  "math3-limits",
  "math3-differentiation",
  "math3-integration",
  "mathC-plane-vectors",
  "mathC-space-vectors",
  "mathC-complex-plane",
  "mathC-equations-curves"
];

const difficulties = ["basic", "standard", "advanced"];
let checked = 0;

for (let seed = 1; seed <= 4; seed++) {
  randomState = seed;
  for (const unit of units) {
    for (const difficulty of difficulties) {
      for (let index = 0; index < 36; index++) {
        const question = context.mathBuildQuestion(difficulty, index, unit, "unit");
        const label = `${unit}/${difficulty}/index=${index}/seed=${seed}`;

        assert.ok(question && typeof question === "object", `${label}: 問題が生成される`);
        assert.equal(typeof question.prompt, "string", `${label}: 問題文が文字列`);
        assert.ok(question.prompt.trim().length > 0, `${label}: 問題文が空でない`);
        assert.ok(Array.isArray(question.answers) && question.answers.length > 0,
          `${label}: 正答配列がある`);
        assert.ok(String(question.answers[0]).length > 0, `${label}: 正答が空でない`);
        assert.equal(typeof question.explanation, "string", `${label}: 解説がある`);
        assert.ok(question.explanation.trim().length > 0, `${label}: 解説が空でない`);
        assert.equal(typeof question.mixedEligible, "boolean",
          `${label}: 小問集合の適格性が明示されている`);
        if (difficulty === "advanced") {
          assert.equal(question.advancedChallenge, true,
            `${label}: 発展専用の複合問題が生成される`);
        }
        assert.equal(
          context.mathIsCorrect(question.answers[0], question.answers, question),
          true,
          `${label}: 生成された正答を自動採点が正解と判定する`
        );
        assert.equal(
          context.mathIsCorrect("__invalid_answer__", question.answers, question),
          false,
          `${label}: 明らかな誤答を自動採点が不正解と判定する`
        );
        checked++;
      }
    }
  }
}

for (const unit of units) {
  const prompts = new Set();
  for (let index = 0; index < 12; index++) {
    prompts.add(context.mathBuildQuestion("advanced", index, unit, "unit").prompt);
  }
  assert.ok(prompts.size > 1, `${unit}: 発展問題が複数パターン生成される`);
}

assert.equal(
  context.mathBuildQuestion("advanced", 0, "mathA-geometry", "unit").mixedEligible,
  false,
  "図形の性質は発展問題でも小問集合に混ぜない"
);

// 統計的な推測は分野別に選択でき、難易度ごとに問題形式が重複しないことを確認
const statisticsUnits = ["mathB-statistics", "mathB-statistics-sample-mean", "mathB-statistics-estimation", "mathB-statistics-hypothesis"];
for (const statisticsUnit of statisticsUnits) {
  const typeSets = {};
  for (const difficulty of difficulties) {
    const prompts = new Set();
    const types = new Set();
    for (let index = 0; index < 90; index++) {
      const q = context.mathBuildQuestion(difficulty, index, statisticsUnit, "unit");
      assert.ok(q.unit.startsWith("統計的な推測｜"), statisticsUnit + ": 統計分野の分類が正しい");
      assert.equal(context.mathIsCorrect(q.answers[0], q.answers, q), true, statisticsUnit + "/" + difficulty + ": 正答を受理");
      prompts.add(q.prompt);
      types.add(q.type);
    }
    assert.ok(prompts.size >= 20, statisticsUnit + "/" + difficulty + ": 問題文の種類が十分");
    typeSets[difficulty] = types;
  }
  for (const a of ["basic", "standard", "advanced"]) {
    for (const b of ["basic", "standard", "advanced"]) {
      if (a >= b) continue;
      for (const type of typeSets[a]) assert.ok(!typeSets[b].has(type), statisticsUnit + ": " + a + "と" + b + "で同じ問題形式を使わない (" + type + ")");
    }
  }
}

// 推定の必要標本数は、端数が出る場合も切り上げた整数を返す。
for (let index = 0; index < 90; index++) {
  const q = context.mathBuildQuestion("advanced", index, "mathB-statistics-estimation", "unit");
  if (q.type === "sample-size") {
    assert.equal(Number.isInteger(Number(q.answers[0])), true, "必要な標本の大きさは整数");
    assert.ok(q.explanation.includes("最小値"), "標本数の切り上げ理由を解説する");
  }
}

// 今回のテスト範囲：2次曲線の出題範囲を確認
for (const difficulty of difficulties) {
  const conicPrompts = new Set();
  for (let index = 0; index < 90; index++) {
    const statistics = context.mathBuildQuestion(difficulty, index, "mathB-statistics", "unit");
    const conics = context.mathBuildQuestion(difficulty, index, "mathC-equations-curves", "unit");
    assert.ok(conics.unit === "式と曲線｜2次曲線",
      `2次曲線/${difficulty}/${index}: 単元分類が正しい`);
    assert.ok(!/媒介変数|極座標|極方程式/.test(conics.prompt),
      `2次曲線/${difficulty}/${index}: 今回の範囲外を出題しない`);
    assert.equal(context.mathIsCorrect(conics.answers[0], conics.answers, conics), true,
      `2次曲線/${difficulty}/${index}: 正答を受理する`);
    conicPrompts.add(conics.prompt);
  }
  assert.ok(conicPrompts.size >= 30,
    `2次曲線/${difficulty}: 問題文のバリエーションが十分`);
}

// 数値だけを変えた同型問題は同じテンプレートとして検出する。
const templateA = { unit: "統計的な推測｜二項分布", prompt: "成功確率 0.5 の試行を 8 回行う。期待値を求めよ。" };
const templateB = { unit: "統計的な推測｜二項分布", prompt: "成功確率 0.4 の試行を 12 回行う。期待値を求めよ。" };
assert.equal(context.mathGetQuestionTemplateKey(templateA), context.mathGetQuestionTemplateKey(templateB),
  "数値だけを変更した同型問題は同一テンプレートとして扱う");
assert.notEqual(context.mathGetQuestionTemplateKey(templateA),
  context.mathGetQuestionTemplateKey({ ...templateA, prompt: "正規分布の標準化した値を求めよ。" }),
  "異なる解法パターンは別テンプレートとして扱う");


// 同一形式の問題しか残っていない場合は、数値違いをフォールバックとして採用する。
const usedTemplates = new Set([context.mathGetQuestionTemplateKey(templateA)]);
const usedPrompts = new Set([context.mathGetQuestionPromptKey(templateA)]);
const variedFallback = context.mathFindExerciseQuestion(
  "basic", 0, "統計的な推測｜二項分布", "unit", usedTemplates, usedPrompts,
  (_difficulty, index) => ({
    unit: "統計的な推測｜二項分布",
    prompt: "成功確率 0." + (index + 1) + " の試行を " + (index + 2) + " 回行う。期待値を求めよ。",
    answers: ["1"]
  })
);
assert.ok(variedFallback, "同じ形式でも数値違いの問題を採用する");
assert.equal(variedFallback.templateFallback, true, "形式重複のフォールバックを明示する");
assert.equal(variedFallback.repeatFallback, undefined, "数値違いの問題は完全重複扱いにしない");

// 完全に同じ問題しか生成できない場合も、上限回数で処理を終えて演習を止めない。
let fallbackAttempts = 0;
const repeatedFallback = context.mathFindExerciseQuestion(
  "basic", 0, "統計的な推測｜二項分布", "unit",
  new Set([context.mathGetQuestionTemplateKey(templateA)]),
  new Set([context.mathGetQuestionPromptKey(templateA)]),
  () => {
    fallbackAttempts++;
    return { ...templateA, answers: ["4"] };
  }
);
assert.ok(repeatedFallback, "完全重複しかなくても最終候補を返す");
assert.equal(repeatedFallback.repeatFallback, true, "完全重複の最終フォールバックを明示する");
assert.equal(fallbackAttempts, 400, "重複問題は同じ単元で400回まで再生成を試す");

const unitQuestion = { prompt: "辺の長さをcmで求めよ。", answers: ["5"] };
assert.equal(context.mathEvaluateAnswer("5", unitQuestion.answers, unitQuestion).status, "review",
  "必要な単位が抜けている場合は要確認");
assert.equal(context.mathEvaluateAnswer("5 cm", unitQuestion.answers, unitQuestion).status, "correct",
  "正しい単位がある場合は正解");
assert.equal(context.mathEvaluateAnswer("5 m", unitQuestion.answers, unitQuestion).status, "incorrect",
  "単位が異なる場合は不正解");
assert.equal(context.mathEvaluateAnswer("（5）", ["5"], {}).status, "correct",
  "全角括弧などの表記差を許容");
assert.equal(context.mathEvaluateAnswer("5.0", ["5"], {}).status, "correct",
  "同じ数値の小数表記を許容");
assert.equal(context.mathEvaluateAnswer("7", ["5"], {}).status, "incorrect",
  "数値が異なる場合は不正解");
assert.equal(context.mathEvaluateAnswer("", ["5"], {}).status, "unanswered",
  "未入力は未回答として区別");

console.log(`数学問題の生成・正答・自動採点テスト成功: ${checked}問`);
