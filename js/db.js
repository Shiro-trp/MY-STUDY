"use strict";

// ===================================
// MY STUDY データベース
// ===================================

const DB_NAME = "myStudyDB";
const DB_VERSION = 7;

let db = null;

// データベースを開く
function openDatabase() {
  return new Promise((resolve, reject) => {

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    // 初回作成・バージョン更新
    request.onupgradeneeded = event => {
      const database = event.target.result;

      // 教材データ
      if (!database.objectStoreNames.contains("questions")) {
        database.createObjectStore("questions", {
          keyPath: "id"
        });
      }

      // 単語ごとの学習履歴
      if (!database.objectStoreNames.contains("history")) {
        database.createObjectStore("history", {
          keyPath: "id"
        });
      }

      // 学習セッション
      if (!database.objectStoreNames.contains("sessions")) {
      database.createObjectStore("sessions", {
      autoIncrement: true
      });
      }

            // 類義語判定
      if (!database.objectStoreNames.contains("synonyms")) {
        database.createObjectStore("synonyms", {
          keyPath: "id"
        });
      }

      // 教材管理
      if (!database.objectStoreNames.contains("materials")) {
        database.createObjectStore("materials", {
          keyPath: "id"
        });
      }

      // 復習リスト・ブックマーク
      if (!database.objectStoreNames.contains("reviewItems")) {
        database.createObjectStore("reviewItems", {
          keyPath: "id"
        });
      }

      // 問題ごとの反復学習スケジュール
      if (!database.objectStoreNames.contains("reviewSchedules")) {
        database.createObjectStore("reviewSchedules", {
          keyPath: "id"
        });
      }

      // 日付ごとに固定する今日の復習セット
      if (!database.objectStoreNames.contains("dailyReviewSets")) {
        database.createObjectStore("dailyReviewSets", {
          keyPath: "date"
        });
      }

      // 教材IDと元問題IDを組み合わせた新しい問題ストア
      if (!database.objectStoreNames.contains("questionBankV2")) {
        database.createObjectStore("questionBankV2", {
          keyPath: "id"
        });
      }

      // 教材・問題ごとに独立した新しい学習履歴ストア
      if (!database.objectStoreNames.contains("questionProgressV2")) {
        database.createObjectStore("questionProgressV2", {
          keyPath: "id"
        });
      }

      // 保存済みルーティン
      if (!database.objectStoreNames.contains("routines")) {
        database.createObjectStore("routines", { keyPath: "id" });
      }

      // 繰り返し学習習慣のテンプレート
      if (!database.objectStoreNames.contains("todoTemplates")) {
        database.createObjectStore("todoTemplates", { keyPath: "id" });
      }

      // 日付ごとのToDo実行記録
      if (!database.objectStoreNames.contains("todoDaily")) {
        database.createObjectStore("todoDaily", { keyPath: "id" });
      }
    };

    request.onsuccess = event => {
      db = event.target.result;

      db.onversionchange = () => {
        db.close();
        db = null;
      };

      resolve(db);
    };

    request.onerror = () => {
      reject(request.error);
    };
  });
}

// ===================================
// 教材別の問題識別キー（V2）
// ===================================

function createQuestionKey(materialId, sourceId) {
  if (materialId === undefined || materialId === null || String(materialId) === "" ||
      sourceId === undefined || sourceId === null || String(sourceId) === "") {
    throw new Error("教材IDと元問題IDが必要です。");
  }
  return `q:${encodeURIComponent(String(materialId))}:${encodeURIComponent(String(sourceId))}`;
}

function parseQuestionKey(questionKey) {
  if (typeof questionKey !== "string" || !questionKey.startsWith("q:")) return null;
  const parts = questionKey.split(":");
  if (parts.length !== 3) return null;
  try {
    const materialId = decodeURIComponent(parts[1]);
    const sourceId = decodeURIComponent(parts[2]);
    if (!materialId || !sourceId) return null;
    return { materialId, sourceId };
  } catch {
    return null;
  }
}

// ===================================
// データの保存・読み込み
// ===================================

// IndexedDBの処理はリクエスト成功だけでなく、トランザクションのcommit完了を待つ。
// これにより、保存直後の画面遷移・再読み込みで未commitデータを成功扱いするのを防ぐ。
function runStoreRequest(storeName, mode, createRequest) {
  return new Promise((resolve, reject) => {
    let transaction;
    let result;
    let settled = false;

    const fail = error => {
      if (settled) return;
      settled = true;
      reject(error || new Error("データベース操作に失敗しました。"));
    };

    try {
      transaction = db.transaction(storeName, mode);
      transaction.oncomplete = () => {
        if (settled) return;
        settled = true;
        resolve(result);
      };
      transaction.onerror = () => fail(transaction.error);
      transaction.onabort = () => fail(transaction.error || new Error("データベース操作が中止されました。"));

      const request = createRequest(transaction.objectStore(storeName));
      request.onsuccess = () => {
        result = request.result;
      };
      request.onerror = () => {
        // 既定動作でトランザクションをabortさせ、commitされていない処理を成功扱いしない。
        fail(request.error);
      };
    } catch (error) {
      fail(error);
    }
  });
}

// データを保存
function saveRecord(storeName, record) {
  return runStoreRequest(storeName, "readwrite", store => store.put(record));
}

// データをすべて読み込む
function getAllRecords(storeName) {
  return runStoreRequest(storeName, "readonly", store => store.getAll());
}

// IDを指定して読み込む
function getRecord(storeName, id) {
  return runStoreRequest(storeName, "readonly", store => store.get(id));
}

// IDを指定して削除
function deleteRecord(storeName, id) {
  return runStoreRequest(storeName, "readwrite", store => store.delete(id));
}

// 保存データをすべて削除
function clearStore(storeName) {
  return runStoreRequest(storeName, "readwrite", store => store.clear());
}

// ===================================
// 学習セッションの追加
// ===================================

function addSession(session) {
  return runStoreRequest("sessions", "readwrite", store => store.add(session));
}

// ===================================
// バックアップ・復元
// ===================================

// IndexedDBのデータをバックアップ用に取得
async function createDatabaseBackup() {
  await dbReady;

  const storeNames = [
  "questions",
  "history",
  "sessions",
  "synonyms",
  "materials",
  "reviewItems",
  "reviewSchedules",
  "dailyReviewSets",
  "questionBankV2",
  "questionProgressV2",
  "routines",
  "todoTemplates",
  "todoDaily"
];

  const transaction = db.transaction(storeNames, "readonly");
  const transactionComplete = new Promise((resolve, reject) => {
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error || new Error("バックアップ読み込みに失敗しました。"));
    transaction.onabort = () => reject(transaction.error || new Error("バックアップ読み込みが中止されました。"));
  });

  // 通常のデータを取得
  function getAll(storeName) {
    return new Promise((resolve, reject) => {
      const request = transaction
        .objectStore(storeName)
        .getAll();

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  // セッションデータとキーを取得
  function getSessionEntries() {
    return new Promise((resolve, reject) => {
      const store = transaction.objectStore("sessions");

      const valuesRequest = store.getAll();
      const keysRequest = store.getAllKeys();

      Promise.all([
        new Promise((res, rej) => {
          valuesRequest.onsuccess = () => res(valuesRequest.result);
          valuesRequest.onerror = () => rej(valuesRequest.error);
        }),
        new Promise((res, rej) => {
          keysRequest.onsuccess = () => res(keysRequest.result);
          keysRequest.onerror = () => rej(keysRequest.error);
        })
      ]).then(([values, keys]) => {
        resolve(
          values.map((value, index) => ({
            key: keys[index],
            value
          }))
        );
      }).catch(reject);
    });
  }

  const [
  questions,
  history,
  sessions,
  synonyms,
  materials,
  reviewItems,
  reviewSchedules,
  dailyReviewSets,
  questionBankV2,
  questionProgressV2,
  routines,
  todoTemplates,
  todoDaily
] = await Promise.all([
  getAll("questions"),
  getAll("history"),
  getSessionEntries(),
  getAll("synonyms"),
  getAll("materials"),
  getAll("reviewItems"),
  getAll("reviewSchedules"),
  getAll("dailyReviewSets"),
  getAll("questionBankV2"),
  getAll("questionProgressV2"),
  getAll("routines"),
  getAll("todoTemplates"),
  getAll("todoDaily")
]);
  // 各requestの結果だけでなく、readonly transaction全体の完了も確認する。
  await transactionComplete;

  const data = {
    questions,
    history,
    sessions,
    synonyms,
    materials,
    reviewItems,
    reviewSchedules,
    dailyReviewSets,
    questionBankV2,
    questionProgressV2,
    routines,
    todoTemplates,
    todoDaily
  };

  const recordCounts = Object.fromEntries(
    Object.entries(data).map(([name, records]) => [name, records.length])
  );

  return {
    format: "MY-STUDY-BACKUP",
    version: 1,
    createdAt: new Date().toISOString(),
    recordCounts,
    data
  };
}

// バックアップデータを復元
async function restoreDatabaseBackup(backup) {
  await dbReady;

  const storeNames = [
  "questions",
  "history",
  "sessions",
  "synonyms",
  "materials",
  "reviewItems",
  "reviewSchedules",
  "dailyReviewSets",
  "questionBankV2",
  "questionProgressV2",
  "routines",
  "todoTemplates",
  "todoDaily"
];

  // バックアップ形式を確認
  if (
    !backup ||
    backup.format !== "MY-STUDY-BACKUP" ||
    backup.version !== 1 ||
    !backup.data
  ) {
    throw new Error("バックアップファイルの形式が正しくありません。");
  }

  // 各データが配列か確認
  for (const storeName of storeNames) {
  if (["materials", "reviewItems", "reviewSchedules", "dailyReviewSets", "questionBankV2", "questionProgressV2", "routines", "todoTemplates", "todoDaily"].includes(storeName)) {
    backup.data[storeName] ??= [];
  }

  if (!Array.isArray(backup.data[storeName])) {
    throw new Error(
      `${storeName} のデータが正しくありません。`
    );
  }
}

  // 復元前に全レコードの形式・主キー・重複を検証する。
  // 不正データを含むバックアップで既存DBの置換処理を開始しない。
  const keyPathByStore = {
    questions: "id",
    history: "id",
    synonyms: "id",
    materials: "id",
    reviewItems: "id",
    reviewSchedules: "id",
    dailyReviewSets: "date",
    questionBankV2: "id",
    questionProgressV2: "id",
    routines: "id",
    todoTemplates: "id",
    todoDaily: "id"
  };

  for (const [storeName, keyPath] of Object.entries(keyPathByStore)) {
    const seenKeys = new Set();
    for (const record of backup.data[storeName]) {
      if (!record || typeof record !== "object" || Array.isArray(record)) {
        throw new Error(`${storeName} に不正なレコードが含まれています。`);
      }
      const key = record[keyPath];
      if (!((typeof key === "string" && key.length > 0) ||
            (typeof key === "number" && Number.isFinite(key)))) {
        throw new Error(`${storeName} の主キーが正しくありません。`);
      }
      const normalizedKey = `${typeof key}:${String(key)}`;
      if (seenKeys.has(normalizedKey)) {
        throw new Error(`${storeName} に重複した主キーがあります。`);
      }
      seenKeys.add(normalizedKey);
    }
  }

  // セッションのキーと値を確認
  const sessionKeys = new Set();
  for (const entry of backup.data.sessions) {
    const validKey = entry && (
      (typeof entry.key === "number" && Number.isFinite(entry.key)) ||
      (typeof entry.key === "string" && entry.key.length > 0)
    );
    if (!validKey || !entry.value || typeof entry.value !== "object" || Array.isArray(entry.value)) {
      throw new Error("学習セッションのデータが正しくありません。");
    }
    const normalizedKey = `${typeof entry.key}:${String(entry.key)}`;
    if (sessionKeys.has(normalizedKey)) {
      throw new Error("学習セッションに重複したキーがあります。");
    }
    sessionKeys.add(normalizedKey);
  }

  // 全ストアを1つのトランザクションで復元
  const transaction = db.transaction(
    storeNames,
    "readwrite"
  );

  const completion = new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();

    transaction.onerror = () => {
      reject(transaction.error);
    };

    transaction.onabort = () => {
      reject(transaction.error || new Error("復元に失敗しました。"));
    };
  });

  // 既存データを削除してから復元
  try {
    for (const storeName of storeNames) {
      transaction.objectStore(storeName).clear();
    }

    // 問題データ
    for (const record of backup.data.questions) {
      transaction.objectStore("questions").put(record);
    }

    // 学習履歴
    for (const record of backup.data.history) {
      transaction.objectStore("history").put(record);
    }

    // 学習セッション（元のキーを維持）
    for (const entry of backup.data.sessions) {
      transaction.objectStore("sessions").put(
        entry.value,
        entry.key
      );
    }

    // 類義語データ
    for (const record of backup.data.synonyms) {
      transaction.objectStore("synonyms").put(record);
    }

    // 教材情報
    for (const record of backup.data.materials) {
      transaction.objectStore("materials").put(record);
    }

    // 復習リスト
    for (const record of backup.data.reviewItems) {
      transaction.objectStore("reviewItems").put(record);
    }

    // 反復学習スケジュール
    for (const record of backup.data.reviewSchedules) {
      transaction.objectStore("reviewSchedules").put(record);
    }

    // 日付ごとの復習セット
    for (const record of backup.data.dailyReviewSets) {
      transaction.objectStore("dailyReviewSets").put(record);
    }

    // ルーティン・ToDo（旧バックアップでは空配列）
    for (const record of backup.data.routines) transaction.objectStore("routines").put(record);
    for (const record of backup.data.todoTemplates) transaction.objectStore("todoTemplates").put(record);
    for (const record of backup.data.todoDaily) transaction.objectStore("todoDaily").put(record);

    // V2問題データ・学習履歴（旧バックアップでは空配列）
    for (const record of backup.data.questionBankV2) {
      transaction.objectStore("questionBankV2").put(record);
    }
    for (const record of backup.data.questionProgressV2) {
      transaction.objectStore("questionProgressV2").put(record);
    }

  } catch (error) {
    try {
      transaction.abort();
    } catch {
      // 既にabort済みの場合は、その状態を維持する。
    }
    // abort完了を回収し、completion Promiseの未処理rejectionを残さない。
    try {
      await completion;
    } catch {
      // 元のput/clearエラーを呼び出し元へ返す。
    }
    throw error;
  }

  await completion;

  // 復元後に全ストアの件数を照合し、保存漏れを検出する。
  const restoredCounts = {};
  for (const storeName of storeNames) {
    restoredCounts[storeName] = (await getAllRecords(storeName)).length;
    const expectedCount = backup.data[storeName].length;
    if (restoredCounts[storeName] !== expectedCount) {
      throw new Error(
        `${storeName} の復元件数が一致しません（予定 ${expectedCount}件／実際 ${restoredCounts[storeName]}件）。`
      );
    }
  }

  return restoredCounts;
}

// ===================================
// バックアップファイルのダウンロード
// ===================================

async function downloadDatabaseBackup() {
  try {
    // バックアップデータを作成
    const backup = await createDatabaseBackup();

    // JSON形式に変換
    const json = JSON.stringify(backup, null, 2);

    // ダウンロード用ファイルを作成
    const blob = new Blob(
      [json],
      { type: "application/json" }
    );

    // ダウンロードURLを作成
    const url = URL.createObjectURL(blob);

    // ファイル名に日付を付ける
    const date = new Date();
    const dateString = [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, "0"),
      String(date.getDate()).padStart(2, "0")
    ].join("-");

    const fileName = `MY-STUDY-backup-${dateString}.json`;

    // ダウンロードを実行
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;

    document.body.appendChild(link);
    link.click();
    link.remove();

    // URLを解放
    setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1000);

    console.log("バックアップを作成しました。");
    return backup;

  } catch (error) {
    console.error("バックアップに失敗しました。", error);
    throw error;
  }
}

// ===================================
// データベース起動
// ===================================

const dbReady = openDatabase();

dbReady
  .then(() => {
    console.log("MY STUDY データベースの起動に成功しました。");
  })
  .catch(error => {
    console.error("データベースの起動に失敗しました。", error);
  });
