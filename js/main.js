import { encrypt as doEncrypt, decrypt as doDecrypt } from "./cryptoUtils.js";
import { showError, copyToClipboard } from "./domUtils.js";

const AUTO_PROCESS_DELAY_MS = 180;
let autoProcessTimer;
let pasteRequestId = 0;

function invalidatePasteRequest() {
  pasteRequestId += 1;
}

function clearResult() {
  $("#text-encryped").val("");
  $("#result-status").text("");
}

function clearStatus() {
  $("#error-alert, #copy-alert").addClass("d-none");
}

function announceResult(message) {
  $("#result-status").text(message);
}

function handleEncrypt() {
  invalidatePasteRequest();
  clearTimeout(autoProcessTimer);
  const msg = String($("#text-decryped").val() || "");
  const key = String($("#text-key").val() || "");
  clearResult();
  if (!msg.trim()) {
    return showError("无言者，纵真神再临，亦不可渡。（请输入待加密的明文）");
  }
  try {
    const result = doEncrypt(msg, key);
    $("#text-encryped").val(result);
    clearStatus();
    announceResult("加密完成");
  } catch (err) {
    showError("加密失败：" + (err.message || "未知错误"));
  }
}

function handleDecrypt() {
  invalidatePasteRequest();
  clearTimeout(autoProcessTimer);
  const msg = String($("#text-decryped").val() || "");
  const key = String($("#text-key").val() || "");
  const normalizedMsg = msg.trim();
  clearResult();
  if (!normalizedMsg) {
    return showError("无言者，纵真神再临，亦不可渡。（请输入待解密的密文）");
  }
  try {
    const result = doDecrypt(normalizedMsg, key);
    $("#text-encryped").val(result);
    clearStatus();
    announceResult("解密完成");
  } catch (err) {
    showError("施主可曾记得此为何高僧所言？（佛语有误或密钥错误）");
  }
}

function processAutomatically(text) {
  clearTimeout(autoProcessTimer);
  if (!$("#auto-process").is(":checked") || !String(text).trim()) return;

  autoProcessTimer = setTimeout(() => {
    if (String(text).trim().startsWith("佛又曰：")) handleDecrypt();
    else handleEncrypt();
  }, AUTO_PROCESS_DELAY_MS);
}

function handlePaste() {
  const requestId = pasteRequestId + 1;
  pasteRequestId = requestId;
  clearTimeout(autoProcessTimer);
  if (!navigator.clipboard || !window.isSecureContext || typeof navigator.clipboard.readText !== "function") {
    return showError("当前页面不是 HTTPS，浏览器禁止读取剪贴板，请长按输入框手动粘贴。");
  }

  const isAutoEnabled = $("#auto-process").is(":checked");
  navigator.clipboard.readText().then(text => {
    if (requestId !== pasteRequestId) return;
    if (!String(text).trim()) {
      showError("剪贴板中无内容，无法粘贴。");
      return;
    }

    // 只有读取成功且内容非空后才替换输入，避免权限拒绝导致用户原文丢失。
    $("#text-decryped").val(text);
    clearResult();
    clearStatus();
    if (isAutoEnabled) processAutomatically(text);
    $("#text-decryped").blur();
  }).catch(err => {
    if (requestId === pasteRequestId) {
      showError("无法读取剪贴板内容：" + (err.message || "请长按输入框手动粘贴。"));
    }
  });
}

function handleCopy() {
  const text = String($("#text-encryped").val() || "");
  if (!text) return showError("佛的答案尚是空白，暂无可复制的内容。");
  copyToClipboard(text).catch(err => showError("复制失败：" + (err.message || "请长按结果文本手动复制。")));
}

function handleClean() {
  invalidatePasteRequest();
  clearTimeout(autoProcessTimer);
  $("#text-decryped").val("");
  clearResult();
  clearStatus();
  // 移动端点「清空」不该把键盘顶出来，只在有精确指针（鼠标/触控板）时聚焦。
  if (window.matchMedia && window.matchMedia("(pointer: fine)").matches) $("#text-decryped").focus();
}

$("#btn-encrypt").on("click", handleEncrypt);
$("#btn-decrypt").on("click", handleDecrypt);
$("#btn-copy").on("click", handleCopy);
$("#btn-clean").on("click", handleClean);
$("#btn-paste").on("click", handlePaste);
$("#text-decryped").on("input", function () {
  invalidatePasteRequest();
  clearTimeout(autoProcessTimer);
  clearResult();
  processAutomatically($(this).val());
});
$("#text-key").on("input", function () {
  invalidatePasteRequest();
  clearTimeout(autoProcessTimer);
  clearResult();
});
$("#auto-process").on("change", function () {
  clearTimeout(autoProcessTimer);
  if (this.checked) processAutomatically($("#text-decryped").val());
});
