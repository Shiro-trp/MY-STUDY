"use strict";

const $ = id => document.getElementById(id);
const today = localDateKey();
let currentTasks = [];
let miniMode = false;

function localDateKey(date = new Date()) {
  return [date.getFullYear(), String(date.getMonth()+1).padStart(2,"0"), String(date.getDate()).padStart(2,"0")].join("-");
}
function dateOffset(key, offset) {
  const [y,m,d] = key.split("-").map(Number);
  const date = new Date(y,m-1,d);
  date.setDate(date.getDate()+offset);
  return localDateKey(date);
}
function uid(prefix) {
  return prefix + "-" + (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36)+Math.random().toString(36).slice(2));
}
function taskId(date, source) { return date + ":" + source; }

async function ensureTodayTasks() {
  const templates = (await getAllRecords("todoTemplates")).filter(item => item.enabled !== false);
  const weekday = new Date().getDay();
  for (const template of templates) {
    if (!(template.weekdays || [0,1,2,3,4,5,6]).includes(weekday)) continue;
    const id = taskId(today, "habit:" + template.id);
    if (await getRecord("todoDaily", id)) continue;
    await saveRecord("todoDaily", {
      id, date: today, templateId: template.id, type: "habit",
      title: template.title, subject: template.subject || "",
      estimateMinutes: template.estimateMinutes || 10,
      status: "pending", createdAt: new Date().toISOString()
    });
  }

  // 曜日指定されたルーティンも、その日のToDoへ自動で追加する。
  const routines = (await getAllRecords("routines")).filter(item =>
    !item.deleted && item.schedule?.enabled && (item.schedule.weekdays || []).includes(weekday)
  );
  for (const routine of routines) {
    const id = taskId(today, "routine:" + routine.id);
    if (await getRecord("todoDaily", id)) continue;
    await saveRecord("todoDaily", {
      id, date: today, templateId: routine.id, type: "routine",
      title: routine.name, subject: (routine.subjects || []).map(item => item.name).filter(Boolean).join("・"),
      estimateMinutes: 20, status: "pending", createdAt: new Date().toISOString()
    });
  }

  // 復習期限が来た問題は、毎日のToDoへ自動で1件だけ提案する。
  const schedules = await getAllRecords("reviewSchedules");
  const dueCount = schedules.filter(item => item.nextReviewDate && item.nextReviewDate <= today).length;
  if (dueCount > 0) {
    const id = taskId(today, "review");
    if (!(await getRecord("todoDaily", id))) {
      await saveRecord("todoDaily", {
        id, date: today, type: "review", title: "今日の反復復習",
        subject: "復習", detail: dueCount + "問が復習時期です",
        estimateMinutes: Math.max(5, Math.min(30, dueCount * 2)),
        status: "pending", createdAt: new Date().toISOString()
      });
    }
  }
}

async function loadToday() {
  $("today-label").textContent = new Intl.DateTimeFormat("ja-JP", {
    year: "numeric", month: "long", day: "numeric", weekday: "long"
  }).format(new Date());
  await dbReady;
  await ensureTodayTasks();
  currentTasks = (await getAllRecords("todoDaily"))
    .filter(item => item.date === today)
    .sort((a,b) => {
      const rank = { review: 0, routine: 1, habit: 2, manual: 3 };
      return (rank[a.type] ?? 4) - (rank[b.type] ?? 4) ||
        String(a.createdAt || "").localeCompare(String(b.createdAt || ""));
    });
  renderTasks();
  await renderHabits();
  await renderWeeklyDays();
}

function renderTasks() {
  const list = $("todo-list");
  list.replaceChildren();
  const completed = currentTasks.filter(task => ["done","mini"].includes(task.status)).length;
  // 明日に回したタスクは今日の達成率の分母から除外する。
  const activeTotal = currentTasks.filter(task => task.status !== "postponed").length;
  const visibleTasks = miniMode
    ? currentTasks.filter(task => !["done","mini","postponed"].includes(task.status)).slice(0, 1)
    : currentTasks;
  $("progress-count").textContent = completed + " / " + activeTotal;
  $("progress-bar").style.width = (activeTotal ? completed / activeTotal * 100 : 0) + "%";
  $("progress-message").textContent = activeTotal === 0
    ? "今日のタスクはありません"
    : completed >= activeTotal ? "今日の分は完了！" : completed === 0 ? "まずはひとつ" : "いいペース";
  $("todo-empty").hidden = currentTasks.length > 0;

  if (miniMode && visibleTasks.length === 0) {
    const note = document.createElement("p");
    note.className = "empty-message";
    note.textContent = "今日の最低ラインはクリア。ここで終わっても大丈夫！";
    list.appendChild(note);
  }
  visibleTasks.forEach(task => {
    const done = ["done","mini"].includes(task.status);
    const card = document.createElement("article");
    card.className = "todo-item" + (done ? " done" : "");
    const main = document.createElement("div");
    main.className = "todo-item-main";
    const info = document.createElement("div");
    const title = document.createElement("h3");
    title.textContent = task.title;
    const meta = document.createElement("p");
    meta.className = "todo-meta";
    meta.textContent = [task.subject, task.detail, task.estimateMinutes ? task.estimateMinutes + "分目安" : ""].filter(Boolean).join(" ・ ");
    info.append(title, meta);
    const tag = document.createElement("span");
    tag.className = "task-tag";
    tag.textContent = done ? (task.status === "mini" ? "ミニ達成" : "完了") :
      ({review:"復習",routine:"ルーティン",habit:"習慣",manual:"今日だけ"}[task.type] || "タスク");
    main.append(info, tag);
    card.appendChild(main);

    if (!done && task.status !== "postponed") {
      const actions = document.createElement("div");
      actions.className = "task-actions";
      const start = document.createElement("button");
      start.type = "button";
      start.className = "primary-button";
      start.textContent = "学習開始";
      start.addEventListener("click", () => {
        const view = task.type === "review" ? "review-view" :
          task.type === "routine" ? "routine-start-view" : "instant-settings-view";
        const params = new URLSearchParams({ view, todoTask: task.id });
        if (task.type === "routine" && task.templateId) params.set("routineId", task.templateId);
        location.href = "./problem.html?" + params.toString();
      });
      // アプリ内で達成を判定できるタスクは、演習完了時に自動チェックする。
      // 自由入力タスク・習慣はアプリ外で実行する場合もあるため手動完了を残す。
      if (!["review", "routine"].includes(task.type)) {
        const complete = document.createElement("button");
        complete.type = "button";
        complete.textContent = miniMode ? "5分だけ達成" : "手動で完了";
        complete.addEventListener("click", () => finishTask(task, miniMode ? "mini" : "done"));
        actions.appendChild(complete);
      }
      const later = document.createElement("button");
      later.type = "button";
      later.textContent = "明日に回す";
      later.addEventListener("click", () => postponeTask(task));
      actions.insertBefore(start, actions.firstChild);
      actions.appendChild(later);
      card.appendChild(actions);
    } else if (task.status === "postponed") {
      const note = document.createElement("p");
      note.className = "todo-meta";
      note.textContent = "明日のリストへ移動しました";
      card.appendChild(note);
    } else {
      const note = document.createElement("p");
      note.className = "todo-meta";
      note.textContent = task.status === "mini" ? "小さく取り組めたことを記録しました。" : "おつかれさま！";
      card.appendChild(note);
    }

    list.appendChild(card);
  });
}

async function finishTask(task, status) {
  task.status = status;
  task.completedAt = new Date().toISOString();
  task.completionMode = status === "mini" ? "minimum" : "standard";
  await saveRecord("todoDaily", task);
  renderTasks();
  await renderWeeklyDays();
}

async function isAutoGeneratedTomorrow(task, tomorrow) {
  const [year, month, day] = tomorrow.split("-").map(Number);
  const weekday = new Date(year, month - 1, day).getDay();

  if (task.type === "habit" && task.templateId) {
    const template = await getRecord("todoTemplates", task.templateId);
    return Boolean(template && template.enabled !== false &&
      (template.weekdays || []).includes(weekday));
  }

  if (task.type === "routine" && task.templateId) {
    const routine = await getRecord("routines", task.templateId);
    return Boolean(routine && !routine.deleted && routine.schedule?.enabled &&
      (routine.schedule.weekdays || []).includes(weekday));
  }

  if (task.type === "review") {
    const schedules = await getAllRecords("reviewSchedules");
    return schedules.some(item => item.nextReviewDate && item.nextReviewDate <= tomorrow);
  }

  return false;
}

async function postponeTask(task) {
  const tomorrow = dateOffset(today, 1);
  // 翌日にも自動生成される習慣・ルーティン・復習は、繰越コピーを作らない。
  // これにより翌日の自動タスクとの二重登録を防ぐ。
  if (!(await isAutoGeneratedTomorrow(task, tomorrow))) {
    const id = taskId(tomorrow, "carry:" + task.id);
    const existing = await getRecord("todoDaily", id);
    if (!existing) {
      await saveRecord("todoDaily", {
        ...task, id, date: tomorrow, status: "pending",
        carriedFrom: task.id, createdAt: new Date().toISOString()
      });
    }
  }
  task.status = "postponed";
  task.postponedAt = new Date().toISOString();
  await saveRecord("todoDaily", task);
  renderTasks();
}

async function renderHabits() {
  const list = $("habit-list");
  list.replaceChildren();
  const habits = (await getAllRecords("todoTemplates"))
    .filter(item => item.enabled !== false)
    .sort((a,b) => String(a.title).localeCompare(String(b.title),"ja"));
  $("habit-count").textContent = habits.length + "件";
  if (!habits.length) {
    const empty = document.createElement("p");
    empty.className = "empty-message";
    empty.textContent = "習慣はまだありません。タスク追加から「毎週繰り返す」を選ぶと登録できます。";
    list.appendChild(empty);
    return;
  }
  habits.forEach(habit => {
    const item = document.createElement("article");
    item.className = "habit-item";
    const info = document.createElement("div");
    const title = document.createElement("strong");
    title.textContent = habit.title;
    const meta = document.createElement("p");
    meta.textContent = (habit.subject || "教科未設定") + " ・ " +
      (habit.weekdays || []).map(day => ["日","月","火","水","木","金","土"][day]).join("・");
    info.append(title, meta);
    const actions = document.createElement("div");
    actions.className = "habit-actions";
    const edit = document.createElement("button");
    edit.type = "button";
    edit.textContent = "曜日";
    edit.addEventListener("click", async () => {
      const value = prompt("曜日を数字で入力（0=日〜6=土、カンマ区切り）", (habit.weekdays || []).join(","));
      if (value === null) return;
      const days = [...new Set(value.split(",").map(v => Number(v.trim())).filter(v => Number.isInteger(v) && v >= 0 && v <= 6))];
      if (!days.length) { alert("曜日を1つ以上入力してください。"); return; }
      habit.weekdays = days;
      await saveRecord("todoTemplates", habit);
      await loadToday();
    });
    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "終了";
    remove.addEventListener("click", async () => {
      if (!confirm("この習慣を今後のToDoへの自動追加から外しますか？過去の記録は残ります。")) return;
      habit.enabled = false;
      await saveRecord("todoTemplates", habit);
      await loadToday();
    });
    actions.append(edit, remove);
    item.append(info, actions);
    list.appendChild(item);
  });
}

async function renderWeeklyDays() {
  const all = await getAllRecords("todoDaily");
  const days = new Set(all.filter(item =>
    item.date >= dateOffset(today,-6) &&
    item.date <= today &&
    ["done","mini"].includes(item.status)
  ).map(item => item.date));
  $("weekly-days").textContent = "今週は " + days.size + " 日学習に取り組めています（連続記録ではなく、できた日を数えています）。";
}

$("add-task-toggle").addEventListener("click", () => {
  $("quick-task-form").hidden = !$("quick-task-form").hidden;
  if (!$("quick-task-form").hidden) $("task-title").focus();
});
$("task-repeat").addEventListener("change", () => {
  $("repeat-days").hidden = !$("task-repeat").checked;
});
$("quick-task-form").addEventListener("submit", async event => {
  event.preventDefault();
  const title = $("task-title").value.trim();
  if (!title) return;
  const estimateMinutes = Math.max(1, Math.min(240, Number($("task-minutes").value) || 15));
  const subject = $("task-subject").value.trim();
  if ($("task-repeat").checked) {
    const weekdays = [...$("repeat-days").querySelectorAll("input:checked")].map(input => Number(input.value));
    if (!weekdays.length) { alert("繰り返す曜日を1つ以上選択してください。"); return; }
    const template = {
      id: uid("habit"), title, subject, estimateMinutes, weekdays,
      enabled: true, createdAt: new Date().toISOString()
    };
    await saveRecord("todoTemplates", template);
    if (weekdays.includes(new Date().getDay())) {
      await saveRecord("todoDaily", {
        id: taskId(today, "habit:" + template.id), date: today,
        templateId: template.id, type: "habit", title, subject,
        estimateMinutes, status: "pending", createdAt: new Date().toISOString()
      });
    }
  } else {
    const task = {
      id: taskId(today, uid("manual")), date: today, type: "manual",
      title, subject, estimateMinutes, status: "pending",
      createdAt: new Date().toISOString()
    };
    await saveRecord("todoDaily", task);
  }
  event.target.reset();
  $("task-minutes").value = 15;
  $("repeat-days").hidden = true;
  $("quick-task-form").hidden = true;
  await loadToday();
});

$("mini-mode-button").addEventListener("click", () => {
  miniMode = !miniMode;
  $("mini-mode-button").textContent = miniMode ? "通常表示に戻す" : "5分だけモード";
  document.querySelector(".focus-card h2").textContent = miniMode
    ? "今日は最低ラインだけでOK。"
    : "やる気が出ない日は、5分だけ。";
  document.querySelector(".focus-card p:not(.eyebrow)").textContent = miniMode
    ? "完璧を目指さず、できることをひとつだけ選ぼう。"
    : "全部終わらせなくても大丈夫。小さく始めることを優先しよう。";
  $("todo-list").classList.toggle("mini-mode", miniMode);
});

loadToday().catch(error => {
  console.error("ToDoを読み込めませんでした。", error);
  $("todo-empty").hidden = false;
  $("todo-empty").textContent = "データを読み込めませんでした。画面を再読み込みしてください。";
});
