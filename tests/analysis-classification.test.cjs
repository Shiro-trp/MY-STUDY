"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const context = vm.createContext({
  console,
  dbReady: Promise.resolve(),
  getAllRecords: async () => [],
  document: { getElementById: () => null }
});

const source = fs.readFileSync(path.join(root, "js/analysis.js"), "utf8");
vm.runInContext(source, context, { filename: "js/analysis.js" });

assert.equal(
  context.getAnalysisQuestionFormat({ questionFormat: "4択" }, "英語"),
  "4択"
);
assert.equal(
  context.getAnalysisQuestionFormat({ answerMode: "written" }, "英語"),
  "記述"
);
assert.equal(
  context.getAnalysisQuestionFormat({ answerType: "set" }, "数学"),
  "記述"
);
assert.equal(
  context.getAnalysisQuestionFormat({ unit: "2次関数｜最大・最小" }, "数学"),
  "計算"
);

const mathData = context.analyzeStudyData([{
  subject: "数学",
  material: "数学",
  category: "単語",
  startedAt: new Date().toISOString(),
  questions: [{
    unit: "2次関数｜最大・最小",
    result: "correct"
  }]
}]);

assert.ok(mathData["数学"]["計算"]);
assert.equal(mathData["数学"]["単語"], undefined);
assert.equal(
  mathData["数学"]["計算"]["2次関数｜最大・最小"].correct,
  1
);

const vocabularyData = context.analyzeStudyData([{
  subject: "英語",
  material: "ユメタン赤",
  category: "ユメタン赤",
  startedAt: new Date().toISOString(),
  questions: [
    { unit: "1", result: "correct", questionFormat: "4択" },
    { unit: "1", result: "incorrect", questionFormat: "記述" }
  ]
}]);

assert.equal(vocabularyData["英語"]["4択"]["1"].correct, 1);
assert.equal(vocabularyData["英語"]["記述"]["1"].incorrect, 1);

const legacyEnglishData = context.analyzeStudyData([{
  subject: "英語",
  material: "英単語",
  category: "未分類",
  startedAt: new Date().toISOString(),
  questions: [{ unit: "1", result: "correct", questionFormat: "4択" }]
}]);
assert.equal(legacyEnglishData["英語"]["英単語"]["1"].correct, 1);
assert.equal(legacyEnglishData["英語"]["未分類"], undefined);

console.log("分析分類テスト成功: 数学・計算・記述・4択・英語未分類の統合");
