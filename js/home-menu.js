"use strict";

(() => {
  const menu = document.getElementById("home-menu");
  const toggle = document.getElementById("menu-toggle");
  const settingsButton = document.getElementById("settings-button");
  const settingsView = document.getElementById("settings-view");

  if (!menu || !toggle) return;

  function setMenuOpen(open) {
    menu.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "メニューを閉じる" : "メニューを開く");
  }

  toggle.addEventListener("click", () => {
    setMenuOpen(menu.hidden);
  });

  // メニューから移動したら折りたたむ。
  menu.addEventListener("click", event => {
    if (event.target.closest("a")) setMenuOpen(false);
  });

  // 設定画面との切り替え後は、メニューを閉じた状態に戻す。
  if (settingsButton) {
    settingsButton.addEventListener("click", () => {
      setMenuOpen(false);
    });
  }

  setMenuOpen(false);
})();
