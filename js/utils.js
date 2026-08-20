/* 공통 유틸리티 */

function esc(s) {
  if (s === null || s === undefined) return "";
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function fmtNum(n) { return (n === null || n === undefined || n === "" || isNaN(n)) ? "-" : Number(n).toLocaleString("ko-KR"); }
function fmtPrice(n) { return (n === null || n === undefined || n === "" || isNaN(n)) ? "-" : Number(n).toLocaleString("ko-KR") + "원"; }
function today() { return new Date().toISOString().slice(0, 10); }
function nowIso() { return new Date().toISOString(); }
function monthsAgo(dateStr, months) {
  if (!dateStr) return false;
  const d = new Date(dateStr);
  const cutoff = new Date();
  cutoff.setMonth(cutoff.getMonth() - months);
  return d >= cutoff;
}
function priceBand(price) {
  const p = Number(price);
  if (!p || isNaN(p)) return "미입력";
  if (p < 3000) return "3천원 미만";
  if (p < 5000) return "3~5천원";
  if (p < 7000) return "5~7천원";
  if (p < 10000) return "7천~1만원";
  return "1만원 이상";
}
const PRICE_BANDS = ["3천원 미만", "3~5천원", "5~7천원", "7천~1만원", "1만원 이상", "미입력"];

function verifyBadge(status) {
  const cls = "verify-" + String(status || "미확인").replace(/[\s·]/g, "");
  return `<span class="badge ${cls}">${esc(status || "미확인")}</span>`;
}
function sampleBadge(obj) {
  return obj && obj.isSample ? ' <span class="badge sample">샘플</span>' : "";
}
function onSaleBadge(v) {
  if (v === "판매중") return '<span class="badge ok">판매중</span>';
  if (v === "판매종료") return '<span class="badge gray">판매종료</span>';
  return '<span class="badge danger">미확인</span>';
}

/* ---------- 토스트 ---------- */
function toast(msg, isError = false) {
  const root = document.getElementById("toast-root");
  const el = document.createElement("div");
  el.className = "toast" + (isError ? " error" : "");
  el.textContent = msg;
  root.appendChild(el);
  setTimeout(() => el.remove(), 3500);
}

/* ---------- 모달 ---------- */
function openModal(title, bodyHtml, footHtml, opts = {}) {
  const root = document.getElementById("modal-root");
  root.innerHTML = `
    <div class="modal-backdrop" id="modal-backdrop">
      <div class="modal ${opts.small ? "small" : ""}">
        <div class="modal-head">
          <h2>${esc(title)}</h2>
          <button class="modal-close" onclick="closeModal()">×</button>
        </div>
        <div class="modal-body">${bodyHtml}</div>
        ${footHtml ? `<div class="modal-foot">${footHtml}</div>` : ""}
      </div>
    </div>`;
  root.querySelector("#modal-backdrop").addEventListener("mousedown", (e) => {
    if (e.target.id === "modal-backdrop" && !opts.noBackdropClose) closeModal();
  });
}
function closeModal() { document.getElementById("modal-root").innerHTML = ""; }

async function confirmDialog(msg) {
  return new Promise((resolve) => {
    openModal("확인", `<p>${esc(msg)}</p>`,
      `<button class="btn secondary" id="cf-no">취소</button><button class="btn danger" id="cf-yes">확인</button>`,
      { small: true, noBackdropClose: true });
    document.getElementById("cf-yes").onclick = () => { closeModal(); resolve(true); };
    document.getElementById("cf-no").onclick = () => { closeModal(); resolve(false); };
  });
}

/* ---------- 폼 빌더 ---------- */
function fText(id, label, value = "", opts = {}) {
  return `<div class="field ${opts.full ? "full" : ""}">
    <label for="${id}">${esc(label)}${opts.req ? ' <span class="req">*</span>' : ""}</label>
    <input type="${opts.type || "text"}" id="${id}" value="${esc(value)}" ${opts.placeholder ? `placeholder="${esc(opts.placeholder)}"` : ""}>
    ${opts.hint ? `<div class="hint">${esc(opts.hint)}</div>` : ""}
  </div>`;
}
function fArea(id, label, value = "", opts = {}) {
  return `<div class="field ${opts.full !== false ? "full" : ""}">
    <label for="${id}">${esc(label)}</label>
    <textarea id="${id}" ${opts.placeholder ? `placeholder="${esc(opts.placeholder)}"` : ""}>${esc(value)}</textarea>
    ${opts.hint ? `<div class="hint">${esc(opts.hint)}</div>` : ""}
  </div>`;
}
function fSelect(id, label, options, value = "", opts = {}) {
  const optHtml = (opts.allowEmpty !== false ? `<option value="">${opts.emptyLabel || "- 선택 -"}</option>` : "") +
    options.map(o => `<option value="${esc(o)}" ${o === value ? "selected" : ""}>${esc(o)}</option>`).join("");
  return `<div class="field ${opts.full ? "full" : ""}">
    <label for="${id}">${esc(label)}${opts.req ? ' <span class="req">*</span>' : ""}</label>
    <select id="${id}">${optHtml}</select>
    ${opts.hint ? `<div class="hint">${esc(opts.hint)}</div>` : ""}
  </div>`;
}
function fCheck(id, label, checked = false) {
  return `<div class="field"><label style="display:flex;align-items:center;gap:6px;margin-top:18px;cursor:pointer">
    <input type="checkbox" id="${id}" ${checked ? "checked" : ""}> ${esc(label)}</label></div>`;
}
function gv(id) { const el = document.getElementById(id); return el ? el.value.trim() : ""; }
function gvNum(id) { const v = gv(id); return v === "" ? null : Number(v); }
function gvChk(id) { const el = document.getElementById(id); return el ? el.checked : false; }

/* ---------- CSV ---------- */
function csvParse(text) {
  // BOM 제거
  text = text.replace(/^﻿/, "");
  const rows = [];
  let row = [], cur = "", inQ = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQ) {
      if (c === '"') {
        if (text[i + 1] === '"') { cur += '"'; i++; }
        else inQ = false;
      } else cur += c;
    } else {
      if (c === '"') inQ = true;
      else if (c === ",") { row.push(cur); cur = ""; }
      else if (c === "\n" || c === "\r") {
        if (c === "\r" && text[i + 1] === "\n") i++;
        row.push(cur); cur = "";
        if (row.length > 1 || row[0] !== "") rows.push(row);
        row = [];
      } else cur += c;
    }
  }
  if (cur !== "" || row.length) { row.push(cur); if (row.length > 1 || row[0] !== "") rows.push(row); }
  return rows;
}
function csvStringify(rows) {
  return rows.map(r => r.map(v => {
    v = (v === null || v === undefined) ? "" : String(v);
    return /[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
  }).join(",")).join("\r\n");
}
function downloadFile(filename, content, mime = "text/plain") {
  const bom = mime.includes("csv") ? "﻿" : "";
  const blob = new Blob([bom + content], { type: mime + ";charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}

/* ---------- 집계 헬퍼 ---------- */
function countBy(arr, keyFn) {
  const m = {};
  arr.forEach(x => {
    const k = keyFn(x) || "미입력";
    m[k] = (m[k] || 0) + 1;
  });
  return m;
}
function sortedEntries(obj, limit) {
  const e = Object.entries(obj).sort((a, b) => b[1] - a[1]);
  return limit ? e.slice(0, limit) : e;
}
function barList(entries, total, colorClass = "") {
  if (!entries.length) return '<div class="muted">데이터 없음</div>';
  const max = Math.max(...entries.map(e => e[1]));
  return `<div class="bar-list">` + entries.map(([name, cnt]) => `
    <div class="bar-item">
      <div class="bar-name" title="${esc(name)}">${esc(name)}</div>
      <div class="bar-track"><div class="bar-fill ${colorClass}" style="width:${Math.round(cnt / max * 100)}%"></div></div>
      <div class="bar-val">${cnt}${total ? ` (${Math.round(cnt / total * 100)}%)` : ""}</div>
    </div>`).join("") + `</div>`;
}

/* 제품 대표 이미지 썸네일 HTML (이미지 미확보 표시 포함) */
function productThumbHtml(imgRec) {
  if (!imgRec) return `<div class="product-thumb-none">이미지<br>미확보</div>`;
  const src = imgRec.dataUrl || imgRec.imageUrl;
  if (!src) return `<div class="product-thumb-none">이미지<br>미확보</div>`;
  return `<img class="product-thumb" src="${esc(src)}" alt="" onerror="this.outerHTML='<div class=&quot;product-thumb-none&quot;>이미지<br>로드 실패</div>'">`;
}
