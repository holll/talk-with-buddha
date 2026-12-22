// domUtils.js
const COPY_AUTO_HIDE_MS = 3200;
const hideTimers = {};

function hideLater(id) {
  clearTimeout(hideTimers[id]);
  hideTimers[id] = setTimeout(() => {
    $("#" + id).addClass("d-none");
  }, COPY_AUTO_HIDE_MS);
}

export function showError(msg) {
  clearTimeout(hideTimers["error-alert"]);
  $("#error-message").text(msg);
  $("#error-alert").removeClass("d-none");
  $("#copy-alert").addClass("d-none");
}

export function showCopySuccess() {
  $("#copy-message").text("复制成功");
  $("#copy-alert").removeClass("d-none");
  $("#error-alert").addClass("d-none");
  hideLater("copy-alert");
}

function legacyCopy(text) {
  if (typeof document.execCommand !== "function") return false;

  const previousFocus = document.activeElement;
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.setAttribute("aria-hidden", "true");
  textarea.style.cssText = "position:fixed;inset:0 auto auto 0;inline-size:1px;block-size:1px;padding:0;border:0;opacity:0;pointer-events:none";
  document.body.appendChild(textarea);
  textarea.select();

  try {
    return document.execCommand("copy");
  } finally {
    textarea.remove();
    if (previousFocus && typeof previousFocus.focus === "function") {
      previousFocus.focus({ preventScroll: true });
    }
  }
}

export async function copyToClipboard(text) {
  try {
    if (navigator.clipboard && window.isSecureContext && typeof navigator.clipboard.writeText === "function") {
      await navigator.clipboard.writeText(text);
      showCopySuccess();
      return;
    }
  } catch (error) {
    // 某些移动浏览器会拒绝 Clipboard API，继续尝试同步回退路径。
    if (legacyCopy(text)) {
      showCopySuccess();
      return;
    }
    throw error instanceof Error ? error : new Error("复制失败");
  }

  if (legacyCopy(text)) {
    showCopySuccess();
    return;
  }
  throw new Error("当前浏览器不支持复制，请长按结果文本手动复制。");
}

$(document).on("click", "#error-close, #copy-close", function () {
  const alertId = $(this).data("alert");
  clearTimeout(hideTimers[alertId]);
  $("#" + alertId).addClass("d-none");
});
