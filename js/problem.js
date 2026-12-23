"use strict";

// ===================================
// ① 画面切り替え
// ===================================

const views = document.querySelectorAll(".page-view");

function showView(viewId) {
  views.forEach(view => {
    view.hidden = view.id !== viewId;
  });

  // 類義語辞書を開いたときに候補を表示
  if (viewId === "synonym-view") {
    displaySynonymCandidates();
  }
  if (viewId === "review-view") {
    renderReviewMenu();
  }
  if (viewId === "database-import-view") {
    renderMaterialList();
  }
  if (viewId === "routine-view") {
    renderRoutineList();
  }

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

document.querySelectorAll("[data-view]").forEach(button => {
  button.addEventListener("click", () => {
    showView(button.dataset.view);
  });
});

let editingRoutineId = null;

document
  .getElementById("create-routine-button")
  .addEventListener("click", () => {
    resetRoutineForm();
    showView("routine-create-view");
  });

function resetRoutineForm() {
  editingRoutineId = null;
  document.getElementById("routine-name").value = "";
  subjectList.replaceChildren();
  subjectList.appendChild(createSubjectCard());
  document.querySelector('input[name="order-mode"][value="fixed"]').checked = true;
  document.querySelector('input[name="random-mode"][value="equal"]').checked = true;
  document.querySelector('input[name="exercise-mode"][value="practice"]').checked = true;
  scheduleEnabled.checked = false;
  document.getElementById("schedule-time").value = "06:30";
  document.querySelectorAll(".weekday-list input").forEach(input => input.checked = false);
  syncWeekdayPresetChecks();
  updateRandomSettings();
  updateScheduleSettings();
  document.getElementById("save-routine-button").textContent = "ルーティンを保存";
}

async function renderRoutineList() {
  const root = document.getElementById("routine-list");
  const empty = document.getElementById("routine-empty");
  if (!root || !empty) return;
  root.replaceChildren();
  const routines = (await getAllRecords("routines"))
    .filter(item => !item.deleted)
    .sort((a,b) => String(a.createdAt || "").localeCompare(String(b.createdAt || "")));
  empty.hidden = routines.length > 0;
  routines.forEach(routine => {
    const card = document.createElement("article");
    card.className = "routine-saved-card";
    const title = document.createElement("h3");
    title.textContent = routine.name;
    const meta = document.createElement("p");
    const subjects = (routine.subjects || []).map(item => item.name).filter(Boolean);
    const schedule = routine.schedule?.enabled
      ? "・" + formatRoutineWeekdays(routine.schedule.weekdays || []) + " " + routine.schedule.time
      : "・曜日指定なし";
    const questionTotal = (routine.subjects || []).reduce((sum, subject) =>
      sum + (subject.countMode === "total-random"
        ? Math.max(1, Number(subject.totalCount) || 20)
        : (subject.units || []).filter(unit => unit.enabled !== false)
          .reduce((unitSum, unit) => unitSum + Math.max(1, Number(unit.questionCount) || 10), 0)), 0);
    meta.textContent = (subjects.join("・") || "科目未設定") + "・" + questionTotal + "問" + schedule;
    const actions = document.createElement("div");
    actions.className = "routine-saved-actions";
    const start = document.createElement("button");
    start.type = "button";
    start.className = "primary-button";
    start.textContent = "開始画面を開く";
    start.addEventListener("click", async () => {
      const date = getLocalDateKey();
      const id = date + ":routine:" + routine.id;
      let task = await getRecord("todoDaily", id);
      if (!task) {
        task = {
          id, date, templateId: routine.id, type: "routine",
          title: routine.name, subject: subjects.join("・"),
          estimateMinutes: 20, status: "pending", createdAt: new Date().toISOString()
        };
        await saveRecord("todoDaily", task);
      }
      const params = new URLSearchParams({
        view: "routine-start-view",
        todoTask: id,
        routineId: routine.id
      });
      location.href = "./problem.html?" + params.toString();
    });
    const edit = document.createElement("button");
    edit.type = "button";
    edit.className = "secondary-button";
    edit.textContent = "編集";
    edit.addEventListener("click", () => loadRoutineForEdit(routine));
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "routine-delete-button";
    remove.textContent = "削除";
    remove.addEventListener("click", async () => {
      if (!confirm("このルーティンを削除しますか？未完了のToDo項目と今後の通知も削除されます。完了済みの過去記録は残ります。")) return;
      await deleteRecord("routines", routine.id);
      const linkedTasks = await getAllRecords("todoDaily");
      for (const task of linkedTasks) {
        if (task.type === "routine" && task.templateId === routine.id &&
            !["done", "mini"].includes(task.status)) {
          await deleteRecord("todoDaily", task.id);
        }
      }
      try { await syncRoutineSchedules(); } catch (notificationError) {
        console.warn("ルーティン通知の削除同期に失敗しました。", notificationError);
      }
      await renderRoutineList();
    });
    actions.append(start, edit, remove);
    card.append(title, meta, actions);
    root.appendChild(card);
  });
}

function formatRoutineWeekdays(weekdays = []) {
  const days = [...new Set(weekdays.map(Number))].sort((a, b) => a - b);
  if (days.length === 7) return "毎日";
  const labels = [];
  const weekdaysSet = [1, 2, 3, 4, 5];
  const weekendSet = [0, 6];
  if (weekdaysSet.every(day => days.includes(day))) labels.push("平日");
  if (weekendSet.every(day => days.includes(day))) labels.push("週末");
  days.filter(day => !(weekdaysSet.includes(day) && labels.includes("平日")) &&
    !(weekendSet.includes(day) && labels.includes("週末")))
    .forEach(day => labels.push(["日","月","火","水","木","金","土"][day]));
  return labels.join("・") || "曜日未設定";
}

function getLocalDateKey(date = new Date()) {
  return [date.getFullYear(), String(date.getMonth()+1).padStart(2,"0"), String(date.getDate()).padStart(2,"0")].join("-");
}

async function loadRoutineForEdit(routine) {
  editingRoutineId = routine.id;
  document.getElementById("routine-name").value = routine.name || "";
  subjectList.replaceChildren();
  (routine.subjects || []).forEach(subject => subjectList.appendChild(createSubjectCard(subject)));
  document.querySelector('input[name="order-mode"][value="' + (routine.orderMode || "fixed") + '"]').checked = true;
  document.querySelector('input[name="random-mode"][value="' + (routine.randomMode || "equal") + '"]').checked = true;
  document.querySelector('input[name="exercise-mode"][value="' + (routine.exerciseMode || "practice") + '"]').checked = true;
  scheduleEnabled.checked = Boolean(routine.schedule?.enabled);
  document.getElementById("schedule-time").value = routine.schedule?.time || "06:30";
  document.querySelectorAll(".weekday-list input").forEach(input => {
    input.checked = (routine.schedule?.weekdays || []).includes(Number(input.value));
  });
  syncWeekdayPresetChecks();
  updateRandomSettings();
  updateScheduleSettings();
  document.getElementById("save-routine-button").textContent = "変更を保存";
  showView("routine-create-view");
}

// ===================================
// ② ルーティン設定：教科・教材・単元を選択
// ===================================

let studyMaterials = [];
const subjectList = document.getElementById("subject-list");
const addSubjectButton = document.getElementById("add-subject-button");

function getRoutineMaterialOptions() {
  return [
    { id: "builtin-math", title: "数学", subject: "数学", type: "math" },
    ...studyMaterials.map(material => ({
      id: material.id, title: material.title, subject: material.subject || "その他", type: "material"
    }))
  ];
}

function getRoutineUnits(materialId) {
  if (materialId === "builtin-math") {
    return [...document.querySelectorAll("input[name='math-unit']")].map(input => ({
      value: input.value,
      name: input.parentElement.querySelector("span")?.textContent.trim() || input.value
    }));
  }
  return [...new Set(studyDatabase.filter(item => item.materialId === materialId && item.unit !== undefined && item.unit !== null && String(item.unit).trim() !== "").map(item => String(item.unit).trim()))]
    .sort((a, b) => Number(a) - Number(b))
    .map(unit => ({ value: unit, name: /^\d+$/.test(unit) ? "UNIT " + unit : unit }));
}


function renderRoutineExerciseSettings(card, materialId, saved = null) {
  card.querySelector(".routine-exercise-settings")?.remove();
  if (!materialId || materialId.startsWith("legacy:")) return;
  const settings = saved || {}, isMath = materialId === "builtin-math";
  const panel = document.createElement("div"); panel.className = "routine-exercise-settings setting-card";
  const heading = document.createElement("h3"); heading.textContent = "この教材の演習条件"; panel.appendChild(heading);
  const addSelect = (title, cls, options, value) => {
    const label = document.createElement("label"); label.className = "routine-setting-field"; label.append(document.createTextNode(title));
    const select = document.createElement("select"); select.className = cls;
    options.forEach(([v,t]) => { const o=document.createElement("option"); o.value=v; o.textContent=t; select.appendChild(o); });
    select.value=value; label.appendChild(select); panel.appendChild(label);
  };
  if (isMath) {
    addSelect("演習形式","routine-math-mode",[["mixed","小問集合"],["unit","単元別問題演習"]],settings.mathMode||"mixed");
    const wrap=document.createElement("div"); wrap.className="routine-math-difficulties"; wrap.appendChild(document.createTextNode("難易度"));
    [["basic","基礎"],["standard","標準"],["advanced","発展"]].forEach(([v,t])=>{const l=document.createElement("label"),i=document.createElement("input");i.type="checkbox";i.value=v;i.className="routine-math-difficulty";i.checked=(settings.difficulties||["basic","standard"]).includes(v);l.append(i,document.createTextNode(t));wrap.appendChild(l);});
    panel.appendChild(wrap);
    const note=document.createElement("p");note.className="setting-description";note.textContent="数学は通常演習と同じ記述式・採点処理を使用します。";panel.appendChild(note);
  } else {
    addSelect("出題方向","routine-direction",[["en-ja","英語 → 日本語"],["ja-en","日本語 → 英語"],["both","両方向（英日→日英）"]],settings.direction||"en-ja");
    addSelect("解答形式","routine-answer-mode",[["choice","4択形式"],["written","記述形式"]],settings.answerMode||"choice");
    addSelect("制限時間","routine-time-limit",[["none","制限時間なし"],["3","3秒"],["5","5秒"],["10","10秒"],["15","15秒"],["30","30秒"],["custom","自分で設定"]],settings.timeLimit||"none");
    const custom=document.createElement("input");custom.type="number";custom.min="1";custom.max="300";custom.className="routine-custom-seconds";custom.value=String(settings.customSeconds||8);custom.hidden=(settings.timeLimit||"none")!=="custom";panel.appendChild(custom);
    panel.querySelector(".routine-time-limit").addEventListener("change",e=>custom.hidden=e.target.value!=="custom");
    addSelect("品詞","routine-part-of-speech",[["all","すべて"],["名詞","名詞"],["動詞","動詞"],["形容詞","形容詞"]],settings.partOfSpeech||"all");
    addSelect("出題傾向","routine-priority",[["unanswered","未出題・正解数の少ない問題を優先"],["random","ランダムに出題"]],settings.priority||"unanswered");
  }
  const note=document.createElement("p");note.className="setting-description";note.textContent="設定はこのルーティン専用に保存され、通常の問題演習設定には影響しません。";panel.appendChild(note);
  card.querySelector(".unit-list").appendChild(panel);
}
function readRoutineExerciseSettings(card) {
  const panel=card.querySelector(".routine-exercise-settings"); if(!panel)return {};
  if(panel.querySelector(".routine-math-mode")) return {mathMode:panel.querySelector(".routine-math-mode").value,difficulties:[...panel.querySelectorAll(".routine-math-difficulty:checked")].map(x=>x.value)};
  return {direction:panel.querySelector(".routine-direction")?.value||"en-ja",answerMode:panel.querySelector(".routine-answer-mode")?.value||"choice",timeLimit:panel.querySelector(".routine-time-limit")?.value||"none",customSeconds:Math.max(1,Math.min(300,Number(panel.querySelector(".routine-custom-seconds")?.value)||8)),partOfSpeech:panel.querySelector(".routine-part-of-speech")?.value||"all",priority:panel.querySelector(".routine-priority")?.value||"unanswered"};
}

function createRoutineUnitOption(unit, selected = true, questionCount = 10) {
  const row = document.createElement("div");
  row.className = "routine-unit-row";
  const label = document.createElement("label");
  label.className = "routine-unit-option";
  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.className = "unit-checkbox";
  checkbox.value = unit.value;
  checkbox.checked = selected;
  const text = document.createElement("span");
  text.textContent = unit.name;
  label.append(checkbox, text);
  const countLabel = document.createElement("label");
  countLabel.className = "routine-unit-count-label";
  countLabel.textContent = "問題数";
  const count = document.createElement("input");
  count.type = "number";
  count.className = "routine-unit-count";
  count.min = "1";
  count.max = "100";
  count.step = "1";
  count.value = String(Math.max(1, Math.min(100, Number(questionCount) || 10)));
  count.setAttribute("aria-label", unit.name + "の問題数");
  count.disabled = !selected;
  checkbox.addEventListener("change", () => { count.disabled = !checkbox.checked || checkbox.closest(".routine-subject-card")?.dataset.countMode === "total-random"; });
  countLabel.appendChild(count);
  row.append(label, countLabel);
  return row;
}

function renderRoutineUnits(card, selectedUnits = null) {
  const unitList = card.querySelector(".unit-list");
  const materialId = card.querySelector(".routine-material-select").value;
  unitList.replaceChildren();
  if (!materialId) {
    const hint = document.createElement("p");
    hint.className = "setting-description";
    hint.textContent = "教科・教材を選択すると単元が表示されます。";
    unitList.appendChild(hint);
    return;
  }
  const units = getRoutineUnits(materialId);
  if (!units.length) {
    const hint = document.createElement("p");
    hint.className = "setting-description";
    hint.textContent = "この教科・教材には選択できる単元がありません。";
    unitList.appendChild(hint);
    return;
  }
  const modePanel = document.createElement("div");
  modePanel.className = "routine-count-mode";
  const savedMode = card.dataset.countMode || "per-unit";
  const perUnitLabel = document.createElement("label");
  const perUnitRadio = document.createElement("input");
  perUnitRadio.type = "radio";
  perUnitRadio.name = "routine-count-mode-" + (card.dataset.cardId || (card.dataset.cardId = crypto.randomUUID?.() || String(Date.now())));
  perUnitRadio.value = "per-unit";
  perUnitRadio.checked = savedMode === "per-unit";
  perUnitLabel.append(perUnitRadio, document.createTextNode("単元別に問題数を指定"));
  const totalLabel = document.createElement("label");
  const totalRadio = document.createElement("input");
  totalRadio.type = "radio";
  totalRadio.name = perUnitRadio.name;
  totalRadio.value = "total-random";
  totalRadio.checked = savedMode === "total-random";
  totalLabel.append(totalRadio, document.createTextNode("全体からランダムに出題"));
  const totalCountWrap = document.createElement("label");
  totalCountWrap.className = "routine-total-count-wrap";
  totalCountWrap.append(document.createTextNode("全体の問題数"));
  const totalCount = document.createElement("input");
  totalCount.type = "number";
  totalCount.className = "routine-total-count";
  totalCount.min = "1";
  totalCount.max = "100";
  totalCount.step = "1";
  totalCount.value = String(card.dataset.totalCount || "20");
  totalCountWrap.append(totalCount);
  modePanel.append(perUnitLabel, totalLabel, totalCountWrap);
  const updateCountMode = () => {
    card.dataset.countMode = totalRadio.checked ? "total-random" : "per-unit";
    totalCountWrap.hidden = !totalRadio.checked;
    unitList.querySelectorAll(".routine-unit-count").forEach(input => {
      input.disabled = totalRadio.checked || !input.closest(".routine-unit-row")?.querySelector(".unit-checkbox")?.checked;
    });
  };
  perUnitRadio.addEventListener("change", updateCountMode);
  totalRadio.addEventListener("change", updateCountMode);
  unitList.appendChild(modePanel);
  updateCountMode();

  const actions = document.createElement("div");
  actions.className = "routine-unit-actions";
  const selectAll = document.createElement("button");
  selectAll.type = "button";
  selectAll.textContent = "すべて選択";
  selectAll.addEventListener("click", () => unitList.querySelectorAll(".unit-checkbox").forEach(input => { input.checked = true; const count = input.closest(".routine-unit-row")?.querySelector(".routine-unit-count"); if (count) count.disabled = unitList.closest(".routine-subject-card")?.dataset.countMode === "total-random"; }));
  const clearAll = document.createElement("button");
  clearAll.type = "button";
  clearAll.textContent = "すべて解除";
  clearAll.addEventListener("click", () => unitList.querySelectorAll(".unit-checkbox").forEach(input => { input.checked = false; const count = input.closest(".routine-unit-row")?.querySelector(".routine-unit-count"); if (count) count.disabled = true; }));
  actions.append(selectAll, clearAll);
  unitList.appendChild(actions);
  units.forEach(unit => {
    const previous = selectedUnits?.find(item => String(item.value ?? item.name) === String(unit.value) || String(item.name) === unit.name);
    unitList.appendChild(createRoutineUnitOption(unit, previous ? previous.enabled !== false : true, previous?.questionCount ?? 10));
  });
  renderRoutineExerciseSettings(card, materialId, card._savedExerciseSettings || null);
  card._savedExerciseSettings = null;
}

function createSubjectCard(subjectData = null) {
  const card = document.createElement("div");
  card.className = "subject-card routine-subject-card";
  card.dataset.cardId = crypto.randomUUID?.() || String(Date.now() + Math.random());
  card.dataset.countMode = subjectData?.countMode || "per-unit";
  card.dataset.totalCount = String(subjectData?.totalCount || 20);
  card._savedExerciseSettings = subjectData?.exerciseSettings || null;
  const header = document.createElement("div");
  header.className = "subject-header";
  const subjectSelect = document.createElement("select");
  subjectSelect.className = "routine-material-select";
  subjectSelect.setAttribute("aria-label", "教科・教材");
  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = "教科・教材を選択";
  subjectSelect.appendChild(placeholder);
  getRoutineMaterialOptions().forEach(material => {
    const option = document.createElement("option");
    option.value = material.id;
    option.textContent = material.type === "math" ? material.title : material.subject + "｜" + material.title;
    subjectSelect.appendChild(option);
  });
  const removeButton = document.createElement("button");
  removeButton.type = "button";
  removeButton.textContent = "削除";
  removeButton.className = "remove-subject-button";
  removeButton.addEventListener("click", () => card.remove());
  header.append(subjectSelect, removeButton);
  const unitList = document.createElement("div");
  unitList.className = "unit-list routine-unit-list";
  card.append(header, unitList);
  subjectSelect.addEventListener("change", () => {
    const duplicate = [...subjectList.querySelectorAll(".routine-material-select")]
      .some(select => select !== subjectSelect && select.value && select.value === subjectSelect.value);
    if (duplicate) {
      alert("同じ教科・教材は重複して登録できません。");
      subjectSelect.value = "";
    }
    renderRoutineUnits(card);
  });
  if (subjectData) {
    const options = getRoutineMaterialOptions();
    const matching = options.find(item => item.id === subjectData.materialId) || options.find(item => item.title === subjectData.name);
    if (matching) {
      subjectSelect.value = matching.id;
      renderRoutineUnits(card, subjectData.units || []);
    } else if (subjectData.name) {
      const legacy = document.createElement("option");
      legacy.value = "legacy:" + subjectData.name;
      legacy.textContent = subjectData.name + "（旧設定）";
      subjectSelect.appendChild(legacy);
      subjectSelect.value = legacy.value;
      (subjectData.units || []).forEach(unit => unitList.appendChild(createRoutineUnitOption({ value: unit.value ?? unit.name, name: unit.name }, unit.enabled !== false)));
    }
  } else {
    renderRoutineUnits(card);
  }
  return card;
}

addSubjectButton.addEventListener("click", () => subjectList.appendChild(createSubjectCard()));
subjectList.appendChild(createSubjectCard());


// ===================================
// ③ 出題方法の設定
// ===================================

const randomSettings = document.getElementById("random-settings");

function updateRandomSettings() {
  const selectedMode = document.querySelector(
    'input[name="order-mode"]:checked'
  );

  randomSettings.hidden =
    !selectedMode || selectedMode.value !== "unit-random";
}

document.querySelectorAll('input[name="order-mode"]').forEach(input => {
  input.addEventListener("change", updateRandomSettings);
});

updateRandomSettings();


// ===================================
// ④ スケジュール設定
// ===================================

const scheduleEnabled = document.getElementById("schedule-enabled");
const scheduleSettings = document.getElementById("schedule-settings");

const WEEKDAY_PRESETS = {
  everyday: [0, 1, 2, 3, 4, 5, 6],
  weekdays: [1, 2, 3, 4, 5],
  weekend: [0, 6]
};

function getSelectedWeekdays() {
  return [...document.querySelectorAll(".weekday-list input:checked")].map(input => Number(input.value));
}

function syncWeekdayPresetChecks() {
  const selected = new Set(getSelectedWeekdays());
  document.querySelectorAll("[data-weekday-preset]").forEach(input => {
    const days = WEEKDAY_PRESETS[input.dataset.weekdayPreset] || [];
    input.checked = days.length > 0 && days.every(day => selected.has(day));
  });
}

document.querySelectorAll("[data-weekday-preset]").forEach(preset => {
  preset.addEventListener("change", () => {
    const days = WEEKDAY_PRESETS[preset.dataset.weekdayPreset] || [];
    const selected = new Set(getSelectedWeekdays());
    days.forEach(day => {
      if (preset.checked) selected.add(day);
      else selected.delete(day);
    });
    document.querySelectorAll(".weekday-list input").forEach(input => {
      input.checked = selected.has(Number(input.value));
    });
    syncWeekdayPresetChecks();
  });
});

document.querySelectorAll(".weekday-list input").forEach(input => {
  input.addEventListener("change", syncWeekdayPresetChecks);
});

syncWeekdayPresetChecks();

function updateScheduleSettings() {
  scheduleSettings.hidden = !scheduleEnabled.checked;
}

scheduleEnabled.addEventListener("change", updateScheduleSettings);

updateScheduleSettings();

const ROUTINE_NOTIFICATION_API = "https://my-study-notifications.yosito-omuraisu.workers.dev";

function decodeRoutineVapidKey(value) {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - value.length % 4) % 4);
  const raw = atob(padded);
  return Uint8Array.from(raw, character => character.charCodeAt(0));
}

function getRoutinePushCredentials() {
  let deviceId = localStorage.getItem("myStudyPushDeviceId");
  let deviceToken = localStorage.getItem("myStudyPushDeviceToken");
  if (!deviceId) {
    deviceId = crypto.randomUUID();
    localStorage.setItem("myStudyPushDeviceId", deviceId);
  }
  if (!deviceToken) {
    deviceToken = Array.from(crypto.getRandomValues(new Uint8Array(32)), byte =>
      byte.toString(16).padStart(2, "0")
    ).join("");
    localStorage.setItem("myStudyPushDeviceToken", deviceToken);
  }
  return { deviceId, deviceToken };
}

async function syncRoutineSchedules() {
  const routines = await getAllRecords("routines");
  const scheduled = routines.filter(item => !item.deleted && item.schedule?.enabled).map(item => ({
    id: item.id,
    name: item.name,
    enabled: true,
    weekdays: item.schedule.weekdays || [],
    time: item.schedule.time || "06:30",
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Tokyo"
  }));

  if (!("Notification" in window) || !("serviceWorker" in navigator) || !("PushManager" in window)) {
    if (scheduled.length) throw new Error("この端末・ブラウザはルーティン通知に対応していません。");
    return;
  }
  if (!scheduled.length) {
    const credentials = getRoutinePushCredentials();
    await fetch(ROUTINE_NOTIFICATION_API + "/routines", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...credentials, routines: [] })
    }).catch(() => {});
    return;
  }

  if (!window.isSecureContext) throw new Error("通知にはHTTPS接続が必要です。");
  const permission = await Notification.requestPermission();
  if (permission !== "granted") throw new Error("通知が許可されていません。端末の通知設定を確認してください。");

  const registration = await navigator.serviceWorker.ready;
  let subscription = await registration.pushManager.getSubscription();
  if (!subscription) {
    const keyResponse = await fetch(ROUTINE_NOTIFICATION_API + "/vapid-public-key");
    if (!keyResponse.ok) throw new Error("通知サーバーの公開鍵を取得できませんでした。");
    const keyData = await keyResponse.json();
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: decodeRoutineVapidKey(keyData.publicKey)
    });
  }

  const credentials = getRoutinePushCredentials();
  let reviewSettings = { enabled: false, time: "19:00" };
  try {
    const savedReviewSettings = JSON.parse(
      localStorage.getItem("myStudyReviewNotificationSettings") || "{}"
    );
    reviewSettings = {
      enabled: Boolean(savedReviewSettings.enabled),
      time: /^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(savedReviewSettings.time || "")
        ? savedReviewSettings.time
        : "19:00"
    };
  } catch (_) {
    // 壊れた設定値は安全な既定値に戻す。
  }
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Tokyo";
  const subscribeResponse = await fetch(ROUTINE_NOTIFICATION_API + "/subscribe", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...credentials, subscription: subscription.toJSON(),
      notificationTime: reviewSettings.time, timezone,
      reviewNotificationsEnabled: reviewSettings.enabled
    })
  });
  if (!subscribeResponse.ok) throw new Error("通知端末の登録に失敗しました。");

  const response = await fetch(ROUTINE_NOTIFICATION_API + "/routines", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...credentials, routines: scheduled })
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || "ルーティン通知の登録に失敗しました。");
}

// ===================================
// ⑤ ルーティン・即興演習の開始設定
// ===================================

document.getElementById("save-routine-button").addEventListener("click", async () => {
  const name = document.getElementById("routine-name").value.trim();
  if (!name) {
    alert("ルーティン名を入力してください。");
    document.getElementById("routine-name").focus();
    return;
  }
  const subjects = [...subjectList.querySelectorAll(".subject-card")].map(card => {
    const select = card.querySelector(".routine-material-select");
    const materialId = select.value;
    const material = getRoutineMaterialOptions().find(item => item.id === materialId);
    const legacy = materialId.startsWith("legacy:");
    return {
      name: legacy ? materialId.slice(7) : (material?.title || ""),
      subject: material?.subject || "",
      materialId: legacy ? "" : materialId,
      countMode: card.dataset.countMode || "per-unit",
      totalCount: Number(card.querySelector(".routine-total-count")?.value || card.dataset.totalCount || 20),
      exerciseSettings: readRoutineExerciseSettings(card),
      units: [...card.querySelectorAll(".unit-checkbox")].map(input => ({
        name: input.parentElement.querySelector("span")?.textContent.trim() || input.value,
        value: input.value,
        enabled: input.checked,
        questionCount: Number(input.closest(".routine-unit-row")?.querySelector(".routine-unit-count")?.value || 10)
      }))
    };
  }).filter(subject => subject.name);
  if (!subjects.length || subjects.some(subject =>
    !subject.materialId || !subject.units.some(unit => unit.enabled)
  )) {
    alert("教科・教材を選択し、各項目で単元を1つ以上選択してください。");
    return;
  }
  if (subjects.some(subject => subject.countMode === "total-random"
    ? (!Number.isInteger(subject.totalCount) || subject.totalCount < 1 || subject.totalCount > 100)
    : subject.units.some(unit => unit.enabled && (!Number.isInteger(unit.questionCount) || unit.questionCount < 1 || unit.questionCount > 100))
  )) {
    alert("問題数は1〜100問の範囲で設定してください。");
    return;
  }
  if (subjects.some(subject => subject.exerciseSettings?.difficulties && subject.exerciseSettings.difficulties.length === 0)) { alert("数学の難易度を1つ以上選択してください。"); return; }
  if (subjects.some(subject => subject.materialId === "builtin-math" && subject.exerciseSettings?.mathMode === "unit" && subject.units.filter(unit => unit.enabled).length !== 1)) { alert("数学の単元別問題演習では、単元を1つだけ選択してください。"); return; }
  if (subjects.some(subject => subject.countMode !== "total-random" &&
    subject.units.filter(unit => unit.enabled).reduce((sum, unit) => sum + unit.questionCount, 0) > 100
  )) {
    alert("単元別指定モードでは、1つの教科・教材の合計は100問以内にしてください。");
    return;
  }
  const orderMode = document.querySelector('input[name="order-mode"]:checked')?.value || "fixed";
  const weekdays = [...document.querySelectorAll(".weekday-list input:checked")].map(input => Number(input.value));
  if (scheduleEnabled.checked && weekdays.length === 0) {
    alert("スケジュールを設定する場合は曜日を1つ以上選択してください。");
    return;
  }
  const existing = editingRoutineId ? await getRecord("routines", editingRoutineId) : null;
  const record = {
    ...(existing || {}),
    id: editingRoutineId || "routine-" + (crypto.randomUUID?.() || Date.now().toString(36)),
    name, subjects, orderMode,
    randomMode: document.querySelector('input[name="random-mode"]:checked')?.value || "equal",
    exerciseMode: document.querySelector('input[name="exercise-mode"]:checked')?.value || "practice",
    schedule: {
      enabled: scheduleEnabled.checked,
      weekdays: scheduleEnabled.checked ? weekdays : [],
      time: document.getElementById("schedule-time").value || "06:30"
    },
    createdAt: existing?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  const button = document.getElementById("save-routine-button");
  button.disabled = true;
  try {
    await saveRecord("routines", record);
    if (record.schedule.enabled) {
      try {
        await syncRoutineSchedules();
      } catch (notificationError) {
        console.warn("ルーティン通知を登録できませんでした。", notificationError);
        alert("ルーティンは保存しましたが、通知設定は完了していません。通知権限と通信状態を確認してください。");
      }
    } else {
      try { await syncRoutineSchedules(); } catch (notificationError) {
        console.warn("ルーティン通知の更新に失敗しました。", notificationError);
      }
    }
    await renderRoutineList();
    resetRoutineForm();
    showView("routine-view");
  } catch (error) {
    console.error("ルーティンを保存できませんでした。", error);
    alert("保存に失敗しました。端末の保存領域を確認してください。");
  } finally {
    button.disabled = false;
  }
});

// ===================================
// ⑥ データベース・CSV読み込み
// ===================================

let studyDatabase = [];
let synonymCandidates = [];

// CSV解析
function parseCSV(text) {
  const rows = [];
  let row = [];
  let value = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const next = text[i + 1];

    if (char === '"') {
      if (inQuotes && next === '"') {
        value += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === "," && !inQuotes) {
      row.push(value.trim());
      value = "";
    } else if (
      (char === "\n" || char === "\r") &&
      !inQuotes
    ) {
      if (char === "\r" && next === "\n") i++;

      row.push(value.trim());

      if (row.some(cell => cell !== "")) {
        rows.push(row);
      }

      row = [];
      value = "";
    } else {
      value += char;
    }
  }

  if (inQuotes) {
    throw new Error("CSVの引用符が閉じられていません。ファイルの形式を確認してください。");
  }

  row.push(value.trim());

  if (row.some(cell => cell !== "")) {
    rows.push(row);
  }

  return rows;
}

// 教材タイトルから安定した内部IDを生成
function createMaterialId(title) {
  let hash = 2166136261;
  for (const character of title) {
    hash ^= character.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return `material-${(hash >>> 0).toString(36)}`;
}



async function migrateMaterialMetadata(questions) {
  const [savedMaterials, sessions] = await Promise.all([
    getAllRecords("materials"),
    getAllRecords("sessions")
  ]);

  const materialsByTitle = new Map(
    savedMaterials.map(material => [material.title, material])
  );
  const sessionInfoByTitle = new Map();

  sessions.forEach(session => {
    if (!session.material || sessionInfoByTitle.has(session.material)) return;
    sessionInfoByTitle.set(session.material, {
      subject: session.subject || "その他",
      category: session.category || session.material
    });
  });

  for (const question of questions) {
    const title = question.material || "未分類";
    let material = materialsByTitle.get(title);

    if (!material) {
      const sessionInfo = sessionInfoByTitle.get(title);
      material = {
        id: createMaterialId(title),
        title,
        subject: sessionInfo?.subject || question.subject || "その他",
        category: sessionInfo?.category || title,
        classificationName: "UNIT"
      };
      await saveRecord("materials", material);
      materialsByTitle.set(title, material);
    }

    if (question.materialId !== material.id) {
      question.materialId = material.id;
      await saveRecord("questions", question);
    }
  }

  studyMaterials = [...materialsByTitle.values()].filter(material => !material.deleted);
}

// 旧historyを教材別のquestionProgressV2へ移行する。
// sourceIdが旧questions上で1教材にだけ存在する場合に限り移行し、
// 曖昧な履歴・対応問題のない履歴は旧historyに残す。
// 既存V2進捗は上書きせず、何度実行しても増殖しない。
async function migrateQuestionProgressV2(legacyQuestions) {
  await dbReady;

  const histories = await getAllRecords("history");
  const materialsBySourceId = new Map();

  for (const question of legacyQuestions || []) {
    const sourceId = String(question.sourceId || question.id || "");
    const materialId = question.materialId ? String(question.materialId) : "";
    if (!sourceId || !materialId) continue;

    if (!materialsBySourceId.has(sourceId)) {
      materialsBySourceId.set(sourceId, new Set());
    }
    materialsBySourceId.get(sourceId).add(materialId);
  }

  let migratedCount = 0;
  let ambiguousCount = 0;
  let unmatchedCount = 0;
  let existingCount = 0;

  for (const history of histories) {
    const sourceId = String(history.id || "");
    if (!sourceId) {
      unmatchedCount++;
      continue;
    }

    const materialIds = materialsBySourceId.get(sourceId);
    if (!materialIds || materialIds.size === 0) {
      unmatchedCount++;
      continue;
    }
    if (materialIds.size !== 1) {
      ambiguousCount++;
      continue;
    }

    const materialId = [...materialIds][0];
    const questionKey = createQuestionKey(materialId, sourceId);
    const existing = await getRecord("questionProgressV2", questionKey);
    if (existing) {
      existingCount++;
      continue;
    }

    await saveRecord("questionProgressV2", {
      id: questionKey,
      questionKey,
      materialId,
      sourceId,
      attempts: Number.isFinite(Number(history.attempts))
        ? Number(history.attempts)
        : 0,
      correct: Number.isFinite(Number(history.correct))
        ? Number(history.correct)
        : 0,
      lastAnsweredAt: history.lastAnsweredAt || null
    });
    migratedCount++;
  }

  const result = {
    migratedCount,
    ambiguousCount,
    unmatchedCount,
    existingCount,
    legacyHistoryCount: histories.length
  };
  console.info("questionProgressV2移行:", result);
  return result;
}

// 旧questionsを教材別のquestionBankV2へ移行する。
// 旧ストアは照合完了まで保持し、移行先に既存レコードがあれば上書きしない。
async function migrateQuestionBankV2(legacyQuestions) {
  await dbReady;
  let migratedCount = 0;
  let skippedCount = 0;

  for (const question of legacyQuestions || []) {
    const materialId = question.materialId;
    const sourceId = String(question.sourceId || question.id || "");

    if (!materialId || !sourceId) {
      skippedCount++;
      continue;
    }

    const questionKey = createQuestionKey(materialId, sourceId);
    const existing = await getRecord("questionBankV2", questionKey);
    if (existing) continue;

    await saveRecord("questionBankV2", {
      ...question,
      id: questionKey,
      questionKey,
      sourceId,
      materialId
    });
    migratedCount++;
  }

  const migratedRecords = await getAllRecords("questionBankV2");
  const normalizedRecords = migratedRecords.map(record => ({
    ...record,
    id: String(record.sourceId || ""),
    sourceId: String(record.sourceId || ""),
    questionKey: record.questionKey || record.id
  })).filter(record => record.id);

  // 移行できなかった旧レコードは旧形式のまま画面で利用できるように残す。
  const migratedKeys = new Set(migratedRecords.map(record => record.id));
  const remainingLegacy = (legacyQuestions || []).filter(question => {
    if (!question.materialId || !question.id) return true;
    return !migratedKeys.has(createQuestionKey(question.materialId, question.sourceId || question.id));
  });

  console.info("questionBankV2移行:", {
    migratedCount,
    skippedCount,
    totalV2: migratedRecords.length,
    remainingLegacy: remainingLegacy.length
  });

  return [...normalizedRecords, ...remainingLegacy];
}

async function loadCSVFile(file, materialInfo) {
  const fileName = file.name;

  // ファイルを読み込む
  let text = await file.text();

  // BOM除去
  text = text.replace(/^\uFEFF/, "");

  const rows = parseCSV(text);

  if (rows.length < 2) {
    throw new Error(`${fileName} にデータがありません。`);
  }

  const headers = rows[0];

  if (new Set(headers).size !== headers.length) {
    throw new Error(`${fileName} のヘッダーに重複があります。`);
  }

  const requiredHeaders = [
    "ID",
    "英単語",
    "日本語訳",
    "品詞",
    "UNIT"
  ];

  if (!requiredHeaders.every(header => headers.includes(header))) {
    throw new Error(`${fileName} のヘッダーが正しくありません。`);
  }

  const headerIndex = {};

  headers.forEach((header, index) => {
    headerIndex[header] = index;
  });

  const database = [];

  rows.slice(1).forEach((row, index) => {
    const lineNumber = index + 2;

    const id = row[headerIndex["ID"]] || "";
    const word = row[headerIndex["英単語"]] || "";
    const meaning = row[headerIndex["日本語訳"]] || "";
    const partOfSpeech = row[headerIndex["品詞"]] || "";
    const unit = row[headerIndex["UNIT"]] || "";

    if (!id || !word || !meaning || !unit) {
      throw new Error(
        `${fileName} ${lineNumber}行目：必要な項目が不足しています。`
      );
    }

    database.push({
      id,
      word,
      meaning,
      partOfSpeech,
      unit,
      material: materialInfo.title,
      materialId: materialInfo.id,
      subject: materialInfo.subject
    });
  });

  return database;
}

// 問題データ読み込み
async function loadStudyDatabase() {
  const status = document.getElementById("database-status");

  try {
    await dbReady;

    // 旧問題データを読み込み、教材情報を補完する。
    const legacyDatabase = await getAllRecords("questions");
    await migrateMaterialMetadata(legacyDatabase);

    // 教材別キーの新ストアへ移行し、新旧データを互換形式で読み込む。
    studyDatabase = await migrateQuestionBankV2(legacyDatabase);
    await migrateQuestionProgressV2(legacyDatabase);
    await migrateVocabularyReviewIds(studyDatabase);

    console.log("IndexedDBから問題データを読み込みました。");

    if (status) {
      status.textContent =
        `${studyDatabase.length}語の読み込みが完了しました。`;
    }

    console.log("データベース読み込み完了", studyDatabase);

    initializeInstantSettings();

    // 類義語候補を抽出
    synonymCandidates = generateSynonymCandidates();

    console.log(
      "類義語候補の件数:",
      synonymCandidates.length
    );

  } catch (error) {
    console.error(error);

    if (status) {
      status.textContent =
        "データベースの読み込みに失敗しました。";
    }
  }
}

// 類義語の判定結果管理

// 判定結果を読み込む
async function loadSynonymStatus() {
  try {
    const savedData = await getRecord("synonyms", "status");

    return savedData ? savedData.data : {};

  } catch (error) {
    console.error("類義語データの読み込みに失敗:", error);
    return {};
  }
}

// 判定結果を保存する
async function saveSynonymStatus() {
  try {
    await saveRecord("synonyms", {
      id: "status",
      data: synonymStatus
    });

  } catch (error) {
    console.error("類義語データの保存に失敗:", error);
  }
}

// 現在の判定結果
let synonymStatus = {};

function getSynonymCandidateStatus(candidate) {
  if (synonymStatus[candidate.id]) return synonymStatus[candidate.id];

  // 旧IDが複数の新候補に対応する場合、誤った教材へ判定を引き継がない。
  if (candidate.legacyId) {
    const legacyMatches = synonymCandidates.filter(
      item => item.legacyId === candidate.legacyId
    );
    if (legacyMatches.length === 1 && synonymStatus[candidate.legacyId]) {
      return synonymStatus[candidate.legacyId];
    }
  }
  return "pending";
}

// 類義語候補の抽出

function generateSynonymCandidates() {
  const candidates = new Map();

  const activeMaterialIds = new Set(
    studyMaterials.map(material => material.id)
  );

  for (const item of studyDatabase) {
    // 削除済み教材は新しい類義語候補に含めない
    if (item.materialId && !activeMaterialIds.has(item.materialId)) continue;

    const meaning = item.meaning?.trim();

    if (!meaning) continue;

    if (!candidates.has(meaning)) {
      candidates.set(meaning, []);
    }

    candidates.get(meaning).push(item);
  }

  const result = [];

  for (const [meaning, words] of candidates) {
    if (words.length < 2) continue;

    // 教材別の問題キーで候補を識別し、別教材の同一sourceId衝突を防ぐ。
    const wordKeys = words
      .map(item => item.questionKey ||
        (item.materialId ? createQuestionKey(item.materialId, item.sourceId || item.id) : String(item.id)))
      .sort();
    // 旧形式の判定状態を引き継ぐため、従来IDも併記する。
    const legacyWordIds = words.map(item => item.id).sort();

    result.push({
      id: `SYN2-${encodeURIComponent(JSON.stringify(wordKeys))}`,
      legacyId: `SYN-${legacyWordIds.join("-")}`,
      meaning,
      words: words.map(item => ({
        id: item.id,
        sourceId: item.sourceId || item.id,
        materialId: item.materialId || "",
        questionKey: item.questionKey || "",
        word: item.word
      }))
    });
  }

  return result;
}

// 現在のフィルター
let currentSynonymFilter = "all";

// 選択中の候補ID
let selectedSynonymIds = new Set();

// 類義語候補を表示
function displaySynonymCandidates() {
  const list = document.getElementById("synonym-candidate-list");
  const count = document.getElementById("synonym-candidate-count");
  const searchInput = document.getElementById("synonym-search-input");

  if (!list || !count) return;

  const keyword = searchInput
    ? searchInput.value.trim().toLowerCase()
    : "";

  // 検索と状態フィルター
  const filteredCandidates = synonymCandidates.filter(candidate => {
    const meaning = candidate.meaning.toLowerCase();

    const words = candidate.words
      .map(item => item.word.toLowerCase())
      .join(" ");

    const matchesSearch =
      meaning.includes(keyword) ||
      words.includes(keyword);

    const status = getSynonymCandidateStatus(candidate);

    const matchesFilter =
      currentSynonymFilter === "all" ||
      status === currentSynonymFilter;

    return matchesSearch && matchesFilter;
  });

  // 件数表示
  count.textContent =
    `${filteredCandidates.length}件 / 全${synonymCandidates.length}件`;

  list.innerHTML = "";

  if (filteredCandidates.length === 0) {
    const message = document.createElement("p");
    message.textContent = "該当する候補はありません。";
    list.appendChild(message);
  }

  filteredCandidates.forEach((candidate, index) => {
    const card = document.createElement("div");
    card.className = "synonym-item";
    card.dataset.candidateId = candidate.id;

    // チェックボックス
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = selectedSynonymIds.has(candidate.id);

    checkbox.addEventListener("change", () => {
      if (checkbox.checked) {
        selectedSynonymIds.add(candidate.id);
      } else {
        selectedSynonymIds.delete(candidate.id);
      }

      updateSynonymSelection();
    });

    // 日本語訳
    const title = document.createElement("h3");
    title.textContent = candidate.meaning;

    // 英単語
    const words = document.createElement("p");
    words.textContent = candidate.words
      .map(item => item.word)
      .join(" / ");

    // 現在の状態
    const status = document.createElement("span");
    const currentStatus = getSynonymCandidateStatus(candidate);

    status.className = `synonym-status ${currentStatus}`;

    const statusLabels = {
      accepted: "採用",
      rejected: "除外",
      pending: "未確認"
    };

    status.textContent = statusLabels[currentStatus];

    // 個別操作
    const actions = document.createElement("div");
    actions.className = "synonym-item-actions";

    const acceptButton = document.createElement("button");
    acceptButton.textContent = "採用";
    acceptButton.disabled = currentStatus === "accepted";

    acceptButton.addEventListener("click", () => {
      synonymStatus[candidate.id] = "accepted";
      saveSynonymStatus();
      displaySynonymCandidates();
      updateSynonymSelection();
    });

    const rejectButton = document.createElement("button");
    rejectButton.textContent = "除外";
    rejectButton.disabled = currentStatus === "rejected";

    rejectButton.addEventListener("click", () => {
      synonymStatus[candidate.id] = "rejected";
      saveSynonymStatus();
      displaySynonymCandidates();
      updateSynonymSelection();
    });

    actions.append(acceptButton, rejectButton);

    card.append(
      checkbox,
      title,
      words,
      status,
      actions
    );

    list.appendChild(card);
  });

  updateSynonymSelection();
}

// 選択状態を更新
function updateSynonymSelection() {
  const list = document.getElementById("synonym-candidate-list");
  const selectAll = document.getElementById("synonym-select-all");
  const selectedCount = document.getElementById("synonym-selected-count");
  const bulkAccept = document.getElementById("synonym-bulk-accept");
  const bulkReject = document.getElementById("synonym-bulk-reject");

  if (!list) return;

  const checkboxes = list.querySelectorAll(
    'input[type="checkbox"]'
  );

  const checkedCount = Array.from(checkboxes)
    .filter(checkbox => checkbox.checked).length;

  // 表示中の候補がすべて選択されているか
  if (selectAll) {
    selectAll.checked =
      checkboxes.length > 0 &&
      checkedCount === checkboxes.length;

    selectAll.indeterminate =
      checkedCount > 0 &&
      checkedCount < checkboxes.length;
  }

  // 選択件数
  if (selectedCount) {
    selectedCount.textContent =
      `${selectedSynonymIds.size}件選択中`;
  }

  // 一括操作ボタン
  if (bulkAccept) {
    bulkAccept.disabled = selectedSynonymIds.size === 0;
  }

  if (bulkReject) {
    bulkReject.disabled = selectedSynonymIds.size === 0;
  }
}

// フィルター切り替え
document.querySelectorAll(".synonym-filter").forEach(button => {
  button.addEventListener("click", () => {
    currentSynonymFilter = button.dataset.filter;

    // 選択を解除
    selectedSynonymIds.clear();

    // 選択中のフィルターを表示
    document.querySelectorAll(".synonym-filter").forEach(item => {
      item.classList.toggle("active", item === button);
    });

    displaySynonymCandidates();
  });
});

// 表示中の候補をすべて選択
const synonymSelectAll = document.getElementById(
  "synonym-select-all"
);

if (synonymSelectAll) {
  synonymSelectAll.addEventListener("change", () => {
    const checkboxes = document.querySelectorAll(
      "#synonym-candidate-list input[type='checkbox']"
    );

    checkboxes.forEach(checkbox => {
      const candidate = synonymCandidates.find(item =>
        item.id === checkbox.closest(".synonym-item")
          ?.dataset.candidateId
      );

      if (!candidate) return;

      if (synonymSelectAll.checked) {
        selectedSynonymIds.add(candidate.id);
      } else {
        selectedSynonymIds.delete(candidate.id);
      }
    });

    displaySynonymCandidates();
  });
}

// 一括採用
const synonymBulkAccept = document.getElementById(
  "synonym-bulk-accept"
);

if (synonymBulkAccept) {
  synonymBulkAccept.addEventListener("click", () => {
    selectedSynonymIds.forEach(id => {
      synonymStatus[id] = "accepted";
    });

    saveSynonymStatus();
    selectedSynonymIds.clear();
    displaySynonymCandidates();
  });
}

// 一括除外
const synonymBulkReject = document.getElementById(
  "synonym-bulk-reject"
);

if (synonymBulkReject) {
  synonymBulkReject.addEventListener("click", () => {
    selectedSynonymIds.forEach(id => {
      synonymStatus[id] = "rejected";
    });

    saveSynonymStatus();
    selectedSynonymIds.clear();
    displaySynonymCandidates();
  });
}

// 類義語候補の検索
const synonymSearchInput = document.getElementById(
  "synonym-search-input"
);

if (synonymSearchInput) {
  synonymSearchInput.addEventListener("input", () => {
  selectedSynonymIds.clear();
  displaySynonymCandidates();
});
}

// 採用済みの類義語データを取得
function getAcceptedSynonymData() {
  return synonymCandidates
    .filter(candidate => {
      return getSynonymCandidateStatus(candidate) === "accepted";
    })
    .map(candidate => ({
      id: candidate.id,
      meaning: candidate.meaning,
      words: candidate.words.map(item => ({
        id: item.id,
        sourceId: item.sourceId || item.id,
        materialId: item.materialId || "",
        questionKey: item.questionKey || "",
        word: item.word
      }))
    }));
}

// ===================================
// ⑦ 即興演習：教材・UNIT選択
// ===================================

const instantMaterial = document.getElementById("instant-material");
const instantUnitList = document.getElementById("instant-unit-list");

// 教材一覧を生成
function updateInstantMaterials() {
  if (!instantMaterial) return;

  instantMaterial.innerHTML =
    '<option value="">教材を選択</option>';

  const mathOption = document.createElement("option");
  mathOption.value = "builtin-math";
  mathOption.textContent = "数学";
  instantMaterial.appendChild(mathOption);

  studyMaterials.forEach(material => {
    const option = document.createElement("option");
    option.value = material.id;
    option.textContent = material.title;
    instantMaterial.appendChild(option);
  });
}

function updateInstantMaterialSettings() {
  const isMath = instantMaterial.value === "builtin-math";
  const mathSettings = document.getElementById("instant-math-settings");
  const vocabularySettings = document.getElementById("instant-vocabulary-settings");
  if (mathSettings) mathSettings.hidden = !isMath;
  if (vocabularySettings) vocabularySettings.hidden = isMath;
}

// UNIT一覧を生成
function updateInstantUnits() {
  if (!instantUnitList) return;

  const selectedMaterial = instantMaterial.value;

  instantUnitList.innerHTML = "";

  if (!selectedMaterial) {
    instantUnitList.innerHTML =
      "<p>教材を選択するとUNITが表示されます。</p>";
    return;
  }

  const units = [
    ...new Set(
      studyDatabase
        .filter(item => item.materialId === selectedMaterial)
        .map(item => Number(item.unit))
    )
  ].sort((a, b) => a - b);

  const actions = document.createElement("div");
  actions.className = "instant-unit-actions";

  const selectAll = document.createElement("button");
  selectAll.type = "button";
  selectAll.textContent = "すべて選択";
  selectAll.addEventListener("click", () => {
    instantUnitList.querySelectorAll('input[name="instant-unit"]').forEach(input => {
      input.checked = true;
    });
  });

  const clearAll = document.createElement("button");
  clearAll.type = "button";
  clearAll.textContent = "すべて解除";
  clearAll.addEventListener("click", () => {
    instantUnitList.querySelectorAll('input[name="instant-unit"]').forEach(input => {
      input.checked = false;
    });
  });

  actions.append(selectAll, clearAll);
  instantUnitList.appendChild(actions);

  units.forEach(unit => {
    const label = document.createElement("label");
    label.className = "instant-unit-option";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.value = unit;
    checkbox.name = "instant-unit";
    checkbox.checked = true;

    const text = document.createElement("span");
    text.textContent = `UNIT ${unit}`;

    label.append(checkbox, text);

    instantUnitList.appendChild(label);
  });
}

// 教材変更時
instantMaterial.addEventListener("change", () => {
  activeRoutineMaterialUnits = null;
  updateInstantUnits();
  updateInstantMaterialSettings();
});

// CSV読み込み完了後
function initializeInstantSettings() {
  updateInstantMaterials();
  updateInstantUnits();
  updateInstantMaterialSettings();

  // 解答形式による制限時間設定の表示切り替え
  const answerModeInputs = document.querySelectorAll(
    'input[name="instant-answer-mode"]'
  );

  const timeLimitGroup = document.getElementById(
    "instant-time-limit-group"
  );

  function updateTimeLimitVisibility() {
    const answerMode = document.querySelector(
      'input[name="instant-answer-mode"]:checked'
    )?.value;

    timeLimitGroup.hidden = answerMode === "written";
  }

  // 解答形式を変更したとき
  answerModeInputs.forEach(input => {
    input.addEventListener("change", updateTimeLimitVisibility);
  });

  // 初期表示
  updateTimeLimitVisibility();
}

console.log("類義語候補", generateSynonymCandidates());

// ===================================
// ⑧ 制限時間の設定
// ===================================

const instantTimeLimit = document.getElementById("instant-time-limit");
const instantCustomTime = document.getElementById("instant-custom-time");
const instantCustomSeconds = document.getElementById("instant-custom-seconds");

let questionTimerInterval = null;
let timerEndTime = 0;
let totalSeconds = 0;

// カスタム時間の入力欄
instantTimeLimit.addEventListener("change", () => {
  instantCustomTime.hidden =
    instantTimeLimit.value !== "custom";
});

// 制限時間を取得
function getInstantTimeLimit() {
  if (instantTimeLimit.value === "none") {
    return null;
  }

  if (instantTimeLimit.value === "custom") {
    const seconds = Number(instantCustomSeconds.value);

    if (!Number.isInteger(seconds) || seconds < 1 || seconds > 300) {
      alert("制限時間は1〜300秒で設定してください。");
      return false;
    }

    return seconds;
  }

  return Number(instantTimeLimit.value);
}

// タイマー停止
function stopQuestionTimer() {
  if (questionTimerInterval !== null) {
    clearInterval(questionTimerInterval);
    questionTimerInterval = null;
  }
}

// タイマーバー更新
function updateTimerBar() {
  const timerBar = document.getElementById("instant-timer-bar");

  const now = Date.now();
  const remaining = Math.max(0, timerEndTime - now);

  const percentage = totalSeconds > 0
    ? (remaining / (totalSeconds * 1000)) * 100
    : 0;

  timerBar.style.width = `${percentage}%`;

  if (percentage <= 25) {
    timerBar.style.background = "#df7777";
  } else {
    timerBar.style.background = "#65a9e8";
  }

  return remaining;
}

// タイマー開始
function startQuestionTimer(seconds, onTimeUp) {
  stopQuestionTimer();

  if (seconds === null) {
    document.getElementById("instant-timer-area").hidden = true;
    return;
  }

  totalSeconds = seconds;
  timerEndTime = Date.now() + seconds * 1000;

  document.getElementById("instant-timer-area").hidden = false;

  updateTimerBar();

  questionTimerInterval = setInterval(() => {
    const remaining = updateTimerBar();

    if (remaining <= 0) {
      stopQuestionTimer();
      onTimeUp();
    }
  }, 16);
}

// ===================================
// ⑨ 学習履歴・学習セッションの保存
// ===================================

// 保存キー
const STUDY_HISTORY_KEY = "myStudyHistory";
const STUDY_SESSIONS_KEY = "myStudySessions";

// 学習履歴を読み込む
function getStudyHistoryKey(question) {
  return question?.questionKey || question?.id || "";
}

// 学習履歴を読み込む。V2問題は教材別キーを優先し、旧問題は旧IDを使う。
async function loadStudyHistory() {
  try {
    const [legacyRecords, progressRecords] = await Promise.all([
      getAllRecords("history"),
      getAllRecords("questionProgressV2")
    ]);

    const history = {};

    legacyRecords.forEach(record => {
      history[record.id] = {
        attempts: Number(record.attempts) || 0,
        correct: Number(record.correct) || 0,
        lastAnsweredAt: record.lastAnsweredAt || null
      };
    });

    progressRecords.forEach(record => {
      const key = record.questionKey || record.id;
      if (!key) return;
      history[key] = {
        attempts: Number(record.attempts) || 0,
        correct: Number(record.correct) || 0,
        lastAnsweredAt: record.lastAnsweredAt || null
      };
    });

    return history;

  } catch (error) {
    console.error("学習履歴の読み込みに失敗しました。", error);
    return {};
  }
}

// 学習履歴を保存
async function saveStudyHistory(history) {
  try {
    for (const [id, record] of Object.entries(history)) {
      await saveRecord("history", {
        id,
        ...record
      });
    }

  } catch (error) {
    console.error("学習履歴の保存に失敗しました。", error);
  }
}

// 回答した問題の履歴を保存。V2問題はquestionProgressV2、旧形式はhistoryを使う。
async function saveQuestionProgress(question, record) {
  try {
    if (question?.questionKey && question?.materialId) {
      const questionKey = question.questionKey;
      await saveRecord("questionProgressV2", {
        id: questionKey,
        questionKey,
        materialId: String(question.materialId),
        sourceId: String(question.sourceId || question.id),
        attempts: Number(record.attempts) || 0,
        correct: Number(record.correct) || 0,
        lastAnsweredAt: record.lastAnsweredAt || null
      });
      return;
    }

    await saveRecord("history", {
      id: String(question?.id || ""),
      attempts: Number(record.attempts) || 0,
      correct: Number(record.correct) || 0,
      lastAnsweredAt: record.lastAnsweredAt || null
    });
  } catch (error) {
    console.error("学習履歴の保存に失敗しました。", error);
  }
}

// 学習セッションを読み込む
async function loadStudySessions() {
  try {
    return await getAllRecords("sessions");

  } catch (error) {
    console.error(
      "学習セッションの読み込みに失敗しました。",
      error
    );
    return [];
  }
}

// 学習セッションを保存
async function saveStudySessions(session) {
  try {
    await addSession(session);

  } catch (error) {
    console.error(
      "学習セッションの保存に失敗しました。",
      error
    );
  }
}

// 現在の学習データ
let studyHistory = {};
let studySessions = [];

// ===================================
// ⑩ Fisher-Yatesシャッフル
// ===================================

function shuffleArray(array) {
  const shuffled = [...array];

  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));

    [shuffled[i], shuffled[j]] =
      [shuffled[j], shuffled[i]];
  }

  return shuffled;
}

// ===================================
// ⑪ 即興演習：進行状態
// ===================================
let currentSubject = "";
let currentCategory = "";
// 実際に問題を解いている時間
let totalAnsweringSeconds = 0;
let currentQuestionStartedAt = null;

let currentQuestions = [];
let currentQuestionChoices = [];
let currentTimeLimit = null;

let currentQuestionIndex = 0;

let instantCorrectCount = 0;
let instantAnsweredCount = 0;
let instantUnansweredCount = 0;

let isAnswerLocked = false;

let feedbackTimeout = null;

// セッション記録用
let instantQuestionResults = [];
let instantSessionStartedAt = null;
let instantSessionSaved = false;
let instantAccuracyExcluded = false;
let instantSpacedReviewMode = false;

// To Doから開始した学習タスク。完了した演習セッションだけを完了扱いにする。
let activeTodoTaskId = null;

async function completeActiveTodoTask() {
  if (!activeTodoTaskId) return;
  try {
    const task = await getRecord("todoDaily", activeTodoTaskId);
    if (!task || ["done", "mini", "postponed"].includes(task.status)) return;
    task.status = "done";
    task.completedAt = new Date().toISOString();
    task.completionMode = "study-session";
    task.completedBySession = true;
    await saveRecord("todoDaily", task);
  } catch (error) {
    console.error("学習タスクの自動完了に失敗しました。", error);
  }
}

// 演習の開始元と現在の画面を記録し、終了後の戻り先を統一する。
let exerciseReturnView = "instant-settings-view";
let activeExerciseView = null;

function getExerciseReturnView() {
  // 復帰先は演習開始時に記録した画面を優先する。
  // 正誤記録後に復習モードの判定フラグが解除されても戻り先を変えない。
  return exerciseReturnView || "instant-settings-view";
}
let exerciseInterruptStartedAt = null;
let pausedInstantTimerMs = null;

// ===================================
// ⑫ 学習セッションの記録
// ===================================

async function saveInstantSession(status = "completed") {
  if (instantSessionSaved) return;

  if (instantQuestionResults.length === 0) return;

  const startedAt = instantSessionStartedAt;
  const endedAt = new Date().toISOString();

  const correctCount = instantQuestionResults.filter(
    item => item.result === "correct"
  ).length;

  const incorrectCount = instantQuestionResults.filter(
    item => item.result === "incorrect"
  ).length;

  const timeoutCount = instantQuestionResults.filter(
    item => item.result === "timeout"
  ).length;

  const session = {
    sessionSchemaVersion: 2,
    startedAt,
    endedAt,

    material: currentQuestions[0]?.material || "",
    materialId: currentQuestions[0]?.materialId || "",
    subject: currentSubject,
    category: currentCategory,

    units: [
      ...new Set(
        instantQuestionResults.map(item => item.unit)
      )
    ],

    answeringDurationSeconds: Math.floor(totalAnsweringSeconds),
    durationSeconds: Math.floor(totalAnsweringSeconds),

    status,
    sessionType: instantAccuracyExcluded ? "review" : "practice",
    excludeFromAccuracy: instantAccuracyExcluded,

    questionCount: instantQuestionResults.length,
    correctCount,
    incorrectCount,
    timeoutCount,

    questions: [...instantQuestionResults]
  };

  await saveStudySessions(session);

  instantSessionSaved = true;
}

// ===================================
// ⑬ 4択の選択肢を生成
// ===================================

function isQuestionJapaneseToEnglish(question) {
  return question?.isJapaneseToEnglish === true;
}

function generateChoices(question) {

  // 各問題に割り当てた出題方向を使う。
  const answerKey = isQuestionJapaneseToEnglish(question) ? "word" : "meaning";

  const wrongAnswers = studyDatabase.filter(item =>
    item.id !== question.id &&
    item.materialId === question.materialId &&
    item[answerKey] !== question[answerKey]
  );

  // 正解候補と同じ回答の重複を除去
  const uniqueWrongAnswers = [
    ...new Map(
      wrongAnswers.map(item => [item[answerKey], item])
    ).values()
  ];

  if (uniqueWrongAnswers.length < 3) {
    return null;
  }

  const selectedWrongAnswers = shuffleArray(
    uniqueWrongAnswers
  ).slice(0, 3);

  return shuffleArray([
    question,
    ...selectedWrongAnswers
  ]);
}

// ===================================
// ⑭ 即興演習：問題抽出
// ===================================

// 教材メタデータから教科・分類を取得
function getMaterialCategory(materialId) {
  const material = studyMaterials.find(item => item.id === materialId);
  return {
    subject: material?.subject || "その他",
    category: material?.category || material?.title || "未分類"
  };
}

function generateInstantQuestions() {
  if (activeRoutineRun && !routineSegmentStarting) {
    startRoutineSegment();
    return;
  }


  exerciseReturnView = activeRoutineRun ? "routine-start-view" : "instant-settings-view";
  instantSpacedReviewMode = false;

  if (instantMaterial.value === "builtin-math") {
    startMathExercise();
    return;
  }

  instantAccuracyExcluded = false;
  const materialId = instantMaterial.value;

  // 教材メタデータから教科・演習分野を取得
  const materialInfo = getMaterialCategory(materialId);

  if (activeRoutineMaterialUnits?.length) {
    const subjects = [...new Set(activeRoutineMaterialUnits.map(selection =>
      getMaterialCategory(selection.materialId).subject
    ))];
    currentSubject = subjects.length === 1 ? subjects[0] : "複数教科";
    currentCategory = activeRoutineMaterialUnits.length === 1
      ? materialInfo.category
      : "ルーティン演習";
  } else {
    currentSubject = materialInfo.subject;
    currentCategory = materialInfo.category;
  }

  const selectedUnits = [
    ...document.querySelectorAll(
      'input[name="instant-unit"]:checked'
    )
  ].map(input => input.value);

  let questionCount = Number(
    document.getElementById("instant-question-count").value
  );
  const routineSegment = activeRoutineRun?.segments?.[activeRoutineRun.index];
  if (routineSegment) questionCount = routineSegment.questionCount;

  const answerMode = document.querySelector(
    'input[name="instant-answer-mode"]:checked'
  )?.value;

  const direction = document.querySelector(
    'input[name="instant-direction"]:checked'
  )?.value;

  const partOfSpeech = document.getElementById(
    "instant-part-of-speech"
  ).value;

  const priority = document.querySelector(
    'input[name="instant-priority"]:checked'
  )?.value;

  // 入力確認
  if (!materialId) {
    alert("教材を選択してください。");
    return;
  }

  if (selectedUnits.length === 0) {
    alert("UNITを1つ以上選択してください。");
    return;
  }

  if (!direction) {
    alert("出題方向を選択してください。");
    return;
  }

  const timeLimit = getInstantTimeLimit();

  if (timeLimit === false) {
    return;
  }

  currentTimeLimit = timeLimit;

  // 条件に合う問題を抽出
  const candidates = activeRoutineMaterialUnits
    ? studyDatabase.filter(item => {
        const selection = activeRoutineMaterialUnits.find(entry => entry.materialId === item.materialId);
        return selection &&
          selection.units.includes(String(item.unit)) &&
          (partOfSpeech === "all" || item.partOfSpeech === partOfSpeech);
      })
    : studyDatabase.filter(item =>
        item.materialId === materialId &&
        selectedUnits.includes(String(item.unit)) &&
        (partOfSpeech === "all" || item.partOfSpeech === partOfSpeech)
      );

  if (candidates.length === 0) {
    alert("選択した条件に該当する問題がありません。");
    return;
  }

  let selectedQuestions;

  if (priority === "random") {

    selectedQuestions = shuffleArray(candidates);

  } else {

    // ルーティンの単元ランダムでは、単元の順序を保ちつつ各単元内で苦手問題を優先する。
    const routineUnitOrder = activeRoutineRun?.orderMode === "unit-random"
      ? new Map(activeRoutineMaterialUnits.flatMap(selection =>
          selection.units.map((unit, index) => [selection.materialId + "::" + unit, index])
        ))
      : null;

    // 未出題・正解数の少ない単語を優先
    selectedQuestions = [...candidates].sort((a, b) => {
      if (routineUnitOrder) {
        const rankA = routineUnitOrder.get(a.materialId + "::" + String(a.unit)) ?? Number.MAX_SAFE_INTEGER;
        const rankB = routineUnitOrder.get(b.materialId + "::" + String(b.unit)) ?? Number.MAX_SAFE_INTEGER;
        if (rankA !== rankB) return rankA - rankB;
      }

      const historyA = studyHistory[getStudyHistoryKey(a)] || {};
      const historyB = studyHistory[getStudyHistoryKey(b)] || {};

      const attemptsA = historyA.attempts || 0;
      const attemptsB = historyB.attempts || 0;

      const correctA = historyA.correct || 0;
      const correctB = historyB.correct || 0;

      if (attemptsA !== attemptsB) {
        return attemptsA - attemptsB;
      }

      if (correctA !== correctB) {
        return correctA - correctB;
      }

      return Math.random() - 0.5;
    });
  }

  // ルーティンでは単元ごとに指定された問題数を厳守して抽出する。
  if (routineSegment?.countMode === "per-unit" && routineSegment.unitQuestionCounts?.length) {
    const exactQuestions = [];
    for (const unitSetting of routineSegment.unitQuestionCounts) {
      const unitCandidates = selectedQuestions.filter(question =>
        String(question.unit) === unitSetting.unit
      );
      if (unitCandidates.length < unitSetting.questionCount) {
        alert(unitSetting.unit + "は" + unitSetting.questionCount + "問に設定されていますが、出題可能な問題は" + unitCandidates.length + "問です。ルーティンの問題数を減らしてください。");
        return;
      }
      exactQuestions.push(...unitCandidates.slice(0, unitSetting.questionCount));
    }
    currentQuestions = activeRoutineRun.randomQuestions || routineSegment.countMode === "total-random"
      ? shuffleArray(exactQuestions)
      : exactQuestions;
  } else {
    const randomPool = routineSegment?.countMode === "total-random" ? shuffleArray(selectedQuestions) : selectedQuestions;
    currentQuestions = randomPool.slice(0, questionCount);
  }

// 両方向は英語→日本語を先にまとめ、その後に日本語→英語をまとめて出題する。
  const englishToJapaneseCount = Math.ceil(currentQuestions.length / 2);
  currentQuestions = currentQuestions.map((question, index) => ({
    ...question,
    isJapaneseToEnglish: direction === "both"
      ? index >= englishToJapaneseCount
      : direction === "ja-en"
  }));

// 選択肢を生成（4択形式のみ）
if (answerMode === "choice") {

  currentQuestionChoices = currentQuestions.map(question =>
    generateChoices(question)
  );

} else {

  currentQuestionChoices = currentQuestions.map(() => []);

}

  if (currentQuestionChoices.some(choices => choices === null)) {
    alert(
      "4択を作成できない問題があります。\n" +
      "教材データを確認してください。"
    );
    return;
  }

  displayInstantQuestions();
}

// 演習開始ボタン
document
  .getElementById("start-instant-button")
  .addEventListener("click", generateInstantQuestions);

// ===================================
// ⑮ 即興演習：問題画面
// ===================================

function displayInstantQuestions() {

  activeExerciseView = "instant-exercise-view";

  // 状態を初期化
  currentQuestionIndex = 0;

  instantCorrectCount = 0;
  instantAnsweredCount = 0;
  instantUnansweredCount = 0;

  isAnswerLocked = false;

  instantQuestionResults = [];
  instantSessionStartedAt = new Date().toISOString();
  instantSessionSaved = false;

  totalAnsweringSeconds = 0;
  currentQuestionStartedAt = null;

  // 結果画面を隠す
  document.getElementById(
    "instant-exercise-result"
  ).hidden = true;

  // 復習ボタンを初期状態に戻す
  document.getElementById(
  "retry-incorrect-button"
  ).hidden = false;

  // 問題画面を表示
  document.querySelector(
    "#instant-exercise-view .exercise-header"
  ).hidden = false;

  document.querySelector(
    "#instant-exercise-view .exercise-progress"
  ).hidden = false;

  document.querySelector(
    "#instant-exercise-view .exercise-main"
  ).hidden = false;

  showInstantQuestion();

  showView("instant-exercise-view");
}

// ===================================
// 演習中断・再開・開始元への復帰
// ===================================

function openExerciseInterrupt() {
  stopVocabularySpeech();
  if (!activeExerciseView) return;

  exerciseInterruptStartedAt = Date.now();
  pausedInstantTimerMs = null;

  if (activeExerciseView === "math-exercise-view" &&
      typeof pauseMathQuestionTimer === "function") {
    pauseMathQuestionTimer();
  }

  if (activeExerciseView === "instant-exercise-view") {
    if (feedbackTimeout) {
      clearTimeout(feedbackTimeout);
      feedbackTimeout = null;
    }
    if (questionTimerInterval !== null) {
      pausedInstantTimerMs = Math.max(0, timerEndTime - Date.now());
      stopQuestionTimer();
    }
  }

  showView("exercise-interrupt-view");
}

function resumeExercise() {
  if (!activeExerciseView) return;

  const pausedDuration = exerciseInterruptStartedAt === null
    ? 0
    : Date.now() - exerciseInterruptStartedAt;
  exerciseInterruptStartedAt = null;

  if (activeExerciseView === "instant-exercise-view") {
    if (currentQuestionStartedAt !== null) currentQuestionStartedAt += pausedDuration;
    showView(activeExerciseView);

    if (isAnswerLocked) {
      feedbackTimeout = setTimeout(() => nextInstantQuestion(), 2000);
    } else if (pausedInstantTimerMs !== null && currentTimeLimit !== null) {
      if (pausedInstantTimerMs <= 0) {
        handleInstantAnswer(null, true);
      } else {
        startQuestionTimer(pausedInstantTimerMs / 1000, () => handleInstantAnswer(null, true));
      }
    }
  } else {
    showView(activeExerciseView);
    if (activeExerciseView === "math-exercise-view" &&
        typeof resumeMathQuestionTimer === "function") {
      resumeMathQuestionTimer();
    }
  }

  pausedInstantTimerMs = null;
}

function quitExercise() {
  stopQuestionTimer();
  if (feedbackTimeout) {
    clearTimeout(feedbackTimeout);
    feedbackTimeout = null;
  }
  exerciseInterruptStartedAt = null;
  pausedInstantTimerMs = null;
  currentQuestionStartedAt = null;
  activeExerciseView = null;
  showView(getExerciseReturnView());
}

function returnFromExerciseResult() {
  activeExerciseView = null;
  showView(getExerciseReturnView());
}

function returnToExerciseSettings() {
  stopQuestionTimer();
  if (feedbackTimeout) {
    clearTimeout(feedbackTimeout);
    feedbackTimeout = null;
  }
  if (typeof stopMathQuestionTimer === "function") {
    stopMathQuestionTimer();
  }
  exerciseInterruptStartedAt = null;
  pausedInstantTimerMs = null;
  currentQuestionStartedAt = null;
  activeExerciseView = null;
  showView(getExerciseReturnView());
}

document.getElementById("resume-exercise-button").addEventListener("click", resumeExercise);
document.getElementById("quit-exercise-button").addEventListener("click", quitExercise);
document.getElementById("instant-pause-button")
  .addEventListener("click", openExerciseInterrupt);
document.getElementById("instant-return-button")
  .addEventListener("click", returnToExerciseSettings);
document.getElementById("instant-result-back-button")
  .addEventListener("click", returnFromExerciseResult);

// ===================================
// ⑯ 即興演習：1問表示
// ===================================

function createVocabularyReviewItem(question, isJapaneseToEnglish = false) {
  return {
    id: createVocabularyReviewId(question.materialId, question.id),
    type: "vocabulary",
    questionId: question.id,
    sourceId: question.sourceId || question.id,
    questionKey: question.questionKey || createQuestionKey(question.materialId, question.sourceId || question.id),
    prompt: isJapaneseToEnglish ? question.meaning : question.word,
    answer: isJapaneseToEnglish ? question.word : question.meaning,
    explanation: `${question.word}：${question.meaning}`,
    word: question.word,
    meaning: question.meaning,
    subject: currentSubject || "英語",
    category: currentCategory || question.material || "単語",
    material: question.material || "",
    materialId: question.materialId || "",
    unit: question.unit || "",
    partOfSpeech: question.partOfSpeech || "",
    isJapaneseToEnglish,
    answerMode: document.querySelector(
      'input[name="instant-answer-mode"]:checked'
    )?.value || "choice"
  };
}

// 英単語の問題文だけを自動読み上げする。選択肢は対象外。
const VOCABULARY_AUDIO_SETTINGS_KEY = "myStudyVocabularyAudioEnabled";
let vocabularySpeechSequence = 0;
function isVocabularyAudioEnabled() {
  const saved = localStorage.getItem(VOCABULARY_AUDIO_SETTINGS_KEY);
  return saved === null ? true : saved === "true";
}
function updateVocabularyAudioToggle() {
  const button = document.getElementById("instant-audio-toggle");
  if (!button) return;
  const enabled = isVocabularyAudioEnabled();
  button.innerHTML = '<img src="./assets/icons/' + (enabled ? 'sound-on.png' : 'sound-off.png') + '" alt="" width="22" height="22">';
  button.setAttribute("aria-label", enabled ? "音声ON（タップでOFF）" : "音声OFF（タップでON）");
  button.setAttribute("aria-pressed", String(enabled));
}
function stopVocabularySpeech() {
  vocabularySpeechSequence++;
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
}
function speakVocabularyPrompt(text, language) {
  stopVocabularySpeech();
  if (!isVocabularyAudioEnabled() || !("speechSynthesis" in window) || !text) return;
  const sequence = vocabularySpeechSequence;
  const utterance = new SpeechSynthesisUtterance(String(text));
  utterance.lang = language;
  utterance.rate = 0.9;
  utterance.onstart = () => {
    if (sequence !== vocabularySpeechSequence) window.speechSynthesis.cancel();
  };
  try { window.speechSynthesis.speak(utterance); }
  catch (error) { console.warn("問題文の音声再生を開始できませんでした。", error); }
}
const instantAudioToggle = document.getElementById("instant-audio-toggle");
if (instantAudioToggle) {
  instantAudioToggle.addEventListener("click", () => {
    localStorage.setItem(VOCABULARY_AUDIO_SETTINGS_KEY, String(!isVocabularyAudioEnabled()));
    stopVocabularySpeech();
    updateVocabularyAudioToggle();
    if (isVocabularyAudioEnabled() && currentQuestions[currentQuestionIndex]) {
      const q = currentQuestions[currentQuestionIndex];
      const jaToEn = isQuestionJapaneseToEnglish(q);
      speakVocabularyPrompt(jaToEn ? q.meaning : q.word, jaToEn ? "ja-JP" : "en-US");
    }
  });
}

function showInstantQuestion() {
  stopVocabularySpeech();

  const question = currentQuestions[currentQuestionIndex];
  const choices = currentQuestionChoices[currentQuestionIndex];
  currentQuestionStartedAt = Date.now();

  const answerMode = document.querySelector(
    'input[name="instant-answer-mode"]:checked'
  )?.value;

  const isJapaneseToEnglish = isQuestionJapaneseToEnglish(question);
  const isWritten = answerMode === "written";

  // 記述式では制限時間の設定を非表示にする
const timeLimitGroup = document.getElementById(
  "instant-time-limit-group"
);

if (timeLimitGroup) {
  timeLimitGroup.hidden = isWritten;
}

  // 問題番号
  document.getElementById(
    "instant-exercise-counter"
  ).textContent =
    `${String(currentQuestionIndex + 1).padStart(2, "0")} / ${currentQuestions.length}`;

  // 進捗バー
  const progress = document.getElementById(
    "instant-progress-bar"
  );

  progress.style.width =
    `${(currentQuestionIndex / currentQuestions.length) * 100}%`;

  // 問題文
  document.getElementById(
    "instant-question-word"
  ).textContent = isJapaneseToEnglish
    ? question.meaning
    : question.word;

  updateVocabularyAudioToggle();
  speakVocabularyPrompt(isJapaneseToEnglish ? question.meaning : question.word, isJapaneseToEnglish ? "ja-JP" : "en-US");

  // 説明文
  document.getElementById(
    "instant-question-instruction"
  ).textContent = isJapaneseToEnglish
    ? "この日本語の英単語を入力してください"
    : "この単語の意味を入力してください";


  // フィードバックを隠す
  document.getElementById(
    "instant-answer-feedback"
  ).hidden = true;

  // 4択・記述の表示切り替え
  const choiceList = document.getElementById(
    "instant-choice-list"
  );

  const writtenArea = document.getElementById(
    "instant-written-area"
  );

  choiceList.hidden = isWritten;
  writtenArea.hidden = !isWritten;

  // 選択肢を初期化
  choiceList.innerHTML = "";

  if (isWritten) {

  // 記述形式
  const answerInput = document.getElementById(
    "instant-written-answer"
  );

  const submitButton = document.getElementById(
    "instant-submit-answer"
  );

  answerInput.value = "";
  answerInput.disabled = false;
  submitButton.disabled = false;

  answerInput.focus();

  // 回答ボタン
  submitButton.onclick = () => {
    if (!answerInput.value.trim()) {
      answerInput.focus();
      return;
    }

    handleInstantAnswer(null, false, answerInput.value);
  };

  } else {

    // 4択形式
    choices.forEach((choice, index) => {

      const button = document.createElement("button");

      button.type = "button";
      button.className = "instant-choice-button";

      button.textContent =
        `${index + 1}. ${
          isJapaneseToEnglish ? choice.word : choice.meaning
        }`;

      button.dataset.answerId = choice.id;

      choiceList.appendChild(button);
    });

    // 回答イベント
    choiceList.querySelectorAll(
      ".instant-choice-button"
    ).forEach(button => {

      button.addEventListener("click", () => {
        handleInstantAnswer(button.dataset.answerId);
      });

    });
  }

 // タイマー表示・動作の切り替え
const timerArea = document.getElementById(
  "instant-timer-area"
);

if (isWritten) {
  stopQuestionTimer();
  timerArea.hidden = true;
} else {
  timerArea.hidden = currentTimeLimit === null;

  if (currentTimeLimit !== null) {
    startQuestionTimer(currentTimeLimit, () => {
      handleInstantAnswer(null, true);
    });
  } else {
    stopQuestionTimer();
  }
}

}

// ===================================
// ⑰ 即興演習：正誤判定
// ===================================

// 1文字のスペルミスを判定
function isOneCharacterDifferent(answer, correct) {
  const a = String(answer ?? "")
    .normalize("NFKC")
    .trim()
    .toLowerCase();

  const b = String(correct ?? "")
    .normalize("NFKC")
    .trim()
    .toLowerCase();

  if (!a || !b || a === b) return false;

  // 文字数の差が2文字以上なら対象外
  if (Math.abs(a.length - b.length) > 1) {
    return false;
  }

  let i = 0;
  let j = 0;
  let differences = 0;

  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
      continue;
    }

    differences++;

    if (differences > 1) return false;

    if (a.length > b.length) {
      i++;
    } else if (a.length < b.length) {
      j++;
    } else {
      i++;
      j++;
    }
  }

  if (i < a.length || j < b.length) {
    differences++;
  }

  return differences === 1;
}

// 教材別の問題参照を優先して同一問題を判定する。
function isSameQuestionReference(item, question) {
  if (item.questionKey && question.questionKey) {
    return item.questionKey === question.questionKey;
  }
  return String(item.sourceId || item.id) === String(question.sourceId || question.id) &&
    (!item.materialId || !question.materialId || item.materialId === question.materialId);
}

// 採用済み類義語による別解判定
function isAcceptedSynonymAnswer(question, writtenAnswer) {

  const normalizedAnswer = String(writtenAnswer ?? "")
    .normalize("NFKC")
    .trim()
    .toLocaleLowerCase();

  // 採用済みの類義語データを取得
  const acceptedGroups = getAcceptedSynonymData();

  // 問題の正解単語が含まれるグループを探す
  const matchingGroup = acceptedGroups.find(group => {
    return group.words.some(item =>
      isSameQuestionReference(item, question)
    );
  });

  if (!matchingGroup) return false;

  // 同じグループ内の別の単語と一致するか
  return matchingGroup.words.some(item => {
    return (
      !isSameQuestionReference(item, question) &&
      item.word.normalize("NFKC")
        .trim()
        .toLocaleLowerCase() === normalizedAnswer
    );
  });
}

async function handleInstantAnswer(
  selectedAnswerId,
  isTimeout = false,
  writtenAnswer = ""
) {

  if (isAnswerLocked) return;

    isAnswerLocked = true;
  
  let questionAnswerDurationSeconds = null;
  if (currentQuestionStartedAt !== null) {
    questionAnswerDurationSeconds = Math.max(
      0,
      (Date.now() - currentQuestionStartedAt) / 1000
    );
    totalAnsweringSeconds += questionAnswerDurationSeconds;
    currentQuestionStartedAt = null;
  }

  stopQuestionTimer();

  const question = currentQuestions[currentQuestionIndex];

  const isJapaneseToEnglish = isQuestionJapaneseToEnglish(question);

  const answerMode = document.querySelector(
  'input[name="instant-answer-mode"]:checked'
)?.value;

const isWritten = answerMode === "written";

  const choiceList = document.getElementById(
    "instant-choice-list"
  );

  const buttons = choiceList.querySelectorAll(
    ".instant-choice-button"
  );

  const correctButton = [...buttons].find(
    button => button.dataset.answerId === question.id
  );

  // 記述式の正解データ
const correctAnswer = isJapaneseToEnglish
  ? question.word
  : question.meaning;

// 表記を整えて比較
function normalizeAnswer(value) {
  return String(value ?? "")
    .normalize("NFKC")
    .trim()
    .toLocaleLowerCase();
}



// 正誤判定
const isCorrect = !isTimeout && (
  isWritten
    ? (
        normalizeAnswer(writtenAnswer) === normalizeAnswer(correctAnswer) ||

        (
          isJapaneseToEnglish &&
          (
            isAcceptedSynonymAnswer(question, writtenAnswer) ||

            isOneCharacterDifferent(
              writtenAnswer,
              correctAnswer
            ) ||

            getAcceptedSynonymData()
              .filter(group =>
                group.words.some(item => isSameQuestionReference(item, question))
              )
              .some(group =>
                group.words.some(item =>
                  !isSameQuestionReference(item, question) &&
                  isOneCharacterDifferent(
                    writtenAnswer,
                    item.word
                  )
                )
              )
          )
        )
      )
    : selectedAnswerId === question.id
);

  // 回答結果を記録
instantQuestionResults.push({
  id: question.id,
  questionKey: question.questionKey || "",
  sourceId: question.sourceId || question.id,
  materialId: question.materialId || "",
  word: question.word,
  meaning: question.meaning,
  isJapaneseToEnglish,

  subject: currentSubject,
  category: currentCategory,
  answerMode: isWritten ? "written" : "choice",
  questionFormat: isWritten ? "記述" : "4択",

  material: question.material,
  materialId: question.materialId,
  unit: question.unit,

  result: isTimeout
    ? "timeout"
    : isCorrect
      ? "correct"
      : "incorrect",

  answerDurationSeconds: questionAnswerDurationSeconds,
  answeredAt: new Date().toISOString()
});

  // 最終接触日・正誤・不正解回数を問題単位で記録する。
  try {
    await recordSpacedReviewAttempt({
      id: createVocabularyReviewId(question.materialId, question.id),
      questionId: question.id,
      sourceId: question.sourceId || question.id,
      questionKey: question.questionKey || createQuestionKey(question.materialId, question.sourceId || question.id),
      subject: currentSubject || "英語",
      material: question.material || "",
      materialId: question.materialId || "",
      unit: question.unit || "",
      prompt: isJapaneseToEnglish ? question.meaning : question.word,
      answer: isJapaneseToEnglish ? question.word : question.meaning,
      isJapaneseToEnglish,
      word: question.word,
      meaning: question.meaning
    }, isTimeout ? "timeout" : isCorrect ? "correct" : "incorrect", instantSpacedReviewMode ? "spaced-review" : "practice");
  } catch (error) {
    console.error("単語の反復学習データを保存できませんでした。", error);
  }
  instantSpacedReviewMode = false;

  // 不正解・時間切れの問題を復習リストへ自動保存
  if (!isCorrect) {
    try {
      await saveReviewItem(
        createVocabularyReviewItem(question, isJapaneseToEnglish),
        "auto"
      );
    } catch (error) {
      console.error("復習問題を自動保存できませんでした。", error);
    }
  }

  instantAnsweredCount++;

  if (isTimeout) {
    instantUnansweredCount++;
  } else if (isCorrect) {
    instantCorrectCount++;
  }

  // ボタン・入力欄を無効化
buttons.forEach(button => {
  button.disabled = true;
});

if (isWritten) {
  document.getElementById(
    "instant-written-answer"
  ).disabled = true;

  document.getElementById(
    "instant-submit-answer"
  ).disabled = true;
}
  
  const routineTestMode = activeRoutineRun?.exerciseMode === "test";

  // 練習形式では正解・不正解をその場で表示する。テスト形式では結果画面まで伏せる。
  if (!routineTestMode && correctButton) {
    correctButton.classList.add("is-correct");
  }

  // 不正解を表示
  if (!routineTestMode && !isTimeout && !isCorrect) {

    const selectedButton = [...buttons].find(
      button => button.dataset.answerId === selectedAnswerId
    );

    if (selectedButton) {
      selectedButton.classList.add("is-incorrect");
    }
  }

  // 問題ごとの学習履歴を教材別キーで更新
  const historyKey = getStudyHistoryKey(question);
  if (!studyHistory[historyKey]) {
    studyHistory[historyKey] = {
      attempts: 0,
      correct: 0
    };
  }

  studyHistory[historyKey].attempts++;

  if (isCorrect) {
    studyHistory[historyKey].correct++;
  }

  studyHistory[historyKey].lastAnsweredAt =
    new Date().toISOString();

  await saveQuestionProgress(question, studyHistory[historyKey]);

  // フィードバック表示
  const feedback = document.getElementById(
    "instant-answer-feedback"
  );

  const feedbackTitle = document.getElementById(
    "instant-feedback-title"
  );

  const feedbackMeaning = document.getElementById(
    "instant-feedback-meaning"
  );

  const nextCountdown = document.getElementById(
    "instant-next-countdown"
  );

  if (isTimeout) {
    feedbackTitle.textContent = "時間切れ";
  } else if (isCorrect) {
    feedbackTitle.textContent = "正解！";
  } else {
    feedbackTitle.textContent = "不正解";
  }

  feedbackMeaning.textContent =
    isJapaneseToEnglish
      ? `正解：${question.word}（${question.meaning}）`
      : `正解：${question.meaning}`;

  nextCountdown.textContent =
    "2秒後に次の問題へ進みます";

  feedback.hidden = routineTestMode;

  // テスト形式では正誤を伏せ、テンポよく次へ進む。
  // 2秒後に次の問題へ
  clearTimeout(feedbackTimeout);

  feedbackTimeout = setTimeout(() => {
    nextInstantQuestion();
  }, routineTestMode ? 250 : 2000);
}

// ===================================
// ⑱ 即興演習：次の問題へ
// ===================================

function nextInstantQuestion() {

  currentQuestionIndex++;

  if (currentQuestionIndex >= currentQuestions.length) {
    finishInstantExercise();
    return;
  }

  isAnswerLocked = false;

  showInstantQuestion();
}

// ===================================
// ⑲ 即興演習：結果画面
// ===================================

async function finishInstantExercise() {
  await saveInstantSession("completed");
  if (!activeRoutineRun) await completeActiveTodoTask();

  if (feedbackTimeout) {
  clearTimeout(feedbackTimeout);
  feedbackTimeout = null;
  }

  document.querySelector(".exercise-header").hidden = true;
  document.querySelector(".exercise-progress").hidden = true;
  document.querySelector(".exercise-main").hidden = true;

  const resultElement = document.getElementById("instant-exercise-result");
  resultElement.hidden = false;

  const total = currentQuestions.length;
  const accuracy = total > 0
    ? Math.round((instantCorrectCount / total) * 100)
    : 0;

  // 成績表示
  const incorrectCount = instantQuestionResults.filter(
    item => item.result === "incorrect"
  ).length;

  document.getElementById("result-correct").textContent =
    instantCorrectCount;

  document.getElementById("result-incorrect").textContent =
    incorrectCount;

  document.getElementById("result-unanswered").textContent =
    instantUnansweredCount;

  document.getElementById("instant-result-accuracy").textContent =
    `${accuracy}%`;

  document.getElementById("instant-result-progress").style.width =
    `${accuracy}%`;

  // 間違えた問題を抽出（時間切れも含む）
  const wrongQuestions = instantQuestionResults.filter(
    item => item.result !== "correct"
  );

  document.getElementById("instant-wrong-count").textContent =
    `${wrongQuestions.length}問`;

  const wrongList = document.getElementById("instant-wrong-list");
  wrongList.innerHTML = "";

  if (wrongQuestions.length === 0) {
    const message = document.createElement("p");
    message.textContent = "間違えた問題はありません。";
    wrongList.appendChild(message);
  } else {
    wrongQuestions.forEach(item => {
      const card = document.createElement("div");
      card.className = "wrong-question-item";

      const top = document.createElement("div");
      top.className = "wrong-question-top";

      const word = document.createElement("span");
      word.className = "wrong-question-word";
      word.textContent = item.word;

      const status = document.createElement("span");
      status.className = "wrong-question-status";
      status.textContent =
        item.result === "timeout" ? "時間切れ" : "不正解";

      const meaning = document.createElement("p");
      meaning.className = "wrong-question-meaning";
      meaning.textContent = item.meaning;

      top.appendChild(word);
      top.appendChild(status);

      card.appendChild(top);
      card.appendChild(meaning);

      const question = studyDatabase.find(question =>
        question.id === item.id &&
        (!item.materialId || question.materialId === item.materialId)
      );
      if (question) {
        const isJapaneseToEnglish = Boolean(item.isJapaneseToEnglish);
        const bookmark = document.createElement("button");
        bookmark.type = "button";
        bookmark.className = "review-bookmark-button";
        initializeReviewButton(
          bookmark,
          createVocabularyReviewItem({ ...question, isJapaneseToEnglish }, isJapaneseToEnglish)
        );
        card.appendChild(bookmark);
      }

      wrongList.appendChild(card);
    });
  }

  // 間違えた問題がなければ復習ボタンを非表示
document.getElementById("retry-incorrect-button").hidden =
  wrongQuestions.length === 0;
}

// ===================================
// ⑳ 演習結果画面のボタン
// ===================================

// もう一度演習
document.getElementById("redo-instant-button")
  .addEventListener("click", () => {
    if (!currentQuestions.length) return;
    // 直前に解いた問題セット・出題形式をそのまま再利用する。
    instantAccuracyExcluded = true;
    displayInstantQuestions();
  });

// 間違えた問題だけ復習
document.getElementById("retry-incorrect-button")
  .addEventListener("click", () => {

    // 不正解・時間切れの問題を抽出
    const wrongResults = instantQuestionResults.filter(
      item => item.result !== "correct"
    );

    if (wrongResults.length === 0) {
      return;
    }

    // 元の問題データを取得
    const wrongQuestions = wrongResults
      .map(result => {
        const question = studyDatabase.find(item =>
          item.id === result.id &&
          (!result.materialId || item.materialId === result.materialId)
        );
        return question
          ? { ...question, isJapaneseToEnglish: Boolean(result.isJapaneseToEnglish) }
          : null;
      })
      .filter(Boolean);

    // 選択肢を再生成
    const wrongChoices = wrongQuestions.map(generateChoices);

    // 選択肢を作れない場合は中断
    if (wrongChoices.some(choices => choices === null)) {
      alert("復習問題の選択肢を作成できませんでした。");
      return;
    }

    // 復習用の問題セットに切り替え
    currentQuestions = wrongQuestions;
    currentQuestionChoices = wrongChoices;
    instantAccuracyExcluded = true;

    // 演習開始
    displayInstantQuestions();
  });

function renderMaterialList() {
  const list = document.getElementById("material-list");
  if (!list) return;
  list.replaceChildren();

  if (!studyMaterials.length) {
    const empty = document.createElement("p");
    empty.textContent = "登録済みの教材はありません。";
    list.appendChild(empty);
    return;
  }

  studyMaterials.forEach(material => {
    const row = document.createElement("div");
    row.className = "material-list-item";

    const information = document.createElement("div");
    information.className = "material-list-information";

    const title = document.createElement("strong");
    title.textContent = material.title || "名称未設定";

    const subject = document.createElement("span");
    subject.textContent = material.subject || "";

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "material-delete-button";
    deleteButton.textContent = "削除";

    deleteButton.addEventListener("click", async () => {
      const confirmed = window.confirm(
        "「" + (material.title || "名称未設定") + "」を教材一覧から削除しますか？\n\n" +
        "通常の演習対象からは外れますが、問題データ・学習履歴・学習記録は保持されます。"
      );
      if (!confirmed) return;

      deleteButton.disabled = true;
      try {
        // 教材情報に削除フラグを付け、問題・学習履歴は保持する
        await saveRecord("materials", {
          ...material,
          deleted: true
        });

        studyMaterials = studyMaterials.filter(
          item => item.id !== material.id
        );
        initializeInstantSettings();
        synonymCandidates = generateSynonymCandidates();
        renderMaterialList();

        const status = document.getElementById("import-status");
        if (status) {
          status.textContent = "教材を削除しました。学習履歴は保持されています。";
        }
      } catch (error) {
        console.error("教材の削除に失敗しました。", error);
        deleteButton.disabled = false;
        window.alert("教材を削除できませんでした。もう一度お試しください。");
      }
    });

    information.append(title, subject);
    row.append(information, deleteButton);
    list.appendChild(row);
  });
}

// ===================================
// ㉑ CSVインポート
// ===================================

// 教材情報とV2問題データを1トランザクションで保存する。
// 途中で保存に失敗した場合、教材だけ／問題だけが残る状態を防ぐ。
async function saveImportedMaterialData(materials, questions) {
  await dbReady;

  const existingRecords = await getAllRecords("questionBankV2");
  const existingByKey = new Map(
    existingRecords.map(record => [record.questionKey || record.id, record])
  );

  const transaction = db.transaction(
    ["materials", "questionBankV2"],
    "readwrite"
  );
  const completion = new Promise((resolve, reject) => {
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error || new Error("教材データの保存に失敗しました。"));
    transaction.onabort = () => reject(transaction.error || new Error("教材データの保存を中止しました。"));
  });

  try {
    const materialStore = transaction.objectStore("materials");
    const questionStore = transaction.objectStore("questionBankV2");

    for (const material of materials) {
      materialStore.put(material);
    }

    for (const item of questions) {
      const sourceId = String(item.id);
      const questionKey = createQuestionKey(item.materialId, sourceId);
      const existing = existingByKey.get(questionKey);

      questionStore.put({
        ...(existing || {}),
        ...item,
        id: questionKey,
        questionKey,
        sourceId,
        materialId: String(item.materialId)
      });

      item.sourceId = sourceId;
      item.questionKey = questionKey;
    }
  } catch (error) {
    try {
      transaction.abort();
    } catch {
      // 既にabort済みの場合は、その状態を維持する。
    }
    try {
      await completion;
    } catch {
      // 元の保存エラーを呼び出し元へ返す。
    }
    throw error;
  }

  await completion;
}

const importButton = document.getElementById("import-csv-button");

importButton.addEventListener("click", async () => {
  const status = document.getElementById("import-status");
  const inputGroups = [
    {
      file: document.getElementById("material-file-1").files[0],
      title: document.getElementById("material-title-1").value.trim(),
      subject: document.getElementById("material-subject-1").value.trim()
    },
    {
      file: document.getElementById("material-file-2").files[0],
      title: document.getElementById("material-title-2").value.trim(),
      subject: document.getElementById("material-subject-2").value.trim()
    }
  ].filter(item => item.file);

  if (inputGroups.length === 0) {
    status.textContent = "CSVファイルを少なくとも1つ選択してください。";
    return;
  }
  if (inputGroups.some(item => !item.title || !item.subject)) {
    status.textContent = "CSVを選択した教材のタイトルと教科を入力してください。";
    return;
  }

  importButton.disabled = true;
  status.textContent = "データを確認しています...";

  try {
    const newDatabase = [];
    const newMaterials = [];

    for (const item of inputGroups) {
      const materialInfo = {
        id: createMaterialId(item.title),
        title: item.title,
        subject: item.subject,
        category: item.title,
        classificationName: "UNIT"
      };
      newDatabase.push(...await loadCSVFile(item.file, materialInfo));
      newMaterials.push(materialInfo);
    }

    // 同じ教材タイトルを同時に2つ指定すると、同一IDに統合されるため事前に防ぐ。
    if (new Set(newMaterials.map(item => item.id)).size !== newMaterials.length) {
      throw new Error("同じ教材タイトルを複数のCSVに指定しています。教材ごとに分けて取り込んでください。");
    }

    // IDの重複は教材内だけで判定する。教材が異なれば同じsourceIdを使用できる。
    const usedQuestionKeys = new Set();
    for (const item of newDatabase) {
      const questionKey = createQuestionKey(item.materialId, item.id);
      if (usedQuestionKeys.has(questionKey)) {
        throw new Error(`教材「${item.material}」内でID「${item.id}」が重複しています。`);
      }
      usedQuestionKeys.add(questionKey);
    }
    if (newDatabase.length === 0) {
      throw new Error("有効なデータがありません。");
    }

    const [existingQuestions, existingMaterials] = await Promise.all([
      getAllRecords("questionBankV2"),
      getAllRecords("materials")
    ]);
    const existingQuestionKeys = new Set(
      existingQuestions.map(record => record.questionKey || record.id)
    );
    const newCount = newDatabase.filter(item =>
      !existingQuestionKeys.has(createQuestionKey(item.materialId, item.id))
    ).length;
    const updateCount = newDatabase.length - newCount;
    const existingMaterialIds = new Set(existingMaterials.map(item => item.id));
    const newMaterialCount = newMaterials.filter(item => !existingMaterialIds.has(item.id)).length;
    const previewMessage =
      `取り込み内容を確認してください。\n\n新規教材：${newMaterialCount}件\n新規問題：${newCount}問\n既存問題の更新：${updateCount}問\n\n既存の正解数・学習履歴・復習記録は保持されます。CSVに含まれない既存問題も削除されません。`;
    status.textContent = previewMessage.replaceAll("\n", " ");
    if (!window.confirm(previewMessage + "\n\nこの内容で取り込みますか？")) {
      status.textContent = "取り込みをキャンセルしました。既存データは変更されていません。";
      return;
    }

    status.textContent = "データを保存しています...";
    // 新規・再取り込みともに教材別V2ストアへ一括保存する。
    // 学習進捗はquestionProgressV2に独立しているため、正解数等は変更しない。
    await saveImportedMaterialData(newMaterials, newDatabase);

    // メモリ上も複合キーで統合し、別教材の同一sourceIdを保持する。
    const updatedQuestions = new Map(
      studyDatabase.map(item => {
        const key = item.questionKey ||
          (item.materialId ? createQuestionKey(item.materialId, item.sourceId || item.id) : `legacy:${item.id}`);
        return [key, { ...item, questionKey: item.questionKey || (item.materialId ? key : undefined) }];
      })
    );
    newDatabase.forEach(item => updatedQuestions.set(item.questionKey, item));
    studyDatabase = [...updatedQuestions.values()];

    const updatedMaterials = new Map(studyMaterials.map(item => [item.id, item]));
    newMaterials.forEach(item => updatedMaterials.set(item.id, item));
    studyMaterials = [...updatedMaterials.values()];

    initializeInstantSettings();
    synonymCandidates = generateSynonymCandidates();
    renderMaterialList();
    showView("database-import-view");
    status.textContent =
      `教材データを取り込みました。新規教材：${newMaterialCount}件／新規問題：${newCount}問／更新：${updateCount}問。学習履歴は保持されています。`;
  } catch (error) {
    console.error(error);
    status.textContent = `取り込みに失敗しました。\n${error.message}`;
  } finally {
    importButton.disabled = false;
  }
});

// ===================================
// 復習メニュー：教科・単元別に一覧表示
// ===================================

function renderUnitReviewMenu(items) {
  const list = document.getElementById("review-unit-list");
  const count = document.getElementById("review-unit-count");
  if (!list || !count) return;

  list.replaceChildren();
  const groups = new Map();

  items.forEach(item => {
    const info = getReviewGroupInfo(item);
    if (!["math", "vocabulary"].includes(info.type)) return;
    const key = JSON.stringify({
      type: info.type,
      subject: info.subject,
      group: info.group,
      unit: info.unit
    });
    if (!groups.has(key)) groups.set(key, { info, items: [] });
    groups.get(key).items.push(item);
  });

  const entries = [...groups.values()].sort((a, b) =>
    [a.info.subject, a.info.group, a.info.unit].join("|")
      .localeCompare([b.info.subject, b.info.group, b.info.unit].join("|"), "ja")
  );

  count.textContent = `${entries.length}単元`;
  if (!entries.length) {
    const empty = document.createElement("p");
    empty.className = "review-unit-empty";
    empty.textContent = "単元別にまとめて復習できる問題はまだありません。問題を保存するか、演習で間違えた問題を登録するとここに表示されます。";
    list.appendChild(empty);
    return;
  }

  entries.forEach(({ info, items: groupItems }) => {
    const card = document.createElement("article");
    card.className = "review-unit-card";

    const details = document.createElement("div");
    details.className = "review-unit-card-main";

    const title = document.createElement("strong");
    title.textContent = info.unit
      ? (info.type === "vocabulary" ? `UNIT ${info.unit}` : info.unit)
      : "単元未分類";

    const meta = document.createElement("p");
    meta.textContent = `${info.subject} ・ ${info.group} ・ ${groupItems.length}問`;

    details.append(title, meta);

    const start = document.createElement("button");
    start.type = "button";
    start.className = "primary-button";
    start.textContent = "まとめて解く";
    start.addEventListener("click", async () => {
      if (info.type === "math") {
        startSavedMathUnitReview(groupItems, info.unit);
      } else {
        const label = [info.subject, info.group,
          info.unit ? "UNIT " + info.unit : "単元未分類"].join("｜");
        await startSavedVocabularyUnitReview(groupItems, label);
      }
    });

    card.append(details, start);
    list.appendChild(card);
  });
}


function getReviewMenuLocation(item) {
  if (item.type === "math") {
    const parts = String(item.unit || "").split("｜");
    const unit = parts[0] || "数学";
    const course = ["場合の数と確率", "図形の性質", "数学と人間の活動"]
      .some(name => unit.startsWith(name)) ? "数学A" : "数学Ⅰ";
    return { subject: "数学", group: course, unit, detail: parts.slice(1).join("｜") };
  }
  const material = item.material || item.category || "";
  return {
    subject: material.includes("ユメタン")
      ? "英語"
      : (item.subject || (item.type === "vocabulary" ? "英語" : "その他")),
    group: item.category || item.material || "教材未分類",
    unit: item.unit ? "UNIT " + item.unit : "単元未分類",
    detail: ""
  };
}

async function renderReviewMenu() {
  const list = document.getElementById("review-list");
  const count = document.getElementById("review-count");
  if (!list || !count) return;
  list.replaceChildren();
  count.textContent = "復習問題を読み込み中...";
  try {
    await dbReady;
    await renderDailySpacedReview();
    await renderReviewScheduleManagement();
    const allItems = await getAllRecords("reviewItems");
    const items = allItems.filter(item => item.manualSaved);
    await renderIncorrectReviewLibrary();
    renderUnitReviewMenu(items);
    items.sort((a, b) => String(b.updatedAt || b.savedAt || "").localeCompare(String(a.updatedAt || a.savedAt || "")));
    count.textContent = items.length + "問の復習問題";
    if (items.length === 0) {
      const empty = document.createElement("div");
      empty.className = "empty-card";
      const heading = document.createElement("h2");
      heading.textContent = "復習問題はまだありません";
      const description = document.createElement("p");
      description.textContent = "演習で間違えた問題や、結果画面で保存した問題がここに追加されます。";
      empty.append(heading, description);
      list.appendChild(empty);
      return;
    }
    const subjects = new Map();
    items.forEach(item => {
      const location = getReviewMenuLocation(item);
      if (!subjects.has(location.subject)) subjects.set(location.subject, new Map());
      const groups = subjects.get(location.subject);
      if (!groups.has(location.group)) groups.set(location.group, new Map());
      const units = groups.get(location.group);
      if (!units.has(location.unit)) units.set(location.unit, []);
      units.get(location.unit).push({ item, location });
    });
    subjects.forEach((groups, subjectName) => {
      const subjectSection = document.createElement("section");
      subjectSection.className = "review-subject-group";
      const subjectHeading = document.createElement("h2");
      subjectHeading.textContent = subjectName;
      subjectSection.appendChild(subjectHeading);
      groups.forEach((units, groupName) => {
        const groupSection = document.createElement("section");
        groupSection.className = "review-unit-group";
        const groupHeading = document.createElement("h3");
        groupHeading.textContent = groupName;
        groupSection.appendChild(groupHeading);
        units.forEach((entries, unitName) => {
          const unitSection = document.createElement("div");
          unitSection.className = "review-topic-group";
          const unitHeading = document.createElement("h4");
          unitHeading.textContent = unitName;
          unitSection.appendChild(unitHeading);
          entries.forEach(({ item, location }) => {
            const card = document.createElement("article");
            card.className = "review-question-card";
            const prompt = document.createElement("p");
            prompt.className = "review-question-prompt";
            prompt.textContent = item.type === "math" ? item.prompt : (item.prompt || item.word || "問題");
            const answer = document.createElement("p");
            answer.className = "review-question-answer";
            answer.textContent = "解答：" + (item.answer || item.meaning || "未登録");
            card.append(prompt, answer);
            if (location.detail) {
              const detail = document.createElement("p");
              detail.className = "review-question-detail";
              detail.textContent = location.detail;
              card.appendChild(detail);
            }
            const actions = document.createElement("div");
            actions.className = "review-question-actions";
            const redo = document.createElement("button");
            redo.type = "button";
            redo.className = "primary-button";
            redo.textContent = "解き直す";
            redo.addEventListener("click", async () => {
              exerciseReturnView = "review-view";
              if (item.type === "math") startSavedMathReview(item);
              else if (item.type === "vocabulary") await startSavedVocabularyReview(item);
              else alert("この問題形式の解き直しにはまだ対応していません。");
            });
            actions.appendChild(redo);
            if (item.type === "math") {
              const similar = document.createElement("button");
              similar.type = "button";
              similar.className = "secondary-button";
              similar.textContent = "類題を解く";
              similar.addEventListener("click", () => {
                exerciseReturnView = "review-view";
                startSimilarMathReview(item);
              });
              actions.appendChild(similar);
            }
            const remove = document.createElement("button");
            remove.type = "button";
            remove.className = "review-remove-button";
            remove.textContent = "リストから削除";
            remove.addEventListener("click", async () => {
              if (!confirm("この問題を復習リストから削除しますか？")) return;
              await removeReviewItem(item.id);
              renderReviewMenu();
            });
            actions.appendChild(remove);
            card.appendChild(actions);
            unitSection.appendChild(card);
          });
          groupSection.appendChild(unitSection);
        });
        subjectSection.appendChild(groupSection);
      });
      list.appendChild(subjectSection);
    });
  } catch (error) {
    console.error("復習リストを読み込めませんでした。", error);
    count.textContent = "復習問題を読み込めませんでした。";
    const message = document.createElement("p");
    message.textContent = "データベースを確認して、もう一度お試しください。";
    list.appendChild(message);
  }
}

// 教科・教材・単元を指定した復習グループの情報を取得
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
      question: studyDatabase.find(entry => entry.id === item.questionId && (!item.materialId || entry.materialId === item.materialId))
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
  currentQuestions = validItems.map(({ item, question }) => ({
    ...question,
    isJapaneseToEnglish: Boolean(item.isJapaneseToEnglish ?? (item.prompt === question.meaning))
  }));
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
  const question = studyDatabase.find(entry => entry.id === item.questionId && (!item.materialId || entry.materialId === item.materialId));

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
  currentQuestions = [{
    ...question,
    isJapaneseToEnglish
  }];
  instantAccuracyExcluded = true;
  currentQuestionChoices = answerMode === "choice"
    ? [generateChoices(currentQuestions[0])]
    : [[]];

  if (answerMode === "choice" && !currentQuestionChoices[0]) {
    alert("この問題の4択を作成できませんでした。");
    return;
  }

  displayInstantQuestions();
}

// ルーティンは通常の演習設定画面と分離し、保存済み条件で直接開始する。
let activeRoutineMaterialUnits = null;
let activeRoutineRun = null;
let routineSegmentStarting = false;
let pendingRoutineRecord = null;

function shuffleRoutineSegments(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

async function ensureRoutineTodoTask(routine) {
  const date = getLocalDateKey();
  const id = date + ":routine:" + routine.id;
  let task = await getRecord("todoDaily", id);
  if (!task) {
    task = {
      id, date, templateId: routine.id, type: "routine",
      title: routine.name, subject: (routine.subjects || []).map(item => item.name).join("・"),
      estimateMinutes: 20, status: "pending", createdAt: new Date().toISOString()
    };
    await saveRecord("todoDaily", task);
  }
  activeTodoTaskId = id;
  return task;
}

async function applyRoutineExerciseSettings(routineId) {
  if (!routineId) return;
  const routine = await getRecord("routines", routineId);
  if (!routine) {
    alert("指定されたルーティンが見つかりません。");
    return;
  }

  let segments = (routine.subjects || []).map(subject => {
    const enabledUnits = (subject.units || []).filter(unit => unit.enabled !== false);
    const units = enabledUnits.map(unit => String(unit.value ?? unit.name ?? "")).filter(Boolean);
    const unitNames = enabledUnits.map(unit => ({ value: String(unit.value ?? unit.name ?? ""), name: String(unit.name || unit.value || "") }));
    const countMode = subject.countMode === "total-random" ? "total-random" : "per-unit";
    const unitQuestionCounts = countMode === "per-unit" ? enabledUnits.map(unit => ({
      unit: String(unit.value ?? unit.name ?? ""),
      name: String(unit.name || unit.value || ""),
      questionCount: Math.max(1, Math.min(100, Number(unit.questionCount) || 10))
    })).filter(item => item.unit) : [];
    const questionCount = countMode === "total-random"
      ? Math.max(1, Math.min(100, Number(subject.totalCount) || 20))
      : unitQuestionCounts.reduce((sum, item) => sum + item.questionCount, 0);
    return {
      materialId: subject.materialId || "",
      name: subject.name || "教材",
      countMode,
      unitQuestionCounts,
      units,
      unitNames,
      questionCount,
      exerciseSettings: subject.exerciseSettings || {}
    };
  }).filter(segment => segment.materialId && segment.units.length);

  if (!segments.length) {
    alert("このルーティンには有効な教科・単元がありません。ルーティンを編集してください。");
    return;
  }

  if (routine.orderMode === "unit-random") {
    segments = segments.map(segment => ({
      ...segment,
      unitQuestionCounts: shuffleRoutineSegments(segment.unitQuestionCounts),
      units: shuffleRoutineSegments(segment.units)
    }));
  } else if (routine.orderMode === "question-random") {
    segments = shuffleRoutineSegments(segments);
  }

  activeRoutineRun = {
    id: routine.id,
    name: routine.name || "ルーティン",
    segments,
    index: 0,
    randomQuestions: routine.orderMode === "question-random",
    orderMode: routine.orderMode || "fixed",
    exerciseMode: routine.exerciseMode || "practice"
  };
  activeRoutineMaterialUnits = null;
  pendingRoutineRecord = routine;

  const title = document.getElementById("routine-start-title");
  const summary = document.getElementById("routine-start-summary");
  if (title) title.textContent = routine.name || "ルーティン開始";
  if (summary) {
    summary.replaceChildren();
    segments.forEach((segment, index) => {
      const section = document.createElement("section");
      section.className = "routine-start-segment";
      const heading = document.createElement("h3");
      heading.textContent = (index + 1) + ". " + segment.name;
      const detail = document.createElement("p");
      const availableUnits = getRoutineUnits(segment.materialId);
      const unitName = value => segment.unitNames?.find(item => item.value === String(value))?.name ||
        availableUnits.find(item => String(item.value) === String(value))?.name || String(value);
      const allSelected = availableUnits.length > 0 && availableUnits.every(unit => segment.units.includes(String(unit.value)));
      const rangeLabel = allSelected ? "全範囲" : segment.units.map(unitName).join("・");
      detail.textContent = segment.countMode === "total-random"
        ? rangeLabel + "からランダムに" + segment.questionCount + "問"
        : (allSelected ? "全範囲：" : "") + segment.unitQuestionCounts.map(item => unitName(item.unit) + "：" + item.questionCount + "問").join(" ／ ") + "（計" + segment.questionCount + "問）";
      section.append(heading, detail);
      summary.appendChild(section);
    });
    const total = document.createElement("p");
    total.className = "routine-start-total";
    total.textContent = "合計 " + segments.reduce((sum, item) => sum + item.questionCount, 0) + "問";
    summary.appendChild(total);
  }
}

async function beginRoutineNow() {
  if (!pendingRoutineRecord) {
    alert("ルーティンの設定を読み込めませんでした。");
    return;
  }
  if (!activeRoutineRun) await applyRoutineExerciseSettings(pendingRoutineRecord.id);
  if (!activeRoutineRun) return;
  await ensureRoutineTodoTask(pendingRoutineRecord);
  startRoutineSegment();
}

document.getElementById("start-routine-now")?.addEventListener("click", beginRoutineNow);

function startRoutineSegment() {
  if (!activeRoutineRun || routineSegmentStarting) return;
  const segment = activeRoutineRun.segments[activeRoutineRun.index];
  if (!segment) return;

  routineSegmentStarting = true;
  try {
    const isMath = segment.materialId === "builtin-math";
    const totalCount = segment.questionCount;
    if (isMath) {
      activeRoutineMaterialUnits = null;
      document.querySelectorAll('input[name="math-unit"]').forEach(input => {
        input.checked = segment.units.includes(String(input.value));
      });
      const geometryOnly = segment.units.length === 1 && segment.units[0] === "mathA-geometry";
      const mixedMode = document.getElementById("math-mode-mixed");
      if (mixedMode) mixedMode.checked = !geometryOnly;
      const unitMode = document.getElementById("math-mode-unit");
      if (unitMode) unitMode.checked = geometryOnly;
      document.getElementById("math-question-count").value = String(totalCount);
      const ms=segment.exerciseSettings||{}, mm=ms.mathMode||(geometryOnly?"unit":"mixed");
      document.querySelectorAll('input[name="math-exercise-mode"]').forEach(x=>x.checked=x.value===mm);
      document.querySelectorAll('input[name="math-difficulty"]').forEach(x=>x.checked=(ms.difficulties||["basic","standard"]).includes(x.value));
      startMathExercise();
    } else {
      activeRoutineMaterialUnits = [{
        materialId: segment.materialId,
        units: segment.units,
        unitCounts: segment.unitQuestionCounts,
        countMode: segment.countMode,
        totalCount: segment.questionCount
      }];
      instantMaterial.value = segment.materialId;
      updateInstantMaterialSettings();
      updateInstantUnits();
      const selectedUnits = new Set(segment.units);
      instantUnitList.querySelectorAll('input[name="instant-unit"]').forEach(input => {
        input.checked = selectedUnits.has(String(input.value));
      });
      document.getElementById("instant-question-count").value = String(totalCount);
      const s=segment.exerciseSettings||{};
      document.querySelectorAll('input[name="instant-direction"]').forEach(x=>x.checked=x.value===(s.direction||"en-ja"));
      document.querySelectorAll('input[name="instant-answer-mode"]').forEach(x=>x.checked=x.value===(s.answerMode||"choice"));
      const tl=document.getElementById("instant-time-limit");if(tl)tl.value=s.timeLimit||"none";
      const cs=document.getElementById("instant-custom-seconds");if(cs)cs.value=String(s.customSeconds||8);
      const cw=document.getElementById("instant-custom-time");if(cw)cw.hidden=(s.timeLimit||"none")!=="custom";
      const ps=document.getElementById("instant-part-of-speech");if(ps)ps.value=s.partOfSpeech||"all";
      const randomPriority = document.getElementById("priority-random");
      const defaultPriority = document.querySelector('input[name="instant-priority"]:not([value="random"])');
      if (activeRoutineRun.randomQuestions && randomPriority) randomPriority.checked = true;
      else { document.querySelectorAll('input[name="instant-priority"]').forEach(x=>x.checked=x.value===(s.priority||"unanswered")); if(defaultPriority&&!document.querySelector('input[name="instant-priority"]:checked'))defaultPriority.checked=true; }
      generateInstantQuestions();
    }

    const instruction = document.getElementById("instant-question-instruction");
    if (instruction) {
      instruction.dataset.routineLabel =
        activeRoutineRun.name + "｜" + segment.name + "（" +
        (activeRoutineRun.index + 1) + "/" + activeRoutineRun.segments.length + "）";
    }
  } finally {
    routineSegmentStarting = false;
  }
}

async function advanceRoutineAfterSegment() {
  if (!activeRoutineRun) return false;
  activeRoutineRun.index++;
  if (activeRoutineRun.index < activeRoutineRun.segments.length) {
    startRoutineSegment();
    return true;
  }

  activeRoutineRun = null;
  activeRoutineMaterialUnits = null;
  await completeActiveTodoTask();
  showView("routine-start-view");
  const button = document.getElementById("start-routine-now");
  if (button) button.textContent = "もう一度開始する";
  return false;
}

document.getElementById("instant-result-back-button")?.addEventListener("click", async event => {
  if (!activeRoutineRun) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  await advanceRoutineAfterSegment();
}, true);

document.getElementById("math-back-settings-button")?.addEventListener("click", async event => {
  if (!activeRoutineRun) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  await advanceRoutineAfterSegment();
}, true);

// ===================================
// ㉒ 初期化
// ===================================

async function initializeProblemPage() {

  // IndexedDBの起動を待つ
  await dbReady;

  // 類義語データを読み込む
  synonymStatus = await loadSynonymStatus();

  // 学習セッションを読み込む
  studySessions = await loadStudySessions();

  // 問題データとV2移行を先に完了させてから履歴を読み込む
  await loadStudyDatabase();
  studyHistory = await loadStudyHistory();

  // 今日の反復学習セットを生成（生成済みなら同じセットを維持）。
  try {
    await generateDailySpacedReviewSet();
  } catch (error) {
    console.error("今日の復習セットを準備できませんでした。", error);
  }

  // 分析画面から指定された復習問題を開く
  const searchParams = new URLSearchParams(window.location.search);
  const requestedView = searchParams.get("view");
  activeTodoTaskId = searchParams.get("todoTask") || null;

  // ホーム画面の各メニューから直接開く画面
  const directViews = [
    "database-import-view",
    "instant-settings-view",
    "routine-start-view",
    "routine-view",
    "review-view",
    "synonym-view"
  ];
  if (directViews.includes(requestedView)) {
    if (requestedView === "routine-start-view" && searchParams.get("routineId")) {
      await applyRoutineExerciseSettings(searchParams.get("routineId"));
    } else if (requestedView === "instant-settings-view" && searchParams.get("routineId")) {
      await applyRoutineExerciseSettings(searchParams.get("routineId"));
    }
    showView(requestedView);
    return;
  }

  // 問題集ページを直接開いた場合は、中継画面を挟まず演習設定を表示する。
  if (!requestedView) showView("instant-settings-view");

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

initializeProblemPage();