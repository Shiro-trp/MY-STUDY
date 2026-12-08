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
    setReviewButtonState(button, Boolean(saved));
  } catch (error) {
    console.error("ブックマーク状態を確認できませんでした。", error);
  } finally {
    button.disabled = false;
  }

  button.onclick = async () => {
    button.disabled = true;

    try {
      const saved = await getReviewItem(item.id);

      if (saved) {
        await removeReviewItem(item.id);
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
