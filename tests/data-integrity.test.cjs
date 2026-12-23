"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const problemSource = fs.readFileSync(path.join(root, "js/problem.js"), "utf8");
const parserStart = problemSource.indexOf("function parseCSV(text) {");
const parserEnd = problemSource.indexOf("// 教材タイトルから安定した内部IDを生成", parserStart);
assert.ok(parserStart >= 0 && parserEnd > parserStart, "CSV parser source exists");

const context = vm.createContext({});
vm.runInContext(problemSource.slice(parserStart, parserEnd), context, {
  filename: "js/problem.js#parseCSV"
});

const parsed = context.parseCSV(
  'ID,英単語,日本語訳,品詞,UNIT\r\n' +
  'A1,apple,"りんご, 果物",名詞,1\r\n' +
  'A2,"say ""hello""","改行を含む\n訳",動詞,2\r\n'
);
assert.equal(parsed.length, 3, "header and two data rows are parsed");
assert.equal(parsed[1][2], "りんご, 果物", "quoted comma is preserved");
assert.equal(parsed[2][1], 'say "hello"', "escaped quote is decoded");
assert.equal(parsed[2][2], "改行を含む\n訳", "quoted newline is preserved");
assert.throws(
  () => context.parseCSV('ID,英単語\nA1,"閉じていない'),
  /引用符が閉じられていません/,
  "unclosed quote is rejected"
);

const dbSource = fs.readFileSync(path.join(root, "js/db.js"), "utf8");
assert.match(dbSource, /createObjectStore\("dailyReviewSets",\s*\{\s*keyPath:\s*"date"/,
  "daily review set store uses date as its key");
assert.match(dbSource, /dailyReviewSets:\s*"date"/,
  "backup validation uses the matching daily review set key");
assert.match(dbSource, /recordCounts/,
  "backup includes a record inventory");
assert.match(dbSource, /復元件数が一致しません/,
  "restore verifies record counts after commit");

const routineSource = fs.readFileSync(path.join(root, "js/problem.js"), "utf8");
assert.match(routineSource, /notificationTime:\s*reviewSettings\.time/,
  "routine notification sync preserves the configured review reminder time");
assert.match(routineSource, /reviewNotificationsEnabled:\s*reviewSettings\.enabled/,
  "routine notification sync preserves the review notification enabled state");

console.log("データ保護・CSV解析・通知設定テスト成功");
