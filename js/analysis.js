
"use strict";

// ===================================
// ① 学習セッションの読み込み
// ===================================

const STUDY_SESSIONS_KEY = "myStudySessions";

// 学習セッションを読み込む
async function loadStudySessions() {
  try {
    await dbReady;

    return await getAllRecords("sessions");

  } catch (error) {
    console.error(
      "学習セッションの読み込みに失敗しました。",
      error
    );
    return [];
  }
}

// ===================================
// ② 直近7日間のデータを抽出
// ===================================

function getRecentSessions(sessions) {
  const now = Date.now();
  const sevenDaysAgo = now - 7 * 24 * 60 * 60 * 1000;

  return sessions.filter(session => {
    const sessionDate = new Date(session.startedAt).getTime();

    return (
      Number.isFinite(sessionDate) &&
      sessionDate >= sevenDaysAgo &&
      sessionDate <= now
    );
  });
}

// ===================================
// ③ 教科・教材・UNIT別に集計
// ===================================

function getAnalysisQuestionFormat(question, subject) {
  if (["計算", "記述", "4択"].includes(question?.questionFormat)) {
    return question.questionFormat;
  }
  const answerMode = question?.answerMode || question?.mode;
  if (answerMode === "choice" || answerMode === "4択") return "4択";
  if (answerMode === "written" || answerMode === "記述") return "記述";
  if (subject === "数学") {
    const answerType = String(question?.answerType || "").toLowerCase();
    const type = String(question?.type || "").toLowerCase();
    if (["set", "truth", "proof", "text"].includes(answerType) ||
        /proof|reason|statement|explain/.test(type)) return "記述";
    // 旧数学セッションには形式情報が保存されていないため、
    // 数学の問題を「単語」等の教材分類へ誤混入させない。
    return "計算";
  }
  return null;
}

function analyzeStudyData(sessions, materials = []) {
  const materialsById = new Map(materials.map(material => [material.id, material]));
  const materialsByTitle = new Map(materials.map(material => [material.title, material]));
  const subjects = {};

  // 数学は演習履歴がない対応単元も含め、単元カードを常に表示する。
  const mathUnits = [
    "数と式",
    "集合と命題",
    "図形と計量",
    "データの分析",
    "場合の数と確率",
    "図形の性質",
    "数学と人間の活動",
    "式と証明",
    "複素数と方程式",
    "図形と方程式",
    "三角関数",
    "指数関数と対数関数",
    "微分法と積分法",
    "数列",
    "統計的な推測",
    "関数",
    "極限",
    "微分法",
    "積分法",
    "平面ベクトル",
    "空間ベクトル",
    "複素数平面",
    "式と曲線"
  ];

  subjects["数学"] = {};
  mathUnits.forEach(unit => {
    subjects["数学"][unit] = {};
  });

  sessions.forEach(session => {
    // 復習セッションも解答時間の分析には含め、正答率の集計だけ除外する。
    if (!Array.isArray(session.questions)) return;

    const material =
      materialsById.get(session.materialId) ||
      materialsByTitle.get(session.material) ||
      null;

    const materialTitle = material?.title || session.material || "";
    const isYumetan = materialTitle.includes("ユメタン");
    const subject = isYumetan
      ? "英語"
      : (session.subject && session.subject !== "その他"
          ? session.subject
          : material?.subject || "その他");

    const storedCategory =
      session.category ||
      material?.category ||
      material?.title ||
      session.material ||
      "";

    // 英語教材で分類情報が欠けている場合は「未分類」を作らず、
    // 教材名または「英単語」にまとめる。
    const defaultCategory =
      storedCategory && storedCategory !== "未分類"
        ? storedCategory
        : subject === "英語"
          ? (materialTitle && materialTitle !== "未分類" ? materialTitle : "英単語")
          : "未分類";

    if (!subjects[subject]) {
      subjects[subject] = {};
    }

    session.questions.forEach(question => {
      let rawUnit = question.unit || "不明";
      // 旧データに漢字表記が残っていても、分析上は「2次関数」に統一する。
      if (subject === "数学") {
        rawUnit = rawUnit.replace(/^二次関数(?=｜|$)/, "2次関数");
      }
      const questionFormat = getAnalysisQuestionFormat(question, subject);
      let category = questionFormat || defaultCategory;
      // 数学は問題形式を分類名にし、単元名はカード内に保持する。
      // 旧データでも数学を「単語」などの教材分類へ振り分けない。
      let unit = rawUnit;

      if (!subjects[subject][category]) {
        subjects[subject][category] = {};
      }

      if (!subjects[subject][category][unit]) {
        subjects[subject][category][unit] = {
          attempts: 0,
          correct: 0,
          incorrect: 0,
          review: 0,
          timeout: 0,
          review: 0,
          answerTimeTotalSeconds: 0,
          timedAttempts: 0
        };
      }

      const stats = subjects[subject][category][unit];
      const answerSeconds = Number(question.answerDurationSeconds);
      if (Number.isFinite(answerSeconds) && answerSeconds > 0) {
        stats.answerTimeTotalSeconds += answerSeconds;
        stats.timedAttempts++;
      }

      // 正答率はホーム画面と同じく、正解・不正解が確定した回答のみを分母にする。
      // 時間切れは活動数として別に数え、正答率を下げる扱いにはしない。
      if (question.result === "correct") {
        if (!session.excludeFromAccuracy) {
          stats.attempts++;
          stats.correct++;
        }
      } else if (question.result === "incorrect") {
        if (!session.excludeFromAccuracy) {
          stats.attempts++;
          stats.incorrect++;
        }
      } else if (question.result === "review") {
        stats.review++;
      } else if (question.result === "timeout") {
        stats.timeout++;
      }
    });
  });

  return subjects;
}

// ===================================
// ④ 復習優先度を判定
// ===================================

function getPriority(stats) {
  const accuracy = Math.round(
    stats.correct / stats.attempts * 100
  );

  if (stats.attempts < 5) {
    return "データ不足";
  }

  if (accuracy < 50) {
    return "高";
  }

  if (accuracy < 70) {
    return "中";
  }

  return "低";
}

// ===================================
// ⑤ UNIT別分析を生成
// ===================================

function createUnitStats(unitData) {
  return Object.entries(unitData).map(([unit, stats]) => {
    const accuracy = stats.attempts
      ? Math.round(stats.correct / stats.attempts * 100)
      : 0;

    return {
      unit,
      ...stats,
      accuracy,
      priority: getPriority(stats)
    };
  }).sort((a, b) => {
    const order = {
      "高": 0,
      "中": 1,
      "低": 2,
      "データ不足": 3
    };

    return order[a.priority] - order[b.priority];
  });
}

// ===================================
// ⑥ 復習すべき単元 BEST 3
// ===================================

function displayTopReview(subjectData) {
  const container = document.getElementById(
    "top-review-list"
  );

  if (!container) return;

  container.innerHTML = "";

  const allUnits = [];

  Object.entries(subjectData).forEach(
    ([subject, categories]) => {
      Object.entries(categories).forEach(
        ([category, units]) => {
          createUnitStats(units).forEach(stats => {
            if (stats.attempts < 5) return;

            allUnits.push({
              subject,
              category,
              ...stats
            });
          });
        }
      );
    }
  );

  allUnits.sort((a, b) => {
    if (a.accuracy !== b.accuracy) {
      return a.accuracy - b.accuracy;
    }

    return b.attempts - a.attempts;
  });

  const topUnits = allUnits.slice(0, 3);

  if (topUnits.length === 0) {
    container.textContent =
      "まだ十分な学習データがありません。";
    return;
  }

  topUnits.forEach((stats, index) => {
    const card = document.createElement("div");
    card.className = "top-review-card";

    const rank = document.createElement("h3");
    rank.textContent = `${index + 1}位`;

    const title = document.createElement("p");
title.className = "top-review-title";
title.textContent =
  `${stats.subject}｜${stats.category}｜${stats.unit}`;

const info = document.createElement("div");
info.className = "top-review-info";

const accuracy = document.createElement("span");
accuracy.textContent =
  `正答率 ${stats.accuracy}%`;

const priority = document.createElement("span");
priority.textContent =
  `復習優先度 ${stats.priority}`;
priority.dataset.priority = stats.priority;

info.appendChild(accuracy);
info.appendChild(priority);

card.appendChild(rank);
card.appendChild(title);
card.appendChild(info);

    container.appendChild(card);
  });
}

// ===================================
// ⑦ 教材・演習分野の分析を表示
// ===================================

function createCategoryElement(category, unitData, subject) {
  const details = document.createElement("details");
  details.className = "category-card";

  const summary = document.createElement("summary");
  summary.textContent = category;

  const unitList = document.createElement("div");
  unitList.className = "unit-analysis-list";

  const unitStats = createUnitStats(unitData);

  if (unitStats.length === 0) {
    const empty = document.createElement("p");
    empty.className = "unit-empty-message";
    empty.textContent = "まだ演習記録がありません。";
    unitList.appendChild(empty);
  }

  unitStats.forEach(stats => {
    const card = document.createElement("div");
    card.className = "unit-card";

    const title = document.createElement("h4");
    title.textContent = stats.unit;

    const accuracy = document.createElement("p");
    accuracy.className = "unit-accuracy";
    accuracy.textContent = `正答率：${stats.accuracy}%`;

    const detailsText = document.createElement("p");
    detailsText.className = "unit-details";
    detailsText.textContent = `回答数：${stats.attempts}問${stats.review ? `（△ 要確認 ${stats.review}問）` : ""}${stats.timeout ? `（時間切れ ${stats.timeout}問）` : ""}`;

    const averageTime = document.createElement("p");
    averageTime.className = "unit-details";
    averageTime.textContent = stats.timedAttempts
      ? `平均解答時間：約${(stats.answerTimeTotalSeconds / stats.timedAttempts).toFixed(1)}秒`
      : "平均解答時間：計測データなし";

    const priority = document.createElement("p");
    priority.className = "unit-priority";
    priority.dataset.priority = stats.priority;
    priority.textContent =
      `復習優先度：${stats.priority}`;

    card.appendChild(title);
    card.appendChild(accuracy);
    card.appendChild(detailsText);
    if (subject === "数学") card.appendChild(averageTime);
    card.appendChild(priority);

    unitList.appendChild(card);
  });

  details.appendChild(summary);
  details.appendChild(unitList);

  return details;
}

// ===================================
// ⑧ 教科別分析を表示
// ===================================

function displaySubjectAnalysis(subjectData) {
  const container = document.getElementById(
    "subject-analysis-list"
  );

  if (!container) return;

  container.innerHTML = "";

  const subjectOrder = [
    "国語",
    "数学",
    "英語",
    "理科",
    "社会",
    "情報",
    "その他"
  ];

  const subjects = Object.keys(subjectData).sort((a, b) => {
    return (
      subjectOrder.indexOf(a) -
      subjectOrder.indexOf(b)
    );
  });

  if (subjects.length === 0) {
    container.textContent =
      "直近7日間の学習データはまだありません。";
    return;
  }

  subjects.forEach(subject => {
    const details = document.createElement("details");
    details.className = "subject-card";

    const summary = document.createElement("summary");
    summary.textContent = subject;

    const categoryList = document.createElement("div");
    categoryList.className = "category-list";

    Object.entries(subjectData[subject]).forEach(
      ([category, unitData]) => {
        categoryList.appendChild(
          createCategoryElement(category, unitData, subject)
        );
      }
    );

    details.appendChild(summary);
    details.appendChild(categoryList);

    container.appendChild(details);
  });
}

// ===================================
// ⑨ 保存した問題の表示
// ===================================

async function displaySavedReviewItems(items) {
  const container = document.getElementById("saved-review-list");
  const count = document.getElementById("saved-review-count");
  if (!container || !count) return;

  const sortedItems = [...items].sort((a, b) =>
    new Date(b.savedAt || 0) - new Date(a.savedAt || 0)
  );

  count.textContent = `${sortedItems.length}問`;
  container.replaceChildren();

  if (sortedItems.length === 0) {
    const empty = document.createElement("p");
    empty.textContent = "保存された問題はありません。";
    container.appendChild(empty);
    return;
  }

  sortedItems.forEach(item => {
    const card = document.createElement("article");
    card.className = "saved-review-card";

    const header = document.createElement("div");
    header.className = "saved-review-header";

    const subject = document.createElement("strong");
    const reviewMaterialName = item.material || item.category || "";
    subject.textContent = reviewMaterialName.includes("ユメタン")
      ? "英語"
      : (item.subject || (item.type === "vocabulary" ? "英語" : "その他"));

    const source = document.createElement("span");
    source.textContent = item.type === "math" ? "数学" : "単語";
    header.append(subject, source);

    const prompt = document.createElement("p");
    prompt.className = "saved-review-prompt";
    setMathText(prompt, item.type === "math" ? (item.prompt || "問題") : (item.prompt || item.word || "問題"));

    const meta = document.createElement("p");
    meta.className = "saved-review-meta";
    meta.textContent = [item.category, item.unit, item.difficulty]
      .filter(Boolean)
      .join("｜");

    const answerDetails = document.createElement("details");
    answerDetails.className = "saved-review-answer";

    const answerSummary = document.createElement("summary");
    answerSummary.textContent = "解答・解説を見る";

    const answer = document.createElement("p");
    setMathText(answer, `解答：${item.type === "math" ? (item.answer || "未登録") : (item.answer || item.meaning || "未登録")}`);

    const explanation = document.createElement("p");
    setMathText(explanation, `解説：${item.explanation || "解説はありません。"}`);

    answerDetails.append(answerSummary, answer, explanation);

    const actions = document.createElement("div");
    actions.className = "saved-review-actions";

    const retryButton = document.createElement("button");
    retryButton.type = "button";
    retryButton.className = "review-retry-button";
    retryButton.textContent = "解き直す";
    retryButton.addEventListener("click", () => {
      const target = new URL("problem.html", window.location.href);
      target.searchParams.set("review", item.id);
      window.location.href = target.href;
    });

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "review-remove-button";
    removeButton.textContent = "復習リストから削除";
    removeButton.addEventListener("click", async () => {
      removeButton.disabled = true;
      try {
        await removeReviewItem(item.id);
        card.remove();
        const remaining = await getAllRecords("reviewItems");
        count.textContent = `${remaining.length}問`;
        if (remaining.length === 0) {
          container.textContent = "保存された問題はありません。";
        }
      } catch (error) {
        console.error("復習リストから削除できませんでした。", error);
        alert("復習リストから削除できませんでした。");
        removeButton.disabled = false;
      }
    });

    actions.append(retryButton, removeButton);
    card.append(header, prompt, meta, answerDetails, actions);
    container.appendChild(card);
  });
}

// ===================================
// ⑩ 教科・教材・単元別の復習演習
// ===================================

function getReviewGroupInfo(item) {
  if (item.type === "math") {
    const unitParts = String(item.unit || "").split("｜");
    const unitName = unitParts[0] || "数学";
    const course = ["場合の数と確率", "図形の性質", "数学と人間の活動"]
      .some(name => unitName.startsWith(name)) ? "数学A"
      : ["式と証明", "複素数と方程式", "図形と方程式", "三角関数", "指数関数と対数関数", "微分法と積分法"].some(name => unitName.startsWith(name)) ? "数学Ⅱ"
      : ["数列", "統計的な推測"].some(name => unitName.startsWith(name)) ? "数学B"
      : ["関数", "極限", "微分法", "積分法"].some(name => unitName.startsWith(name)) ? "数学Ⅲ"
      : ["平面ベクトル", "空間ベクトル", "複素数平面", "式と曲線"].some(name => unitName.startsWith(name)) ? "数学C" : "数学Ⅰ";
    return {
      type: "math",
      subject: "数学",
      group: course,
      unit: unitName,
      label: `数学｜${course}｜${unitName}`
    };
  }

  const material = item.material || item.category || "教材未分類";
  const subject = material.includes("ユメタン")
    ? "英語"
    : (item.subject || (item.type === "vocabulary" ? "英語" : "その他"));
  const unit = item.unit ? "UNIT " + item.unit : "単元未分類";
  return {
    type: item.type,
    subject,
    group: item.category || item.material || "教材未分類",
    unit: item.unit || "",
    label: `${subject}｜${material}｜${unit}`
  };
}

function displayReviewGroupLauncher(items) {
  const select = document.getElementById("review-group-select");
  const button = document.getElementById("review-group-start");
  const count = document.getElementById("review-group-count");
  if (!select || !button || !count) return;

  const groups = new Map();
  items.forEach(item => {
    if (!["math", "vocabulary"].includes(item.type)) return;
    const info = getReviewGroupInfo(item);
    const key = JSON.stringify({
      type: info.type,
      subject: info.subject,
      group: info.group,
      unit: info.unit
    });
    if (!groups.has(key)) groups.set(key, { info, total: 0 });
    groups.get(key).total++;
  });

  select.replaceChildren();
  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = "復習する教科・単元を選択";
  select.appendChild(placeholder);

  [...groups.entries()]
    .sort((a, b) => a[1].info.label.localeCompare(b[1].info.label, "ja"))
    .forEach(([key, entry]) => {
      const option = document.createElement("option");
      option.value = key;
      option.textContent = `${entry.info.label}（${entry.total}問）`;
      select.appendChild(option);
    });

  button.disabled = groups.size === 0;
  count.textContent = groups.size
    ? `${groups.size}種類の範囲から選択できます。`
    : "復習問題が保存されると、ここからまとめて演習できます。";

  button.onclick = () => {
    if (!select.value) {
      alert("復習する教科・単元を選択してください。");
      return;
    }
    const target = new URL("problem.html", window.location.href);
    target.searchParams.set("reviewGroup", select.value);
    window.location.href = target.href;
  };
}

// ===================================
// ⑪ 初期化
// ===================================

async function initializeAnalysis() {
  const topReview = document.getElementById("top-review-list");
  const subjectAnalysis = document.getElementById("subject-analysis-list");

  try {
    // データベースの起動完了を確認してから読み込む
    await dbReady;

    const [sessions, materials, reviewItems] = await Promise.all([
      loadStudySessions(),
      getAllRecords("materials"),
      getAllRecords("reviewItems")
    ]);

    const recentSessions = getRecentSessions(sessions);
    const subjectData = analyzeStudyData(recentSessions, materials);

    displaySubjectAnalysis(subjectData);
    displayTopReview(subjectData);
    await displaySavedReviewItems(reviewItems);
    displayReviewGroupLauncher(reviewItems);
  } catch (error) {
    console.error("分析データの読み込みに失敗しました。", error);

    const message = document.createElement("p");
    const detail = error?.message || String(error);
    message.textContent =
      "分析データを読み込めませんでした。\n" +
      "エラー詳細: " + detail;

    if (topReview) topReview.replaceChildren(message.cloneNode(true));
    if (subjectAnalysis) subjectAnalysis.replaceChildren(message.cloneNode(true));
  }
}

initializeAnalysis();