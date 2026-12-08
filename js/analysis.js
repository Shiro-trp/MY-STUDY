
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

function analyzeStudyData(sessions, materials = []) {
  const materialsById = new Map(materials.map(material => [material.id, material]));
  const materialsByTitle = new Map(materials.map(material => [material.title, material]));
  const subjects = {};

  sessions.forEach(session => {
    if (!Array.isArray(session.questions)) return;

    const material =
      materialsById.get(session.materialId) ||
      materialsByTitle.get(session.material) ||
      null;

    const subject =
      session.subject ||
      material?.subject ||
      "その他";

    const category =
      session.category ||
      material?.category ||
      material?.title ||
      session.material ||
      "未分類";


    
    if (!subjects[subject]) {
      subjects[subject] = {};
    }

    if (!subjects[subject][category]) {
      subjects[subject][category] = {};
    }

    session.questions.forEach(question => {
      const unit = question.unit || "不明";

      if (!subjects[subject][category][unit]) {
        subjects[subject][category][unit] = {
          attempts: 0,
          correct: 0,
          incorrect: 0,
          timeout: 0
        };
      }

      const stats = subjects[subject][category][unit];

      stats.attempts++;

      if (question.result === "correct") {
        stats.correct++;
      } else if (question.result === "incorrect") {
        stats.incorrect++;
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
    const accuracy = Math.round(
      stats.correct / stats.attempts * 100
    );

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

function createCategoryElement(category, unitData) {
  const details = document.createElement("details");
  details.className = "category-card";

  const summary = document.createElement("summary");
  summary.textContent = category;

  const unitList = document.createElement("div");
  unitList.className = "unit-analysis-list";

  const unitStats = createUnitStats(unitData);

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
    detailsText.textContent =
      `問題数：${stats.attempts}問`;

    const priority = document.createElement("p");
    priority.className = "unit-priority";
    priority.dataset.priority = stats.priority;
    priority.textContent =
      `復習優先度：${stats.priority}`;

    card.appendChild(title);
    card.appendChild(accuracy);
    card.appendChild(detailsText);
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
          createCategoryElement(category, unitData)
        );
      }
    );

    details.appendChild(summary);
    details.appendChild(categoryList);

    container.appendChild(details);
  });
}

// ===================================
// ⑨ 初期化
// ===================================

async function initializeAnalysis() {
  const topReview = document.getElementById("top-review-list");
  const subjectAnalysis = document.getElementById("subject-analysis-list");

  try {
    // データベースの起動完了を確認してから読み込む
    await dbReady;

    const [sessions, materials] = await Promise.all([
      loadStudySessions(),
      getAllRecords("materials")
    ]);

    const recentSessions = getRecentSessions(sessions);
    const subjectData = analyzeStudyData(recentSessions, materials);

    displaySubjectAnalysis(subjectData);
    displayTopReview(subjectData);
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