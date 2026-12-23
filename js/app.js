"use strict";

// ===================================
// ① DOM取得
// ===================================

const chart = document.getElementById("chart");

const graphLabel = document.getElementById("graph-label");
const graphValue = document.getElementById("graph-value");
const chartDetail = document.getElementById("chart-detail");

const timeButton = document.getElementById("time-button");
const accuracyButton = document.getElementById("accuracy-button");

const weekButton = document.getElementById("week-button");
const monthButton = document.getElementById("month-button");

const typeSlider = document.getElementById("type-slider");
const periodSlider = document.getElementById("period-slider");

let currentType = "time";
let currentPeriod = "week";

// ===================================
// ② 共通処理
// ===================================

// 日付を YYYY-MM-DD 形式にする
function getDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

// 週の月曜日を取得
function getMonday(date) {
  const monday = new Date(date);

  monday.setHours(0, 0, 0, 0);
  monday.setDate(
    monday.getDate() - (monday.getDay() + 6) % 7
  );

  return monday;
}

// 秒数を時間・分に変換
function formatDuration(seconds) {
  const totalMinutes = Math.floor(seconds / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  return `${hours}時間${minutes}分`;
}

// 学習データ読み込み
async function loadStudySessions() {
  await dbReady;
  return await getAllRecords("sessions");
}

// ===================================
// ③ 日別データ集計
// ===================================

function getDailyStats(sessions, dateKey) {
  let studySeconds = 0;
  let correct = 0;
  let answered = 0;

  sessions.forEach(session => {
    if (!session.startedAt) return;

    const sessionDate = new Date(session.startedAt);

    if (
      !Number.isFinite(sessionDate.getTime()) ||
      getDateKey(sessionDate) !== dateKey
    ) {
      return;
    }

    const seconds = Number(session.answeringDurationSeconds);

    if (Number.isFinite(seconds) && seconds > 0) {
      studySeconds += seconds;
    }

    // 復習セッションの解答結果は正答率に含めない。学習時間は記録する。
    if (session.excludeFromAccuracy) return;

    (session.questions || []).forEach(question => {
      if (
        question.result !== "correct" &&
        question.result !== "incorrect"
      ) {
        return;
      }

      answered++;

      if (question.result === "correct") {
        correct++;
      }
    });
  });

  return {
    studySeconds,
    correct,
    answered,
    accuracy: answered > 0
      ? Math.round(correct / answered * 100)
      : null
  };
}

// ===================================
// ④ グラフデータ作成
// ===================================

let data = {
  time: {},
  accuracy: {}
};

async function createGraphData() {
  const sessions = await loadStudySessions();
  const today = new Date();

  // 今日の学習時間
  const todayStats = getDailyStats(
    sessions,
    getDateKey(today)
  );

  document.getElementById("today-study-time").textContent =
    formatDuration(todayStats.studySeconds);

  // 今日を含む過去7日間
const weekStart = new Date(today);
weekStart.setHours(0, 0, 0, 0);
weekStart.setDate(weekStart.getDate() - 6);

const weekTimeValues = [];
const weekAccuracyValues = [];
const weekLabels = [];

let weekStudySeconds = 0;
let weekCorrect = 0;
let weekAnswered = 0;

// 過去7日間のデータ
for (let i = 0; i < 7; i++) {
  const date = new Date(weekStart);
  date.setDate(weekStart.getDate() + i);

  const stats = getDailyStats(
    sessions,
    getDateKey(date)
  );

  weekTimeValues.push(stats.studySeconds);
  weekAccuracyValues.push(stats.accuracy);

  weekLabels.push({
    date: `${date.getMonth() + 1}/${date.getDate()}`,
    day: ["日", "月", "火", "水", "木", "金", "土"][date.getDay()]
  });

  weekStudySeconds += stats.studySeconds;
  weekCorrect += stats.correct;
  weekAnswered += stats.answered;
}

const weeklyAccuracy = weekAnswered > 0
  ? Math.round(weekCorrect / weekAnswered * 100)
  : null;

document.getElementById("weekly-accuracy").textContent =
  weeklyAccuracy === null ? "--%" : `${weeklyAccuracy}%`;

  // 月間データ（直近1か月分の週単位）
const monthTimeValues = [];
const monthAccuracyValues = [];
const monthLabels = [];

const todayEnd = new Date(today);
todayEnd.setHours(23, 59, 59, 999);

// 今日を含む週の月曜日
const currentMonday = getMonday(today);

// 直近5週間分の開始日
const monthStart = new Date(currentMonday);
monthStart.setDate(monthStart.getDate() - 28);

// 週ごとに集計
for (
  let start = new Date(monthStart);
  start <= currentMonday;
  start.setDate(start.getDate() + 7)
) {
  const weekStart = new Date(start);
  const weekEnd = new Date(start);
  weekEnd.setDate(weekEnd.getDate() + 7);

  let seconds = 0;
  let correct = 0;
  let answered = 0;

  // 週の開始日から今日まで集計
  for (
    let date = new Date(weekStart);
    date < weekEnd && date <= todayEnd;
    date.setDate(date.getDate() + 1)
  ) {
    const stats = getDailyStats(
      sessions,
      getDateKey(date)
    );

    seconds += stats.studySeconds;
    correct += stats.correct;
    answered += stats.answered;
  }

  monthTimeValues.push(seconds);

  monthAccuracyValues.push(
    answered > 0
      ? Math.round(correct / answered * 100)
      : null
  );

  // 週の開始日を表示
  monthLabels.push({
    date: `${weekStart.getMonth() + 1}/${weekStart.getDate()}`,
    day: ["日", "月", "火", "水", "木", "金", "土"][weekStart.getDay()]
  });
}
  
  // データ保存
  data.time = {
    week: {
      value: formatDuration(weekStudySeconds),
      values: weekTimeValues,
      labels: weekLabels
    },
    month: {
      value: formatDuration(
        monthTimeValues.reduce((a, b) => a + b, 0)
      ),
      values: monthTimeValues,
      labels: monthLabels
    }
  };

  data.accuracy = {
  week: {
    value: weeklyAccuracy === null ? "--%" : `${weeklyAccuracy}%`,
    values: weekAccuracyValues,
    labels: weekLabels
  },
  month: {
    value: (() => {
      let correct = 0;
      let answered = 0;

      for (
        let date = new Date(monthStart);
        date <= todayEnd;
        date.setDate(date.getDate() + 1)
      ) {
        const stats = getDailyStats(
          sessions,
          getDateKey(date)
        );

        correct += stats.correct;
        answered += stats.answered;
      }

      return answered > 0
        ? `${Math.round(correct / answered * 100)}%`
        : "--%";
    })(),
    values: monthAccuracyValues,
    labels: monthLabels
  }
};
}

// ===================================
// ⑤ 棒グラフ
// ===================================

function drawBarChart(values, labels) {
  chart.className = "chart";

  const maxValue = Math.max(...values, 1);

  values.forEach((value, index) => {
    const item = document.createElement("div");
    item.className = "chart-item";

    const bar = document.createElement("div");
    bar.className = "chart-bar";

    bar.style.height = `${Math.max(
      value > 0 ? 3 : 0,
      value / maxValue * 100
    )}%`;

    const label = document.createElement("span");
    label.className = "chart-date-label";

    const date = document.createElement("span");
    date.textContent = labels[index].date;

    const day = document.createElement("span");
    day.textContent = `(${labels[index].day})`;

    label.appendChild(date);
    label.appendChild(day);

    item.appendChild(bar);
    item.appendChild(label);

    item.addEventListener("click", () => {
      showDetail(index);
    });

    chart.appendChild(item);
  });
}

// ===================================
// ⑥ 折れ線グラフ
// ===================================

function drawLineChart(values, labels) {
  chart.className = "chart line-chart";

  const svgNS = "http://www.w3.org/2000/svg";

  const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("viewBox", "0 0 320 110");
  svg.setAttribute("preserveAspectRatio", "none");

  // 横線
  [20, 55, 90].forEach(y => {
    const line = document.createElementNS(svgNS, "line");

    line.setAttribute("x1", "10");
    line.setAttribute("x2", "310");
    line.setAttribute("y1", y);
    line.setAttribute("y2", y);
    line.setAttribute("stroke", "#e5e9f2");
    line.setAttribute("stroke-width", "1");

    svg.appendChild(line);
  });

  // データのある点だけを取得
  const validPoints = values
    .map((value, index) => {
      if (value === null) return null;

      const x = values.length === 1
        ? 160
        : 10 + index * (300 / (values.length - 1));

      const y = 90 - (value / 100) * 70;

      return { x, y, index };
    })
    .filter(point => point !== null);

  // 線を描画
  if (validPoints.length > 1) {
    const polyline = document.createElementNS(svgNS, "polyline");

    polyline.setAttribute(
      "points",
      validPoints.map(p => `${p.x},${p.y}`).join(" ")
    );

    polyline.setAttribute("fill", "none");
    polyline.setAttribute("stroke", "#4263eb");
    polyline.setAttribute("stroke-width", "3");
    polyline.setAttribute("stroke-linecap", "round");
    polyline.setAttribute("stroke-linejoin", "round");

    svg.appendChild(polyline);
  }

  // 点を描画
  validPoints.forEach(point => {
    const circle = document.createElementNS(svgNS, "circle");

    circle.setAttribute("cx", point.x);
    circle.setAttribute("cy", point.y);
    circle.setAttribute("r", "4");
    circle.setAttribute("fill", "#4263eb");
    circle.setAttribute("stroke", "white");
    circle.setAttribute("stroke-width", "2");
    circle.style.cursor = "pointer";

    circle.addEventListener("click", () => {
      showDetail(point.index);
    });

    svg.appendChild(circle);
  });

  chart.appendChild(svg);

  // ラベル
  const labelContainer = document.createElement("div");
  labelContainer.className = "line-labels";

 labels.forEach(labelText => {
  const label = document.createElement("span");
  label.className = "chart-date-label";

  const date = document.createElement("span");
  date.textContent = labelText.date;

  const day = document.createElement("span");
  day.textContent = `(${labelText.day})`;

  label.appendChild(date);
  label.appendChild(day);

  labelContainer.appendChild(label);
});

  chart.appendChild(labelContainer);
}

// ===================================
// ⑦ 詳細表示
// ===================================

function showDetail(index) {
  const currentData = data[currentType][currentPeriod];

  const label =
  `${currentData.labels[index].date}(${currentData.labels[index].day})`;
  const value = currentData.values[index];

  let result;

  if (value === null) {
    result = "学習データなし";
  } else if (currentType === "time") {
    result = formatDuration(value);
  } else {
    result = `${value}%`;
  }

  chartDetail.textContent = `${label}：${result}`;
}

// ===================================
// ⑧ グラフ更新
// ===================================

function renderChart() {
  const currentData = data[currentType][currentPeriod];

  graphLabel.textContent =
    (currentPeriod === "week" ? "直近7日間の" : "直近5週間の") +
    (currentType === "time" ? "学習時間" : "平均正答率");

  graphValue.textContent = currentData.value;

  chart.innerHTML = "";

  chartDetail.textContent =
    "グラフをタッチすると詳細が表示されます";

  if (currentType === "time") {
    drawBarChart(currentData.values, currentData.labels);
  } else {
    drawLineChart(currentData.values, currentData.labels);
  }

  // ボタン状態
  timeButton.classList.toggle("active", currentType === "time");
  accuracyButton.classList.toggle("active", currentType === "accuracy");

  weekButton.classList.toggle("active", currentPeriod === "week");
  monthButton.classList.toggle("active", currentPeriod === "month");

  // スライダー
  typeSlider.classList.toggle("right", currentType === "accuracy");
  periodSlider.classList.toggle("right", currentPeriod === "month");
}

// ===================================
// ⑨ ボタン操作
// ===================================

timeButton.addEventListener("click", () => {
  currentType = "time";
  renderChart();
});

accuracyButton.addEventListener("click", () => {
  currentType = "accuracy";
  renderChart();
});

weekButton.addEventListener("click", () => {
  currentPeriod = "week";
  renderChart();
});

monthButton.addEventListener("click", () => {
  currentPeriod = "month";
  renderChart();
});

// ===================================
// ⑩ 設定画面
// ===================================

const settingsView = document.getElementById("settings-view");
const settingsButton = document.getElementById("settings-button");

const homeSections = document.querySelectorAll(
  ".analysis, .menu"
);

// 設定画面の切り替え
settingsButton.addEventListener("click", () => {
  const isSettingsOpen = !settingsView.hidden;

  settingsView.hidden = isSettingsOpen;

  // 設定画面ではメニューを開けないよう、ハンバーガーボタン自体を非表示にする。
  const menuToggle = document.getElementById("menu-toggle");
  if (menuToggle) {
    menuToggle.hidden = !isSettingsOpen;
    menuToggle.setAttribute("aria-expanded", "false");
  }

  homeSections.forEach(section => {
    section.hidden = !isSettingsOpen;
  });

  // ホーム画面だけスクロールを固定し、設定画面では通常スクロールに戻す。
  document.body.classList.toggle("home-screen", isSettingsOpen);

  // 設定画面を開くたびに端末内の保存値・保存領域の状態を読み直す。
  if (!isSettingsOpen) {
    loadReviewNotificationSettings();
    updateStorageStatus();
  }

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
});

// ===================================
// ⑪ 毎日の復習通知設定
// ===================================

const REVIEW_NOTIFICATION_SETTINGS_KEY = "myStudyReviewNotificationSettings";
const REVIEW_NOTIFICATION_API = "https://my-study-notifications.yosito-omuraisu.workers.dev";
const DEVICE_ID_KEY = "myStudyPushDeviceId";
const DEVICE_TOKEN_KEY = "myStudyPushDeviceToken";
const notificationEnabled = document.getElementById("review-notification-enabled");
const notificationTime = document.getElementById("review-notification-time");
const notificationSave = document.getElementById("review-notification-save");
const notificationStatus = document.getElementById("review-notification-status");

// 英語音声設定はホーム画面と演習画面で同じ値を共有する。
const VOCABULARY_AUDIO_SETTINGS_KEY = "myStudyVocabularyAudioEnabled";
const vocabularyAudioEnabled = document.getElementById("vocabulary-audio-enabled");
function loadVocabularyAudioSetting() {
  const saved = localStorage.getItem(VOCABULARY_AUDIO_SETTINGS_KEY);
  const enabled = saved === null ? true : saved === "true";
  if (vocabularyAudioEnabled) vocabularyAudioEnabled.checked = enabled;
}
if (vocabularyAudioEnabled) {
  loadVocabularyAudioSetting();
  vocabularyAudioEnabled.addEventListener("change", () => {
    localStorage.setItem(VOCABULARY_AUDIO_SETTINGS_KEY, String(vocabularyAudioEnabled.checked));
  });
}

function loadReviewNotificationSettings() {
  let settings = { enabled: false, time: "19:00" };
  try {
    const saved = JSON.parse(localStorage.getItem(REVIEW_NOTIFICATION_SETTINGS_KEY) || "null");
    if (saved && typeof saved === "object") settings = { ...settings, ...saved };
  } catch (error) {
    console.warn("通知設定を読み込めませんでした。", error);
  }
  notificationEnabled.checked = Boolean(settings.enabled);
  notificationTime.value = /^([01]\d|2[0-3]):[0-5]\d$/.test(settings.time)
    ? settings.time : "19:00";
}

function getPushDeviceCredentials() {
  let deviceId = localStorage.getItem(DEVICE_ID_KEY);
  let deviceToken = localStorage.getItem(DEVICE_TOKEN_KEY);

  if (!deviceId) {
    deviceId = crypto.randomUUID();
    localStorage.setItem(DEVICE_ID_KEY, deviceId);
  }

  if (!deviceToken) {
    const bytes = crypto.getRandomValues(new Uint8Array(32));
    deviceToken = Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
    localStorage.setItem(DEVICE_TOKEN_KEY, deviceToken);
  }

  return { deviceId, deviceToken };
}

function decodeVapidPublicKey(value) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - normalized.length % 4) % 4);
  const raw = atob(padded);
  return Uint8Array.from(raw, character => character.charCodeAt(0));
}

async function callReviewNotificationApi(path, body) {
  const response = await fetch(REVIEW_NOTIFICATION_API + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });

  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(result.error || "通知サーバーとの通信に失敗しました。");
  }
  return result;
}

async function enableReviewPush(settings) {
  if (!window.isSecureContext) {
    throw new Error("安全な接続（HTTPS）でアプリを開いてください。");
  }
  if (!("Notification" in window) || !("serviceWorker" in navigator) || !("PushManager" in window)) {
    throw new Error("このブラウザはプッシュ通知に対応していません。");
  }

  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    throw new Error("通知が許可されていません。ブラウザの設定を確認してください。");
  }

  const registration = await navigator.serviceWorker.ready;
  let subscription = await registration.pushManager.getSubscription();

  if (!subscription) {
    const keyResponse = await fetch(REVIEW_NOTIFICATION_API + "/vapid-public-key");
    if (!keyResponse.ok) throw new Error("通知サーバーの公開鍵を取得できませんでした。");
    const keyData = await keyResponse.json();

    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: decodeVapidPublicKey(keyData.publicKey)
    });
  }

  const credentials = getPushDeviceCredentials();
  await callReviewNotificationApi("/subscribe", {
    ...credentials,
    subscription: subscription.toJSON(),
    notificationTime: settings.time,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Tokyo"
  });
}

async function disableOrUpdateReviewPush(settings) {
  if (!("serviceWorker" in navigator)) return;
  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.getSubscription();
  if (!subscription) return;

  const credentials = getPushDeviceCredentials();
  await callReviewNotificationApi("/settings", {
    ...credentials,
    enabled: settings.enabled,
    notificationTime: settings.time,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Tokyo"
  });
}

notificationSave.addEventListener("click", async () => {
  notificationSave.disabled = true;
  notificationStatus.textContent = "通知設定を保存しています...";

  const settings = {
    enabled: notificationEnabled.checked,
    time: /^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(notificationTime.value)
      ? notificationTime.value : "19:00"
  };

  // 通知サーバーの状態にかかわらず、ユーザーの設定値は先に端末へ保存する。
  try {
    localStorage.setItem(REVIEW_NOTIFICATION_SETTINGS_KEY, JSON.stringify(settings));
  } catch (error) {
    console.error("通知設定を端末に保存できませんでした。", error);
    notificationStatus.textContent = "端末への保存に失敗しました。ブラウザの保存領域を確認してください。";
    notificationSave.disabled = false;
    return;
  }

  try {
    if (settings.enabled) {
      await enableReviewPush(settings);
    } else {
      await disableOrUpdateReviewPush(settings);
    }

    notificationStatus.textContent = settings.enabled
      ? `毎日${settings.time}に学習リマインダーを送る設定にしました。`
      : "学習リマインダーをOFFにしました。";
  } catch (error) {
    console.error("学習リマインダーの配信設定の同期に失敗しました。", error);
    notificationStatus.textContent = `設定は端末に保存しましたが、通知配信の同期に失敗しました：${error.message || "通信エラー"}`;
  } finally {
    notificationSave.disabled = false;
  }
});

loadReviewNotificationSettings();

// ===================================
// 端末内ストレージの保護状態
// ===================================

const storageStatus = document.getElementById("storage-status");
const storagePersistButton = document.getElementById("storage-persist-button");

function formatStorageBytes(bytes) {
  if (!Number.isFinite(bytes)) return "不明";
  const mb = bytes / 1024 / 1024;
  return mb >= 1024 ? (mb / 1024).toFixed(2) + " GB" : mb.toFixed(1) + " MB";
}

async function updateStorageStatus() {
  if (!storageStatus) return;

  if (!navigator.storage) {
    storageStatus.textContent = "このブラウザでは保存領域の状態を確認できません。";
    if (storagePersistButton) storagePersistButton.disabled = true;
    return;
  }

  try {
    const [persisted, estimate] = await Promise.all([
      typeof navigator.storage.persisted === "function"
        ? navigator.storage.persisted()
        : Promise.resolve(false),
      typeof navigator.storage.estimate === "function"
        ? navigator.storage.estimate()
        : Promise.resolve({})
    ]);

    const protection = persisted
      ? "保護が有効です"
      : "通常の保存領域（ブラウザの判断で消去される可能性があります）";
    const usage = Number.isFinite(estimate.usage) && Number.isFinite(estimate.quota)
      ? " 使用量：" + formatStorageBytes(estimate.usage) + " / " + formatStorageBytes(estimate.quota)
      : "";

    storageStatus.textContent = protection + usage;
    if (storagePersistButton) {
      storagePersistButton.disabled = persisted || typeof navigator.storage.persist !== "function";
      storagePersistButton.textContent = persisted ? "保護は有効です" : "保存領域の保護をリクエスト";
    }
  } catch (error) {
    console.warn("保存領域の状態を確認できませんでした。", error);
    storageStatus.textContent = "保存領域の状態を確認できませんでした。";
  }
}

if (storagePersistButton) {
  storagePersistButton.addEventListener("click", async () => {
    storagePersistButton.disabled = true;
    storageStatus.textContent = "ブラウザへ保存領域の保護をリクエストしています...";
    try {
      const granted = await navigator.storage.persist();
      await updateStorageStatus();
      if (!granted) {
        storageStatus.textContent += " ブラウザが保護を許可しませんでした。定期的にバックアップしてください。";
      }
    } catch (error) {
      console.error("保存領域の保護リクエストに失敗しました。", error);
      storageStatus.textContent = "保護をリクエストできませんでした。定期的にバックアップしてください。";
      storagePersistButton.disabled = false;
    }
  });
}

updateStorageStatus();

// ===================================
// ⑫ データバックアップ
// ===================================

const backupButton = document.getElementById("backup-button");
const backupStatus = document.getElementById("backup-status");

backupButton.addEventListener("click", async () => {
  backupButton.disabled = true;
  backupStatus.textContent = "バックアップを作成しています...";

  try {
    const backup = await downloadDatabaseBackup();
    const counts = backup.recordCounts || {};
    const total = Object.values(counts).reduce((sum, count) => sum + Number(count || 0), 0);
    const questionCount = Number(counts.questions || 0) + Number(counts.questionBankV2 || 0);
    const progressCount = Number(counts.history || 0) + Number(counts.questionProgressV2 || 0);
    const createdAt = new Date(backup.createdAt).toLocaleString("ja-JP");
    backupStatus.textContent =
      `バックアップを保存しました。作成日時：${createdAt}／問題データ：${questionCount}件／学習履歴：${progressCount}件／学習セッション：${counts.sessions || 0}件／全データ：${total}件`;
  } catch (error) {
    console.error("バックアップに失敗しました。", error);
    backupStatus.textContent = "バックアップに失敗しました。";
  } finally {
    backupButton.disabled = false;
  }
});

// ===================================
// ⑫ データ復元
// ===================================

const restoreFile = document.getElementById("restore-file");
const restoreButton = document.getElementById("restore-button");
const restoreStatus = document.getElementById("restore-status");

restoreButton.addEventListener("click", async () => {
  const file = restoreFile.files[0];

  if (!file) {
    restoreStatus.textContent = "バックアップファイルを選択してください。";
    return;
  }

  const confirmed = confirm(
    "現在の学習データは、バックアップの内容に置き換わります。\n復元に失敗した場合も含め、事前に「データをバックアップ」から現在のデータを保存してください。\n復元してもよろしいですか？"
  );

  if (!confirmed) {
    return;
  }

  restoreButton.disabled = true;
  restoreStatus.textContent = "データを復元しています...";

  try {
    const text = await file.text();
    const backup = JSON.parse(text);

    const restoredCounts = await restoreDatabaseBackup(backup);
    const restoredTotal = Object.values(restoredCounts).reduce((sum, count) => sum + count, 0);

    alert(
      `データを復元し、全${restoredTotal}件のレコードを照合しました。画面を再読み込みします。`
    );
    window.location.reload();

  } catch (error) {
    console.error("復元に失敗しました。", error);

    restoreStatus.textContent =
      error instanceof SyntaxError
        ? "ファイルの形式が正しくありません。"
        : error.message || "復元に失敗しました。";

  } finally {
    restoreButton.disabled = false;
  }
});

// ===================================
// データ診断（読み取り専用）
// ===================================

const diagnosticsButton = document.getElementById("data-diagnostics-button");
const diagnosticsResult = document.getElementById("data-diagnostics-result");

// 設定画面から診断UIを外した構成でも、ホーム画面の初期化を止めない。
if (diagnosticsButton && diagnosticsResult) {
  diagnosticsButton.addEventListener("click", async () => {
  diagnosticsButton.disabled = true;
  diagnosticsResult.textContent = "端末内のデータを確認しています...";

  try {
    await dbReady;
    const storeNames = [
      "questions", "history", "sessions", "synonyms",
      "materials", "reviewItems", "reviewSchedules", "dailyReviewSets",
      "questionBankV2", "questionProgressV2", "routines", "todoTemplates", "todoDaily"
    ];
    const recordsByStore = {};
    for (const storeName of storeNames) {
      recordsByStore[storeName] = await getAllRecords(storeName);
    }

    const questions = recordsByStore.questions;
    const v2Questions = recordsByStore.questionBankV2;
    const v2Progress = recordsByStore.questionProgressV2;
    const materials = recordsByStore.materials;
    const materialIds = new Set(materials.map(item => String(item.id)));
    const v2QuestionKeys = new Set(v2Questions.map(item => item.questionKey || item.id));
    const missingQuestionIds =
      questions.filter(item => item.id === undefined || item.id === null || item.id === "").length +
      v2Questions.filter(item => !(item.sourceId || item.id)).length;
    const missingMaterialReferences =
      questions.filter(item => !item.materialId || !materialIds.has(String(item.materialId))).length +
      v2Questions.filter(item => !item.materialId || !materialIds.has(String(item.materialId))).length;
    const orphanedProgress = v2Progress.filter(item =>
      !v2QuestionKeys.has(item.questionKey || item.id)
    ).length;

    const labels = {
      questions: "問題データ",
      history: "学習履歴",
      sessions: "学習セッション",
      synonyms: "類義語データ",
      materials: "教材情報",
      reviewItems: "保存した問題",
      reviewSchedules: "復習スケジュール",
      dailyReviewSets: "日別復習セット",
      questionBankV2: "新形式の問題データ",
      questionProgressV2: "新形式の学習履歴"
    };

    const list = document.createElement("ul");
    list.className = "data-diagnostics-list";
    for (const storeName of storeNames) {
      const item = document.createElement("li");
      item.textContent = `${labels[storeName]}：${recordsByStore[storeName].length.toLocaleString("ja-JP")}件`;
      list.appendChild(item);
    }

    const checks = document.createElement("p");
    checks.className = "data-diagnostics-checks";
    checks.textContent = missingQuestionIds === 0 &&
      missingMaterialReferences === 0 && orphanedProgress === 0
      ? "基本チェック：問題IDの欠落なし／教材参照の不整合なし／学習履歴の参照切れなし"
      : `要確認：問題ID欠落 ${missingQuestionIds}件／教材参照不整合 ${missingMaterialReferences}件／学習履歴の参照切れ ${orphanedProgress}件`;

    diagnosticsResult.replaceChildren();
    diagnosticsResult.append(list, checks);

    if (navigator.storage && navigator.storage.estimate) {
      const estimate = await navigator.storage.estimate();
      if (Number.isFinite(estimate.usage) && Number.isFinite(estimate.quota)) {
        const storage = document.createElement("p");
        storage.className = "data-diagnostics-storage";
        storage.textContent = `ブラウザ保存領域の使用量：約${(estimate.usage / 1024 / 1024).toFixed(1)} MB / ${(estimate.quota / 1024 / 1024).toFixed(0)} MB`;
        diagnosticsResult.appendChild(storage);
      }
    }

    const note = document.createElement("p");
    note.className = "data-diagnostics-note";
    note.textContent = "この診断はデータを変更しません。教材をまたぐ過去のID衝突や、端末外のバックアップとの一致までは判定しません。";
    diagnosticsResult.appendChild(note);
  } catch (error) {
    console.error("データ診断に失敗しました。", error);
    diagnosticsResult.textContent = error.message || "データ診断に失敗しました。";
  } finally {
    diagnosticsButton.disabled = false;
  }
  });
}

// ===================================
// ⑬ 初期表示
// ===================================

async function initializeHome() {
  try {
    await createGraphData();
    renderChart();
  } catch (error) {
    console.error("ホーム画面の学習分析を初期化できませんでした。", error);
    graphValue.textContent = "データを読み込めません";
    chart.replaceChildren();
    chartDetail.textContent = "学習データの読み込みに失敗しました。ページを再読み込みしてください。";
    document.getElementById("today-study-time").textContent = "--";
    document.getElementById("weekly-accuracy").textContent = "--%";
  }
}

initializeHome();
