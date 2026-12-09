"use strict";

// ========================================
// 数学表記の表示補助
// 入力・採点用データは変更せず、表示だけを読みやすく整える
// ========================================

function formatMathText(value) {
  const superscript = {
    "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴",
    "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹",
    "-": "⁻", "+": "⁺"
  };

  return String(value ?? "")
    // x^2 / x^{-2} → x² / x⁻²
    .replace(/([a-zA-Z])\^\{?([+-]?\d+)\}?/g, (_, base, power) =>
      base + [...power].map(character => superscript[character] || character).join("")
    )
    // (x+1)^2 → (x+1)²
    .replace(/\(([^()]+)\)\^\{?(\d+)\}?/g, (_, base, power) =>
      "(" + base + ")" + [...power].map(character => superscript[character] || character).join("")
    )
    // sqrt(2) / sqrt2 → √(2) / √2
    .replace(/sqrt\(([^()]+)\)/gi, "√($1)")
    .replace(/sqrt(\d+)/gi, "√$1")
    // 二重符号を整理（x--2 → x + 2、x + -2 → x − 2）
    .replace(/\s*[+＋]\s*-\s*(?=\d)/g, " − ")
    .replace(/\s*[−-]\s*-\s*(?=\d)/g, " + ")
    // 記号を一般的な数学表記へ
    .replace(/<=/g, "≤")
    .replace(/>=/g, "≥")
    .replace(/!=/g, "≠")
    .replace(/\*/g, "×")
    // 分数を見やすい斜線で表示（採点データは変更しない）
    .replace(/(\d+)\/(\d+)/g, "$1⁄$2");
}

function setMathText(element, value) {
  if (!element) return;
  element.textContent = formatMathText(value);
}
