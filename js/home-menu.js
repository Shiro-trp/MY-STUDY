"use strict";

(() => {
  const menu = document.getElementById("home-menu");
  const toggle = document.getElementById("menu-toggle");
  const settingsButton = document.getElementById("settings-button");

  if (!menu || !toggle) return;

  function setMenuOpen(open) {
    const shouldOpen = Boolean(open);
    menu.hidden = !shouldOpen;
    toggle.setAttribute("aria-expanded", String(shouldOpen));
    toggle.setAttribute("aria-label", shouldOpen ? "メニューを閉じる" : "メニューを開く");
  }

  toggle.addEventListener("click", event => {
    event.preventDefault();
    event.stopPropagation();
    setMenuOpen(menu.hidden);
  });

  menu.addEventListener("click", event => {
    if (event.target.closest("a")) setMenuOpen(false);
  });

  document.addEventListener("click", event => {
    if (!menu.hidden && !menu.contains(event.target) && !toggle.contains(event.target)) {
      setMenuOpen(false);
    }
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !menu.hidden) {
      setMenuOpen(false);
      toggle.focus();
    }
  });

  if (settingsButton) {
    settingsButton.addEventListener("click", () => setMenuOpen(false));
  }

  setMenuOpen(false);
})();
