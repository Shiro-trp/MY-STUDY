"use strict";

// ===================================
// 復習リスト・ブックマーク共通処理
// ===================================

async function getReviewItem(id) {
  await dbReady;
  return getRecord("reviewItems", id);
}

async function saveReviewItem(item, source = "manual") {
  await dbReady;

  const existing = await getReviewItem(item.id);
  const now = new Date().toISOString();

  const record = {
    ...existing,
    ...item,
    savedAt: existing?.savedAt || now,
    updatedAt: now,
    autoSaved: Boolean(existing?.autoSaved || source === "auto"),
    manualSaved: Boolean(existing?.manualSaved || source === "manual")
  };

  await saveRecord("reviewItems", record);
  return record;
}

async function removeReviewItem(id) {
  await dbReady;
  await deleteRecord("reviewItems", id);
}

function setReviewButtonState(button, saved) {
  if (!button) return;
  button.textContent = saved ? "★ 保存済み" : "☆ 復習リストに保存";
  button.classList.toggle("is-saved", saved);
  button.setAttribute("aria-pressed", String(saved));
}

async function initializeReviewButton(button, item) {
  if (!button) return;

  button.disabled = true;
  try {
    const saved = await getReviewItem(item.id);
    setReviewButtonState(button, Boolean(saved?.manualSaved));
  } catch (error) {
    console.error("ブックマーク状態を確認できませんでした。", error);
  } finally {
    button.disabled = false;
  }

  button.onclick = async () => {
    button.disabled = true;

    try {
      const saved = await getReviewItem(item.id);

      if (saved?.manualSaved) {
        if (saved.autoSaved) {
          await saveRecord("reviewItems", {
            ...saved,
            manualSaved: false,
            updatedAt: new Date().toISOString()
          });
        } else {
          await removeReviewItem(item.id);
        }
        setReviewButtonState(button, false);
      } else {
        await saveReviewItem(item, "manual");
        setReviewButtonState(button, true);
      }
    } catch (error) {
      console.error("復習リストを更新できませんでした。", error);
      alert("復習リストを更新できませんでした。");
    } finally {
      button.disabled = false;
    }
  };
}



// ===================================
// 英単語復習IDの複合化・旧データ移行
// ===================================

function createVocabularyReviewId(materialId, questionId) {
  if (!materialId || !questionId) {
    throw new Error("教材IDと問題IDが必要です。");
  }
  return `vocab:${encodeURIComponent(materialId)}:${encodeURIComponent(questionId)}`;
}

function parseVocabularyReviewId(id) {
  if (typeof id !== "string" || !id.startsWith("vocab:")) return null;
  const parts = id.split(":");
  if (parts.length === 3) {
    try {
      return {
        materialId: decodeURIComponent(parts[1]),
        questionId: decodeURIComponent(parts[2])
      };
    } catch {
      return null;
    }
  }
  // 旧形式 vocab:<questionId>
  if (parts.length === 2) {
    return { materialId: "", questionId: parts[1], legacy: true };
  }
  return null;
}

async function migrateVocabularyReviewIds(questions) {
  await dbReady;

  const idsByTitle = new Map();
  const idsByQuestion = new Map();
  (questions || []).forEach(question => {
    if (!question.materialId || !question.id) return;
    if (!idsByTitle.has(question.material)) idsByTitle.set(question.material, new Set());
    idsByTitle.get(question.material).add(question.materialId);
    const key = String(question.id);
    if (!idsByQuestion.has(key)) idsByQuestion.set(key, []);
    idsByQuestion.get(key).push(question);
  });

  const transaction = db.transaction(
    ["reviewItems", "reviewSchedules", "dailyReviewSets"],
    "readwrite"
  );
  const completion = new Promise((resolve, reject) => {
    transaction.oncomplete = resolve;
    transaction.onabort = () => reject(transaction.error || new Error("復習IDの移行を中止しました。"));
    transaction.onerror = () => reject(transaction.error || new Error("復習IDの移行に失敗しました。"));
  });

  const stores = ["reviewItems", "reviewSchedules", "dailyReviewSets"];
  const loaded = {};
  let remaining = stores.length;

  const resolveMaterialId = (record, questionId = record.questionId) => {
    if (record.materialId) return record.materialId;
    const title = record.material || record.category || "";
    const ids = idsByTitle.get(title);
    if (ids?.size === 1) return [...ids][0];
    const candidates = idsByQuestion.get(String(questionId || "")) || [];
    if (candidates.length === 1) return candidates[0].materialId;
    return "";
  };

  const migrateRecord = (record, storeName, store) => {
    const parsed = parseVocabularyReviewId(record.id);
    if (!parsed) return record;
    const questionId = record.questionId || parsed.questionId;
    const materialId = record.materialId || parsed.materialId || resolveMaterialId(record, questionId);
    if (!materialId || !questionId) return record;

    const matchingQuestion = (questions || []).find(question =>
      String(question.id) === String(questionId) &&
      question.materialId === materialId
    );
    if (!matchingQuestion) return record;

    const nextId = createVocabularyReviewId(materialId, questionId);
    if (nextId === record.id) {
      const questionKey = createQuestionKey(materialId, questionId);
      if (record.questionId && record.materialId && record.questionKey === questionKey) return record;
      const updated = {
        ...record,
        questionId,
        materialId,
        questionKey: createQuestionKey(materialId, questionId)
      };
      store.put(updated);
      return updated;
    }

    // 既に移行先が存在する場合は上書きせず、旧レコードを保持する。
    const targetRequest = store.get(nextId);
    targetRequest.onsuccess = () => {
      if (targetRequest.result) return;
      store.put({
        ...record,
        id: nextId,
        questionId,
        materialId,
        questionKey: createQuestionKey(materialId, questionId)
      });
      store.delete(record.id);
    };
    return {
      ...record,
      id: nextId,
      questionId,
      materialId,
      questionKey: createQuestionKey(materialId, questionId)
    };
  };

  for (const storeName of stores) {
    const store = transaction.objectStore(storeName);
    const request = store.getAll();
    request.onsuccess = () => {
      loaded[storeName] = request.result || [];
      remaining--;
      if (remaining !== 0) return;

      // 保存問題・復習予定を移行
      for (const name of ["reviewItems", "reviewSchedules"]) {
        const targetStore = transaction.objectStore(name);
        loaded[name].forEach(record => migrateRecord(record, name, targetStore));
      }

      // 日別セット内の参照IDも同じ規則で更新
      const dailyStore = transaction.objectStore("dailyReviewSets");
      loaded.dailyReviewSets.forEach(set => {
        let changed = false;
        const items = (set.items || []).map(entry => {
          const parsed = parseVocabularyReviewId(entry.id);
          if (!parsed) return entry;
          const questionId = entry.questionId || parsed.questionId;
          const materialId = entry.materialId || parsed.materialId || resolveMaterialId(entry, questionId);
          if (!materialId || !questionId) return entry;
          const matchingQuestion = (questions || []).find(question =>
            String(question.id) === String(questionId) &&
            question.materialId === materialId
          );
          if (!matchingQuestion) return entry;
          const nextId = createVocabularyReviewId(materialId, questionId);
          const questionKey = createQuestionKey(materialId, questionId);
          if (nextId === entry.id && entry.questionId && entry.materialId && entry.questionKey === questionKey) return entry;
          changed = true;
          return { ...entry, id: nextId, questionId, materialId, questionKey };
        });
        if (changed) dailyStore.put({ ...set, items });
      });
    };
    request.onerror = () => transaction.abort();
  }

  await completion;
}

// ===================================
// 間隔反復学習：日付・優先度管理
// ===================================

const SPACED_REVIEW_INTERVALS = [1, 3, 7, 14, 30];
const DAILY_REVIEW_LIMIT = 20;

function getReviewLocalDate(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getReviewDayDifference(fromDate, toDate = getReviewLocalDate()) {
  if (!fromDate) return 0;
  const from = new Date(`${fromDate}T00:00:00`);
  const to = new Date(`${toDate}T00:00:00`);
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) return 0;
  return Math.max(0, Math.floor((to - from) / 86400000));
}

function createStableMathReviewId(question) {
  const source = [
    question.unit || "",
    question.prompt || "",
    ...(question.answers || [])
  ].join("|").normalize("NFKC").trim();
  let hash = 2166136261;
  for (let index = 0; index < source.length; index++) {
    hash ^= source.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return `math:${(hash >>> 0).toString(16)}`;
}

async function recordSpacedReviewAttempt(item, result, mode = "practice") {
  await dbReady;
  if (!item?.id) return null;

  const today = getReviewLocalDate();
  const existing = await getRecord("reviewSchedules", item.id);
  const isIncorrect = result === "incorrect" || result === "timeout" || result === "unanswered";
  const isNeedsReview = result === "review";
  const isCorrect = result === "correct";

  const record = {
    ...existing,
    id: item.id,
    questionId: item.questionId || existing?.questionId || parseVocabularyReviewId(item.id)?.questionId || "",
    sourceId: item.sourceId || existing?.sourceId || item.questionId || "",
    questionKey: item.questionKey || existing?.questionKey ||
      ((item.materialId || existing?.materialId || parseVocabularyReviewId(item.id)?.materialId) &&
       (item.sourceId || existing?.sourceId || item.questionId || parseVocabularyReviewId(item.id)?.questionId)
        ? createQuestionKey(
            item.materialId || existing?.materialId || parseVocabularyReviewId(item.id)?.materialId,
            item.sourceId || existing?.sourceId || item.questionId || parseVocabularyReviewId(item.id)?.questionId
          )
        : ""),
    subject: item.subject || existing?.subject || "その他",
    material: item.material || existing?.material || "",
    materialId: item.materialId || existing?.materialId || parseVocabularyReviewId(item.id)?.materialId || "",
    unit: item.unit || existing?.unit || "",
    prompt: item.prompt || existing?.prompt || item.word || "",
    answer: item.answer || existing?.answer || item.meaning || "",
    questionData: item.questionData || existing?.questionData || null,
    firstTouchedDate: existing?.firstTouchedDate || today,
    lastTouchedDate: today,
    lastResult: result,
    totalAttempts: (existing?.totalAttempts || 0) + 1,
    incorrectCount: (existing?.incorrectCount || 0) + (isIncorrect ? 1 : 0),
    correctCount: (existing?.correctCount || 0) + (isCorrect ? 1 : 0),
    needsReviewCount: (existing?.needsReviewCount || 0) + (isNeedsReview ? 1 : 0),
    updatedAt: new Date().toISOString()
  };

  // 通常演習では段階を進めない。不正解時のみ翌日復習へ戻す。
  if (!existing) {
    record.stage = 0;
    record.nextReviewDate = getReviewDateStringAfter(today, 1);
    record.mastered = false;
    record.lastStageChangeDate = null;
  } else if (mode !== "spaced-review" && isIncorrect) {
    record.stage = 0;
    record.nextReviewDate = getReviewDateStringAfter(today, 1);
    record.mastered = false;
    record.lastStageChangeDate = today;
  } else if (mode === "spaced-review" && existing.lastStageChangeDate !== today && !isNeedsReview) {
    if (isCorrect) {
      const lastStage = SPACED_REVIEW_INTERVALS.length - 1;
      const currentStage = Math.min(Math.max(0, Number(existing.stage) || 0), lastStage);
      // 最終段階では30日後の確認を予定し、その確認に正解して初めて定着扱いにする。
      const nextStage = Math.min(currentStage + 1, lastStage);
      record.stage = nextStage;
      record.mastered = currentStage >= lastStage;
      record.nextReviewDate = record.mastered
        ? null
        : getReviewDateStringAfter(today, SPACED_REVIEW_INTERVALS[nextStage]);
    } else if (isIncorrect) {
      record.stage = 0;
      record.mastered = false;
      record.nextReviewDate = getReviewDateStringAfter(today, 1);
    }
    record.lastStageChangeDate = today;
  }

  await saveRecord("reviewSchedules", record);

  // 今日の復習セット内で解いた問題は完了として記録する。
  if (mode === "spaced-review") {
    const dailySet = await getRecord("dailyReviewSets", today);
    if (dailySet) {
      dailySet.items = (dailySet.items || []).map(entry =>
        (entry.questionKey && item.questionKey
          ? entry.questionKey === item.questionKey
          : entry.id === item.id)
          ? { ...entry, status: "answered", result }
          : entry
      );
      await saveRecord("dailyReviewSets", dailySet);
    }
  }

  return record;
}

function getReviewDateStringAfter(dateString, days) {
  const date = new Date(`${dateString}T00:00:00`);
  date.setDate(date.getDate() + days);
  return getReviewLocalDate(date);
}

function getSpacedReviewPriority(record, today = getReviewLocalDate()) {
  const daysSinceTouch = getReviewDayDifference(record.lastTouchedDate, today);
  const daysOverdue = record.nextReviewDate
    ? getReviewDayDifference(record.nextReviewDate, today)
    : 0;
  let score = 0;

  if (record.incomplete) score += 10000;
  if (record.nextReviewDate && record.nextReviewDate <= today) {
    score += 500 + Math.min(daysOverdue, 60) * 5;
  }
  if (record.lastResult === "incorrect" || record.lastResult === "timeout") score += 180;
  score += Math.min(record.incorrectCount || 0, 10) * 18;

  // 最終接触からの日数で優先度を上げる。予定日より前倒しにはしない。
  if (daysSinceTouch >= 30) score += 150;
  else if (daysSinceTouch >= 14) score += 90;
  else if (daysSinceTouch >= 7) score += 40;

  return score;
}

async function generateDailySpacedReviewSet() {
  await dbReady;
  const today = getReviewLocalDate();
  const savedSet = await getRecord("dailyReviewSets", today);
  const schedules = await getAllRecords("reviewSchedules");

  // 旧ロジックで30日確認前に定着扱いとなった記録を、新しい最終段階へ戻す。
  // lastStageChangeDateを基準に30日後を再設定し、既存の学習記録自体は保持する。
  for (const record of schedules) {
    if (record.mastered && Number(record.stage) >= SPACED_REVIEW_INTERVALS.length && !record.nextReviewDate) {
      const lastReviewed = record.lastStageChangeDate || record.lastTouchedDate || today;
      record.stage = SPACED_REVIEW_INTERVALS.length - 1;
      record.mastered = false;
      record.nextReviewDate = getReviewDateStringAfter(lastReviewed, SPACED_REVIEW_INTERVALS.at(-1));
      await saveRecord("reviewSchedules", record);
    }
  }

  if (savedSet) {
    const scheduleMap = new Map(schedules.map(record => [record.id, record]));
    const items = (savedSet.items || []).filter(entry => {
      if (entry.status === "answered") return true;
      const schedule = scheduleMap.get(entry.id);
      if (!schedule) return false;
      const due = schedule.nextReviewDate && schedule.nextReviewDate <= today;
      // mastered は30日間隔の最終確認を終えた状態。通常の日次復習には再追加しない。
      return due;
    });
    if (items.length !== (savedSet.items || []).length) {
      const updatedSet = { ...savedSet, items };
      await saveRecord("dailyReviewSets", updatedSet);
      return updatedSet;
    }
    return savedSet;
  }
  const candidates = schedules.filter(record => {
    const due = record.nextReviewDate && record.nextReviewDate <= today;
    // mastered の問題は通常の日次復習から除外する。
    return due;
  });

  // 未完了の古い日別セットを無期限に引き継がず、現在の復習予定から毎日再抽出する。
  // 未回答でも復習期限が残っていれば candidates に含まれるため、問題自体は失われない。
  const unique = new Map();
  candidates.forEach(record => {
    const current = unique.get(record.id);
    if (!current || getSpacedReviewPriority(record, today) > getSpacedReviewPriority(current, today)) {
      unique.set(record.id, record);
    }
  });

  const sorted = [...unique.values()].sort((a, b) =>
    getSpacedReviewPriority(b, today) - getSpacedReviewPriority(a, today)
  );

  // 科目ごとの対象数に比例して配分し、特定科目への集中を抑える。
  const bySubject = new Map();
  sorted.forEach(record => {
    const subject = record.subject || "その他";
    if (!bySubject.has(subject)) bySubject.set(subject, []);
    bySubject.get(subject).push(record);
  });

  const subjectTotals = new Map(
    [...bySubject.entries()].map(([subject, list]) => [subject, list.length])
  );
  const subjectSelected = new Map([...bySubject.keys()].map(subject => [subject, 0]));
  const selected = [];

  while (selected.length < DAILY_REVIEW_LIMIT) {
    const availableSubjects = [...bySubject.keys()].filter(
      subject => bySubject.get(subject).length > 0
    );
    if (!availableSubjects.length) break;

    // 選択済み比率が最も低い科目を選び、対象数に応じた比率を保つ。
    availableSubjects.sort((a, b) => {
      const ratioA = subjectSelected.get(a) / subjectTotals.get(a);
      const ratioB = subjectSelected.get(b) / subjectTotals.get(b);
      if (ratioA !== ratioB) return ratioA - ratioB;
      return getSpacedReviewPriority(bySubject.get(b)[0], today) -
        getSpacedReviewPriority(bySubject.get(a)[0], today);
    });

    const subject = availableSubjects[0];
    selected.push(bySubject.get(subject).shift());
    subjectSelected.set(subject, subjectSelected.get(subject) + 1);
  }

  const set = {
    date: today,
    generatedAt: new Date().toISOString(),
    limit: DAILY_REVIEW_LIMIT,
    items: selected.map(record => ({
      id: record.id,
      questionId: record.questionId || "",
      sourceId: record.sourceId || record.questionId || "",
      materialId: record.materialId || "",
      questionKey: record.questionKey || "",
      subject: record.subject || "その他",
      status: "pending"
    }))
  };
  await saveRecord("dailyReviewSets", set);
  return set;
}


// ===================================
// 今日の反復学習：一覧表示・開始
// ===================================

async function renderDailySpacedReview() {
  const card = document.querySelector(".daily-spaced-review-card");
  const list = document.getElementById("daily-spaced-review-list");
  const summary = document.getElementById("daily-spaced-review-summary");
  const total = document.getElementById("daily-spaced-review-total");
  const date = document.getElementById("daily-spaced-review-date");
  const empty = document.getElementById("daily-spaced-review-empty");
  const completedMessage = document.getElementById("daily-spaced-review-complete");
  if (!card || !list || !summary || !total || !date || !empty || !completedMessage) return;

  list.replaceChildren();
  summary.replaceChildren();
  card.hidden = false;
  completedMessage.hidden = true;

  const today = getReviewLocalDate();
  date.textContent = today.replaceAll("-", "/");
  const set = await generateDailySpacedReviewSet();
  const schedules = await getAllRecords("reviewSchedules");
  const scheduleMap = new Map(schedules.map(record => [record.id, record]));
  const items = (set.items || []).map(entry => ({
    ...entry,
    schedule: scheduleMap.get(entry.id)
  })).filter(entry => entry.schedule);
  const completedCount = items.filter(item => item.status === "answered").length;
  const pendingItems = items.filter(item => item.status !== "answered");

  total.textContent = completedCount + " / " + items.length + "問完了";

  // 今日の対象が1問以上あり、すべて解き終わっていればカードを完了メッセージに置き換える。
  if (items.length > 0 && pendingItems.length === 0) {
    card.hidden = true;
    completedMessage.hidden = false;
    return;
  }

  empty.hidden = pendingItems.length > 0 || items.length > 0;

  const subjectCounts = new Map();
  pendingItems.forEach(item => {
    const subject = item.subject || "その他";
    subjectCounts.set(subject, (subjectCounts.get(subject) || 0) + 1);
  });
  subjectCounts.forEach((count, subject) => {
    const chip = document.createElement("span");
    chip.className = "daily-spaced-review-chip";
    chip.textContent = subject + " " + count + "問";
    summary.appendChild(chip);
  });

  pendingItems.forEach((entry, index) => {
    const record = entry.schedule;
    const cardItem = document.createElement("article");
    cardItem.className = "daily-spaced-review-item";

    const main = document.createElement("div");
    main.className = "daily-spaced-review-item-main";

    const heading = document.createElement("div");
    heading.className = "daily-spaced-review-item-heading";
    const title = document.createElement("strong");
    title.textContent = (index + 1) + ". " + (record.prompt || "問題");

    const context = document.createElement("p");
    context.className = "daily-spaced-review-context";
    context.textContent = [record.subject || "その他", record.material || "", record.unit || ""]
      .filter(Boolean).join(" ・ ");

    const stageLabel = record.mastered
      ? "定着確認"
      : "第" + Math.min((record.stage || 0) + 1, SPACED_REVIEW_INTERVALS.length) + "段階";
    const details = document.createElement("p");
    details.className = "daily-spaced-review-details";
    details.textContent = [
      stageLabel,
      record.nextReviewDate ? "復習予定：" + record.nextReviewDate : "次回予定なし",
      record.lastTouchedDate ? "最終接触：" + record.lastTouchedDate : ""
    ].filter(Boolean).join(" ・ ");

    heading.appendChild(title);
    main.append(heading, context, details);

    const action = document.createElement("button");
    action.type = "button";
    action.className = "primary-button";
    action.textContent = "演習する";
    action.addEventListener("click", () => startDailySpacedReviewItem(record));

    cardItem.append(main, action);
    list.appendChild(cardItem);
  });
}

// ===================================
// 復習スケジュール管理
// ===================================

async function renderReviewScheduleManagement() {
  const list = document.getElementById("review-schedule-list");
  const count = document.getElementById("review-schedule-count");
  if (!list || !count) return;

  list.replaceChildren();
  const today = getReviewLocalDate();
  const schedules = (await getAllRecords("reviewSchedules"))
    .filter(record => !record.mastered)
    .map(record => ({
      ...record,
      priorityScore: getSpacedReviewPriority(record, today)
    }))
    .sort((a, b) => b.priorityScore - a.priorityScore);

  count.textContent = `${schedules.length}問`;

  if (!schedules.length) {
    const empty = document.createElement("p");
    empty.className = "review-schedule-empty";
    empty.textContent = "現在、復習期限を迎えた問題はありません。次回の予定日は保持されています。";
    list.appendChild(empty);
    return;
  }

  schedules.forEach((record, index) => {
    const card = document.createElement("article");
    card.className = "review-schedule-item";

    const priorityLevel = record.priorityScore >= 500
      ? "high"
      : record.priorityScore >= 180
        ? "medium"
        : "low";
    card.classList.add(`priority-${priorityLevel}`);

    const heading = document.createElement("div");
    heading.className = "review-schedule-card-heading";

    const context = document.createElement("div");
    context.className = "review-schedule-context";

    const subject = document.createElement("span");
    subject.className = "review-schedule-subject";
    subject.textContent = record.subject || "その他";

    const material = document.createElement("span");
    material.className = "review-schedule-material";
    material.textContent = record.material || record.category || "";

    context.append(subject);
    if (material.textContent) context.append(material);

    const priority = document.createElement("span");
    priority.className = "review-schedule-priority";
    priority.textContent = priorityLevel === "high"
      ? "高優先"
      : priorityLevel === "medium"
        ? "中優先"
        : "通常";
    heading.append(context, priority);

    const title = document.createElement("strong");
    title.className = "review-schedule-question";
    title.textContent = record.unit
      ? `${record.unit}｜${record.prompt || "問題"}`
      : `${index + 1}. ${record.prompt || "問題"}`;

    const resultLabel = {
      correct: "○ 正解",
      review: "△ 要確認",
      incorrect: "× 不正解",
      timeout: "時間切れ",
      unanswered: "未解答"
    }[record.lastResult] || "記録なし";

    const stage = `第${Math.min((record.stage || 0) + 1, SPACED_REVIEW_INTERVALS.length)}段階`;
    const dueLabel = record.nextReviewDate
      ? (record.nextReviewDate <= today ? "今日・期限超過" : record.nextReviewDate)
      : "未設定";

    const details = document.createElement("div");
    details.className = "review-schedule-details";
    [
      ["復習段階", stage],
      ["次回復習", dueLabel],
      ["前回の結果", resultLabel],
      ["不正解回数", `${record.incorrectCount || 0}回`]
    ].forEach(([label, value]) => {
      const item = document.createElement("div");
      item.className = "review-schedule-detail";
      const name = document.createElement("span");
      name.textContent = label;
      const data = document.createElement("strong");
      data.textContent = value;
      item.append(name, data);
      details.appendChild(item);
    });

    const lastTouched = document.createElement("p");
    lastTouched.className = "review-schedule-last-touched";
    lastTouched.textContent = record.lastTouchedDate
      ? `最終接触：${record.lastTouchedDate}`
      : "最終接触：記録なし";

    const action = document.createElement("button");
    action.type = "button";
    action.className = "secondary-button review-schedule-action";
    action.textContent = "解き直す";
    action.addEventListener("click", () => startDailySpacedReviewItem(record));

    card.append(heading, title, details, lastTouched, action);
    list.appendChild(card);
  });
}

async function renderIncorrectReviewLibrary() {
  const list = document.getElementById("incorrect-review-list");
  const count = document.getElementById("incorrect-review-count");
  if (!list || !count) return;

  list.replaceChildren();
  const schedules = (await getAllRecords("reviewSchedules"))
    .filter(record =>
      (record.incorrectCount || 0) > 0 &&
      record.lastResult !== "correct"
    )
    .sort((a, b) =>
      (b.incorrectCount || 0) - (a.incorrectCount || 0) ||
      String(a.lastTouchedDate || "").localeCompare(String(b.lastTouchedDate || ""))
    );

  count.textContent = `${schedules.length}問`;
  if (!schedules.length) {
    const empty = document.createElement("p");
    empty.className = "review-schedule-empty";
    empty.textContent = "間違えた問題はまだありません。演習で間違えると、ここに自動で追加されます。";
    list.appendChild(empty);
    return;
  }

  schedules.forEach((record, index) => {
    const card = document.createElement("article");
    card.className = "review-schedule-item";

    const main = document.createElement("div");
    main.className = "review-schedule-main";

    const title = document.createElement("strong");
    title.className = "review-schedule-question";
    title.textContent = `${index + 1}. ${record.prompt || "問題"}`;

    const meta = document.createElement("p");
    meta.textContent = [
      record.subject || "その他",
      record.material || "",
      record.unit || "",
      `間違い ${record.incorrectCount || 0}回`,
      record.lastTouchedDate ? `最終接触：${record.lastTouchedDate}` : ""
    ].filter(Boolean).join(" ・ ");

    main.append(title, meta);
    const action = document.createElement("button");
    action.type = "button";
    action.className = "secondary-button";
    action.textContent = "解き直す";
    action.addEventListener("click", () => startDailySpacedReviewItem(record));

    card.append(main, action);
    list.appendChild(card);
  });
}

async function startDailySpacedReviewItem(record) {
  // 今日の復習・復習スケジュール・間違えた問題の各一覧から開始した演習は、
  // 種類や途中の正誤記録にかかわらず復習メニューへ戻す。
  exerciseReturnView = "review-view";
  if (!record) return;

  if (record.id.startsWith("math:")) {
    if (!record.questionData) {
      alert("この数学問題のデータがありません。今後の演習から復習対象に登録されます。");
      return;
    }
    const data = record.questionData;
    const item = {
      id: record.id,
      type: "math",
      prompt: data.prompt || record.prompt,
      answer: (data.answers || [record.answer])[0],
      answers: data.answers || [record.answer],
      explanation: data.explanation || "",
      unit: data.unit || record.unit || "",
      difficulty: data.difficulty || "basic",
      type: data.type || "review",
      mixedEligible: typeof data.mixedEligible === "boolean" ? data.mixedEligible : undefined,
      subject: record.subject || "数学"
    };
    startSavedMathReview(item);
    mathSpacedReviewMode = true;
    mathSpacedReviewId = record.id;
    return;
  }

  if (record.id.startsWith("vocab:")) {
    const parsedId = parseVocabularyReviewId(record.id);
    const questionId = record.questionId || parsedId?.questionId;
    const materialId = record.materialId || parsedId?.materialId || "";
    const questionKey = record.questionKey ||
      (materialId && questionId ? createQuestionKey(materialId, questionId) : "");
    const question = studyDatabase.find(item =>
      (questionKey && item.questionKey === questionKey) ||
      (item.id === questionId && (!materialId || item.materialId === materialId))
    );
    if (!question) {
      alert("この単語データが見つかりません。教材を再インポートしてください。");
      return;
    }
    const item = {
      questionId,
      sourceId: record.sourceId || question.sourceId || question.id,
      questionKey: question.questionKey || createQuestionKey(question.materialId, question.sourceId || question.id),
      materialId: record.materialId || question.materialId || "",
      subject: record.subject || "英語",
      category: record.material || question.material || "単語",
      prompt: record.prompt,
      answer: record.answer,
      isJapaneseToEnglish: record.prompt === question.meaning,
      answerMode: "choice"
    };
    instantSpacedReviewMode = true;
    await startSavedVocabularyReview(item);
    return;
  }

  alert("この問題形式はまだ反復学習に対応していません。");
}
