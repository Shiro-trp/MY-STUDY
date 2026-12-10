// 保存した英単語の復習を開始
// ===================================

async function startSavedVocabularyReview(item) {
  exerciseReturnView = "review-view";
  const question = studyDatabase.find(entry => entry.id === item.questionId);

  if (!question) {
    alert("この単語データが見つかりません。教材データを再インポートしてからお試しください。");
    return;
  }

  const isJapaneseToEnglish = item.isJapaneseToEnglish ??
    (item.prompt === question.meaning);

  document.querySelector(
    `input[name="instant-direction"][value="${isJapaneseToEnglish ? "ja-en" : "en-ja"}"]`
  ).checked = true;
  const answerMode = item.answerMode || "choice";
  document.querySelector(
    `input[name="instant-answer-mode"][value="${answerMode}"]`
  ).checked = true;

  currentSubject = item.subject || question.subject || "英語";
  currentCategory = item.category || question.material || "単語";
  currentQuestions = [question];
  instantAccuracyExcluded = true;
  currentQuestionChoices = answerMode === "choice"
    ? [generateChoices(question)]
    : [[]];

  if (answerMode === "choice" && !currentQuestionChoices[0]) {
    alert("この問題の4択を作成できませんでした。");
    return;
  }

  displayInstantQuestions();
}

// ===================================
// ㉒ 初期化
// ===================================

async function initializeProblemPage() {

  // IndexedDBの起動を待つ
  await dbReady;

  // 類義語データを読み込む
  synonymStatus = await loadSynonymStatus();

  // 学習履歴を読み込む
  studyHistory = await loadStudyHistory();

  // 学習セッションを読み込む
  studySessions = await loadStudySessions();

  // 問題データ読み込み
  await loadStudyDatabase();

  // 分析画面から指定された復習問題を開く
  const searchParams = new URLSearchParams(window.location.search);
  const reviewId = searchParams.get("review");
  const reviewUnit = searchParams.get("reviewUnit");
  const reviewGroup = searchParams.get("reviewGroup");

  if (reviewGroup) {
    try {
      const selectedGroup = JSON.parse(reviewGroup);
      const reviewItems = await getAllRecords("reviewItems");
      const matchingItems = reviewItems.filter(item => {
        const info = getReviewGroupInfo(item);
        return info.type === selectedGroup.type &&
          info.subject === selectedGroup.subject &&
          info.group === selectedGroup.group &&
          info.unit === selectedGroup.unit;
      });

      if (selectedGroup.type === "math") {
        startSavedMathUnitReview(matchingItems, selectedGroup.unit);
      } else if (selectedGroup.type === "vocabulary") {
        const label = [selectedGroup.subject, selectedGroup.group,
          selectedGroup.unit ? "UNIT " + selectedGroup.unit : "単元未分類"]
          .join("｜");
        await startSavedVocabularyUnitReview(matchingItems, label);
      } else {
        alert("この形式のまとめて復習にはまだ対応していません。");
      }
      return;
    } catch (error) {
      console.error("教科別の復習問題を読み込めませんでした。", error);
      alert("教科別の復習問題を読み込めませんでした。");
      return;
    }
  }

  if (reviewUnit) {
    try {
      const reviewItems = await getAllRecords("reviewItems");
      const matchingItems = reviewItems.filter(item =>
        item.type === "math" &&
        String(item.unit || "").split("｜")[0] === reviewUnit
      );
      startSavedMathUnitReview(matchingItems, reviewUnit);
      return;
    } catch (error) {
      console.error("単元別の復習問題を読み込めませんでした。", error);
      alert("単元別の復習問題を読み込めませんでした。");
      return;
    }
  }

  if (reviewId) {
    try {
      const reviewItem = await getReviewItem(reviewId);
      if (!reviewItem) {
        alert("復習リストに問題が見つかりません。");
        return;
      }

      if (reviewItem.type === "math") {
        startSavedMathReview(reviewItem);
      } else if (reviewItem.type === "vocabulary") {
        await startSavedVocabularyReview(reviewItem);
      } else {
        alert("この問題形式の解き直しにはまだ対応していません。");
      }
    } catch (error) {
      console.error("復習問題を開けませんでした。", error);
      alert("復習問題を開けませんでした。");
    }
  }
}

initializeProblemPage();// 教科・教材・単元を指定した復習グループの情報を取得
function getReviewGroupInfo(item) {
  if (item.type === "math") {
    const unitParts = String(item.unit || "").split("｜");
    const unitName = unitParts[0] || "数学";
    const course = ["場合の数と確率", "図形の性質", "数学と人間の活動"]
      .some(name => unitName.startsWith(name)) ? "数学A" : "数学Ⅰ";
    return { type: "math", subject: "数学", group: course, unit: unitName };
  }

  const material = item.material || item.category || "教材未分類";
  const subject = material.includes("ユメタン")
    ? "英語"
    : (item.subject || (item.type === "vocabulary" ? "英語" : "その他"));
  return {
    type: item.type,
    subject,
    group: item.category || item.material || "教材未分類",
    unit: item.unit || ""
  };
}

// 保存した英単語を教材・UNIT単位でまとめて復習
async function startSavedVocabularyUnitReview(items, groupLabel) {
  const validItems = items
    .map(item => ({
      item,
      question: studyDatabase.find(entry => entry.id === item.questionId)
    }))
    .filter(entry => entry.question);

  if (validItems.length === 0) {
    alert("この範囲の単語データが見つかりません。教材データを再インポートしてからお試しください。");
    return;
  }

  const firstItem = validItems[0].item;
  const isJapaneseToEnglish = Boolean(firstItem.isJapaneseToEnglish ??
    (firstItem.prompt === validItems[0].question.meaning));
  const answerMode = firstItem.answerMode || "choice";

  document.querySelector(
    `input[name="instant-direction"][value="${isJapaneseToEnglish ? "ja-en" : "en-ja"}"]`
  ).checked = true;
  document.querySelector(
    `input[name="instant-answer-mode"][value="${answerMode}"]`
  ).checked = true;

  currentSubject = firstItem.subject || validItems[0].question.subject || "英語";
  currentCategory = firstItem.category || firstItem.material || validItems[0].question.material || "単語";
  currentQuestions = validItems.map(entry => entry.question);
  currentQuestionChoices = answerMode === "choice"
    ? currentQuestions.map(question => generateChoices(question))
    : currentQuestions.map(() => []);
  if (answerMode === "choice" && currentQuestionChoices.some(choices => !choices)) {
    alert("4択を作成できない単語が含まれています。");
    return;
  }

  instantAccuracyExcluded = true;
  exerciseReturnView = "review-view";
  displayInstantQuestions();
  const instruction = document.getElementById("instant-question-instruction");
  if (instruction) {
    instruction.textContent = `${groupLabel}｜保存した単語の復習`;
  }
}

// 保存した英単語の復習を開始
// ===================================

async function startSavedVocabularyReview(item) {
  exerciseReturnView = "review-view";
  const question = studyDatabase.find(entry => entry.id === item.questionId);

  if (!question) {
    alert("この単語データが見つかりません。教材データを再インポートしてからお試しください。");
    return;
  }

  const isJapaneseToEnglish = item.isJapaneseToEnglish ??
    (item.prompt === question.meaning);

  document.querySelector(
    `input[name="instant-direction"][value="${isJapaneseToEnglish ? "ja-en" : "en-ja"}"]`
  ).checked = true;
  const answerMode = item.answerMode || "choice";
  document.querySelector(
    `input[name="instant-answer-mode"][value="${answerMode}"]`
  ).checked = true;

  currentSubject = item.subject || question.subject || "英語";
  currentCategory = item.category || question.material || "単語";
  currentQuestions = [question];
  instantAccuracyExcluded = true;
  currentQuestionChoices = answerMode === "choice"
    ? [generateChoices(question)]
    : [[]];

  if (answerMode === "choice" && !currentQuestionChoices[0]) {
    alert("この問題の4択を作成できませんでした。");
    return;
  }

  displayInstantQuestions();
}

// ===================================
// ㉒ 初期化
// ===================================

async function initializeProblemPage() {

  // IndexedDBの起動を待つ
  await dbReady;

  // 類義語データを読み込む
  synonymStatus = await loadSynonymStatus();

  // 学習履歴を読み込む
  studyHistory = await loadStudyHistory();

  // 学習セッションを読み込む
  studySessions = await loadStudySessions();

  // 問題データ読み込み
  await loadStudyDatabase();

  // 分析画面から指定された復習問題を開く
  const searchParams = new URLSearchParams(window.location.search);
  const reviewId = searchParams.get("review");
  const reviewUnit = searchParams.get("reviewUnit");

  if (reviewUnit) {
    try {
      const reviewItems = await getAllRecords("reviewItems");
      const matchingItems = reviewItems.filter(item =>
        item.type === "math" &&
        String(item.unit || "").split("｜")[0] === reviewUnit
      );
      startSavedMathUnitReview(matchingItems, reviewUnit);
      return;
    } catch (error) {
      console.error("単元別の復習問題を読み込めませんでした。", error);
      alert("単元別の復習問題を読み込めませんでした。");
      return;
    }
  }

  if (reviewId) {
    try {
      const reviewItem = await getReviewItem(reviewId);
      if (!reviewItem) {
        alert("復習リストに問題が見つかりません。");
        return;
      }

      if (reviewItem.type === "math") {
        startSavedMathReview(reviewItem);
      } else if (reviewItem.type === "vocabulary") {
        await startSavedVocabularyReview(reviewItem);
      } else {
        alert("この問題形式の解き直しにはまだ対応していません。");
      }
    } catch (error) {
      console.error("復習問題を開けませんでした。", error);
      alert("復習問題を開けませんでした。");
    }
  }
}

initializeProblemPage();