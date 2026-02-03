import { initHazards, getSelectedHazards, buildHazardAcknowledge } from "./hazards.js";
import { loadPrefs, savePrefs } from "./storage.js";
import { validateAll } from "./validate.js";
import { initPwaStatus } from "./pwa.js";
import { exportPrint, exportPng, notifyUser } from "./export.js";

const form = document.getElementById("ky-form");
const stepStatus = document.getElementById("step-status");
const stepLinks = [...document.querySelectorAll(".step-link")];
const panels = [...document.querySelectorAll(".step-panel")];

const toStep2Btn = document.getElementById("to-step2");
const toStep3Btn = document.getElementById("to-step3");
const backToStep1Btn = document.getElementById("back-to-step1");
const backToStep2Btn = document.getElementById("back-to-step2");
const printBtn = document.getElementById("print-button");
const pngBtn = document.getElementById("png-button");
const resetAllBtn = document.getElementById("reset-all");
const errorSummary = document.getElementById("step1-error-summary");
const errorSummaryTitle = document.getElementById("error-summary-title");
const errorSummaryList = document.getElementById("error-summary-list");
const scrollToFirstErrorBtn = document.getElementById("scroll-to-first-error");
const showErrorsBtn = document.getElementById("show-errors");
const addWorkRowBtn = document.getElementById("add-work-row");
const addSignRowBtn = document.getElementById("add-sign-row");

const hazardList = document.getElementById("hazard-list");
const hazardAck = document.getElementById("hazard-acknowledge");
const hazardOtherInput = document.getElementById("hazard-other");
const hazardCounter = document.getElementById("hazard-counter");
const weatherOtherInput = document.getElementById("weather-other");
const weatherCounter = document.getElementById("weather-counter");

const precheckOtherText = document.getElementById("precheck-other-text");
const precheckOtherWrap = document.querySelector("[data-precheck-other]");
const precheckOtherLabel = document.getElementById("precheck-other-label");
const printPrecheckOtherLabel = document.getElementById("print-precheck-other-label");
const leaderSignLast = document.getElementById("sign-leader-last");
const leaderSignFirst = document.getElementById("sign-leader-first");

const state = {
  selectedHazards: [],
  acknowledged: {},
  ackComplete: false,
  currentStep: 1,
  reachedStep: 1,
};

let step1Result = { ok: false, errors: [] };
let showStep1Errors = false;
let validationWarned = false;

const clearValidationUI = () => {
  form.querySelectorAll(".is-invalid").forEach((el) => {
    el.classList.remove("is-invalid");
    el.removeAttribute("aria-invalid");
  });
  form.querySelectorAll(".field-error").forEach((el) => {
    el.textContent = "";
  });
};

const markInvalid = (el) => {
  if (!el) return;
  el.classList.add("is-invalid");
  el.setAttribute("aria-invalid", "true");
  if (!el.matches("input, textarea, select") || el.matches(".field, fieldset.field")) {
    el.querySelectorAll("input, textarea, select").forEach((input) => {
      input.classList.add("is-invalid");
      input.setAttribute("aria-invalid", "true");
    });
  }
};

const updateErrorSummary = (errors) => {
  if (!errorSummary || !errorSummaryTitle || !errorSummaryList) return;
  const messages = [];
  const seen = new Set();
  let firstSelector = null;

  errors.forEach((error) => {
    const message = error.message || error.key;
    if (message && !seen.has(message)) {
      seen.add(message);
      messages.push({ message, selector: error.selector });
    }
    if (!firstSelector && error.selector) {
      firstSelector = error.selector;
    }
  });

  if (!messages.length) {
    errorSummary.hidden = true;
    errorSummaryList.innerHTML = "";
    if (scrollToFirstErrorBtn) scrollToFirstErrorBtn.hidden = true;
    return;
  }

  errorSummary.hidden = false;
  errorSummaryTitle.textContent = `未入力: ${messages.length}件`;
  errorSummaryList.innerHTML = "";
  messages.forEach((item) => {
    const li = document.createElement("li");
    li.textContent = item.message;
    errorSummaryList.appendChild(li);
  });

  if (scrollToFirstErrorBtn) {
    scrollToFirstErrorBtn.hidden = !firstSelector;
    scrollToFirstErrorBtn.onclick = () => {
      if (!firstSelector) return;
      const target = document.querySelector(firstSelector);
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "center" });
        target.focus?.();
      }
    };
  }
};

const applyValidationResult = (result) => {
  clearValidationUI();
  const errors = result?.errors || [];
  const firstMessageByKey = new Map();

  errors.forEach((error) => {
    if (error.selector) {
      const elements = document.querySelectorAll(error.selector);
      elements.forEach(markInvalid);
    }
    if (error.key && error.message && !firstMessageByKey.has(error.key)) {
      firstMessageByKey.set(error.key, error.message);
    }
  });

  firstMessageByKey.forEach((message, key) => {
    const errorEl = form.querySelector(`[data-error-for="${key}"]`);
    if (errorEl) errorEl.textContent = message;
  });

  updateErrorSummary(errors);
};

const getStep1Result = () => {
  if (typeof validateAll !== "function") {
    if (!validationWarned) {
      notifyUser("validationが動いていない可能性があります。", "warn");
      console.warn("validateAll is not available.");
      validationWarned = true;
    }
    step1Result = {
      ok: false,
      errors: [{ key: "validation", message: "validationが動いていない可能性があります。", selector: null }],
    };
    return step1Result;
  }
  step1Result = validateAll(form, { includeAck: false, ackComplete: state.ackComplete });
  return step1Result;
};

const canProceedStep1 = () => getStep1Result().ok;

const getAllResult = () => {
  if (typeof validateAll !== "function") {
    return { ok: false, errors: [{ key: "validation", message: "validationが動いていない可能性があります。", selector: null }] };
  }
  return validateAll(form, { includeAck: true, ackComplete: state.ackComplete });
};

const scrollToFirstError = (errors) => {
  const first = errors.find((error) => error.selector);
  if (!first) return;
  const target = document.querySelector(first.selector);
  if (target) {
    target.scrollIntoView({ behavior: "smooth", block: "center" });
    target.focus?.();
  }
};

const showErrorsStep1 = () => {
  showStep1Errors = true;
  const result = getStep1Result();
  applyValidationResult(result);
  scrollToFirstError(result.errors || []);
  return result.errors || [];
};

const hideErrorsStep1 = () => {
  showStep1Errors = false;
  clearValidationUI();
  updateErrorSummary([]);
};

const showToast = (message, type = "warn") => {
  notifyUser(message, type);
};

const getGateState = () => {
  const step1Valid = step1Result.ok;
  const step2Ready = step1Valid;
  const step3Ready = step1Valid && state.ackComplete;
  return {
    step1Valid,
    step2Ready,
    step3Ready,
    step2Allowed: state.reachedStep >= 2 && step2Ready,
    step3Allowed: state.reachedStep >= 3 && step3Ready,
  };
};

const canAccessStep = (step, gates = getGateState()) => {
  if (step === 1) return true;
  if (step === 2) return gates.step2Allowed;
  if (step === 3) return gates.step3Allowed;
  return false;
};

const getMaxAccessibleStep = (gates = getGateState()) => {
  if (gates.step3Allowed) return 3;
  if (gates.step2Allowed) return 2;
  return 1;
};

const updateStepNav = (gates = getGateState()) => {
  stepLinks.forEach((link) => {
    const step = Number(link.dataset.step);
    const allowed = canAccessStep(step, gates);
    link.classList.toggle("disabled", !allowed);
    link.setAttribute("aria-disabled", allowed ? "false" : "true");
    link.setAttribute("aria-selected", Number(link.dataset.step) === state.currentStep ? "true" : "false");
    link.tabIndex = allowed ? 0 : -1;
    link.hidden = !allowed;
  });
};

const updateGates = () => {
  const result = getStep1Result();
  if (showStep1Errors) {
    applyValidationResult(result);
  } else {
    clearValidationUI();
    updateErrorSummary([]);
  }
  const gates = getGateState();
  toStep2Btn.disabled = !gates.step2Ready;
  toStep3Btn.disabled = !gates.step3Ready;
  updateStepNav(gates);
  if (state.currentStep === 3) {
    updateStep3Actions();
  }
};

const clearPreview = () => {
  const clearText = (id) => {
    const el = document.getElementById(id);
    if (el) el.textContent = "";
  };
  const clearHtml = (selector) => {
    const el = document.querySelector(selector);
    if (el) el.innerHTML = "";
  };

  const canvas = document.getElementById("preview-canvas");
  if (canvas) {
    canvas.width = 0;
    canvas.height = 0;
    canvas.style.width = "0px";
    canvas.style.height = "0px";
    delete canvas.dataset.rendered;
    delete canvas.dataset.baseWidth;
    delete canvas.dataset.baseHeight;
  }

  clearText("print-date");
  clearText("print-weather");
  clearText("print-leader");
  clearText("print-site");
  clearText("print-summary");
  clearText("print-precheck1");
  clearText("print-precheck2");
  clearText("print-precheck3");
  clearText("print-precheck-other");
  clearText("print-precheck-other-text");
  if (printPrecheckOtherLabel) printPrecheckOtherLabel.textContent = "ほか";
  clearText("print-precheck-comment");
  clearText("print-worker-count");

  const hazardsWrap = document.getElementById("print-hazards");
  if (hazardsWrap) hazardsWrap.innerHTML = "";

  clearHtml("#print-plan-table tbody");
  clearHtml("#print-risk-table tbody");

  const signList = document.getElementById("print-sign-list");
  if (signList) signList.innerHTML = "";

  const otherRow = document.getElementById("print-precheck-other-row");
  if (otherRow) otherRow.style.display = "none";
};

const setStep = (step) => {
  panels.forEach((panel) => {
    panel.hidden = panel.dataset.step !== String(step);
  });
  stepLinks.forEach((link) => {
    const isActive = Number(link.dataset.step) === step;
    link.classList.toggle("active", isActive);
    link.setAttribute("aria-selected", isActive ? "true" : "false");
  });
  stepStatus.textContent = `Step ${step} / 3`;
  state.currentStep = step;
  if (step !== 3) {
    clearPreview();
  }
};

const getStepFromHash = () => {
  const hash = window.location.hash.replace("#", "");
  const step = Number(hash.replace("step", ""));
  return [1, 2, 3].includes(step) ? step : 1;
};

const setHashStep = (step, options = {}) => {
  const hash = `#step${step}`;
  if (options.replace) {
    history.replaceState(null, "", hash);
  } else {
    window.location.hash = `step${step}`;
  }
};

const updateWeatherOther = () => {
  const weather = form.querySelector('input[name="weather"]:checked');
  const isOther = weather && weather.value === "その他";
  weatherOtherInput.disabled = !isOther;
  if (!isOther) {
    weatherOtherInput.value = "";
    weatherCounter.textContent = "0/12";
  }
};

const updateHazardOther = () => {
  const otherChecked = hazardList.querySelector('input[value="other"]')?.checked;
  hazardOtherInput.disabled = !otherChecked;
  if (!otherChecked) {
    hazardOtherInput.value = "";
    hazardCounter.textContent = "0/20";
  }
};

const updateCounters = () => {
  weatherCounter.textContent = `${weatherOtherInput.value.length}/12`;
  hazardCounter.textContent = `${hazardOtherInput.value.length}/20`;
};

const getSignRow = (index) => form.querySelector(`.sign-row[data-sign-row="${index}"]`);

const isSignRowComplete = (index) => {
  const last = form[`signLast${index}`]?.value.trim();
  const first = form[`signFirst${index}`]?.value.trim();
  return Boolean(last && first);
};

const setSignRowVisible = (rowEl, visible) => {
  if (!rowEl) return;
  rowEl.hidden = !visible;
  rowEl.querySelectorAll("input").forEach((el) => {
    const isLeader = el.id === "sign-leader-last" || el.id === "sign-leader-first";
    if (isLeader) return;
    el.disabled = !visible;
    if (!visible) el.value = "";
  });
};

const getLastVisibleSignRowIndex = () => {
  for (let i = 6; i >= 1; i -= 1) {
    const rowEl = getSignRow(i);
    if (rowEl && !rowEl.hidden) return i;
  }
  return 0;
};

const updateSignAddButton = () => {
  if (!addSignRowBtn) return;
  const lastVisible = getLastVisibleSignRowIndex();
  if (!lastVisible) {
    addSignRowBtn.hidden = true;
    addSignRowBtn.disabled = true;
    return;
  }
  const nextIndex = lastVisible + 1;
  const nextRow = getSignRow(nextIndex);
  const canAdd = nextRow && nextRow.hidden && isSignRowComplete(lastVisible);
  addSignRowBtn.hidden = !canAdd;
  addSignRowBtn.disabled = !canAdd;
};

const resetSignRows = () => {
  for (let i = 1; i <= 6; i += 1) {
    const rowEl = getSignRow(i);
    if (!rowEl) continue;
    setSignRowVisible(rowEl, i === 1);
  }
  updateSignAddButton();
};

const syncLeaderSign = () => {
  if (!leaderSignLast || !leaderSignFirst) return;
  leaderSignLast.value = form.leaderLast.value.trim();
  leaderSignFirst.value = form.leaderFirst.value.trim();
  updateSignAddButton();
};

const getWorkRow = (index) =>
  form.querySelector(`.table-row[data-work-row="${index}"]`) ||
  form.querySelector(`.table-row[data-row="${index}"]`);

const isWorkRowComplete = (index) => {
  const work = form[`workPlan${index}`]?.value.trim();
  const place = form[`place${index}`]?.value.trim();
  const ownerLast = form[`ownerLast${index}`]?.value.trim();
  const ownerFirst = form[`ownerFirst${index}`]?.value.trim();
  return Boolean(work && place && ownerLast && ownerFirst);
};

const setWorkRowVisible = (rowEl, visible) => {
  if (!rowEl) return;
  rowEl.hidden = !visible;
  rowEl.querySelectorAll("input, textarea, select").forEach((el) => {
    el.disabled = !visible;
    if (!visible) el.value = "";
  });
};

const getLastVisibleWorkRowIndex = () => {
  for (let i = 5; i >= 1; i -= 1) {
    const rowEl = getWorkRow(i);
    if (rowEl && !rowEl.hidden) return i;
  }
  return 0;
};

const updateWorkAddButton = () => {
  if (!addWorkRowBtn) return;
  const lastVisible = getLastVisibleWorkRowIndex();
  if (!lastVisible) {
    addWorkRowBtn.hidden = true;
    addWorkRowBtn.disabled = true;
    return;
  }
  const nextIndex = lastVisible + 1;
  const nextRow = getWorkRow(nextIndex);
  const canAdd = nextRow && nextRow.hidden && isWorkRowComplete(lastVisible);
  addWorkRowBtn.hidden = !canAdd;
  addWorkRowBtn.disabled = !canAdd;
};

const resetWorkRows = () => {
  for (let i = 1; i <= 5; i += 1) {
    const rowEl = getWorkRow(i);
    if (!rowEl) continue;
    setWorkRowVisible(rowEl, i === 1);
  }
  updateWorkAddButton();
};

const ensureInitialRows = () => {
  syncLeaderSign();
  resetWorkRows();
  resetSignRows();
};

const riskScore = (possibility, severity) => {
  const p = Number(possibility);
  const s = Number(severity);
  if (!p || !s) return "";
  if (s === 3 && p >= 2) return "大";
  if (s === 3 && p === 1) return "中";
  if (s === 2 && p === 3) return "大";
  if (s === 2 && p === 2) return "中";
  if (s === 2 && p === 1) return "小";
  if (s === 1 && p === 3) return "中";
  return "小";
};

const updateRiskScores = () => {
  for (let i = 1; i <= 3; i += 1) {
    const p = form.querySelector(`[name="riskPossibility${i}"]`);
    const s = form.querySelector(`[name="riskSeverity${i}"]`);
    const out = form.querySelector(`[name="riskScore${i}"]`);
    if (!p || !s || !out) continue;
    out.value = riskScore(p.value, s.value);
  }
};

const updatePrecheckOther = () => {
  const otherText = precheckOtherText.value.trim();
  const hasText = Boolean(otherText);
  const label = otherText || "ほか";
  precheckOtherWrap.style.display = hasText ? "flex" : "none";
  const checkbox = precheckOtherWrap.querySelector("input[type=\"checkbox\"]");
  if (!hasText && checkbox) checkbox.checked = false;
  if (precheckOtherLabel) precheckOtherLabel.textContent = label;
};

const formatDate = (date) => {
  const dayNames = ["日", "月", "火", "水", "木", "金", "土"];
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  const d = date.getDate();
  const w = dayNames[date.getDay()];
  return `${y}年${m}月${d}日（${w}）曜日`;
};

const syncAckState = () => {
  state.ackComplete = state.selectedHazards.length > 0 &&
    state.selectedHazards.every((h) => state.acknowledged[h.id]);

  updateGates();
};

const buildAcknowledge = () => {
  state.selectedHazards = getSelectedHazards(hazardList, hazardOtherInput.value.trim());
  state.acknowledged = buildHazardAcknowledge(hazardAck, state.selectedHazards, () => {
    syncAckState();
  });
  syncAckState();
};

const updatePreview = () => {
  document.getElementById("print-date").textContent = formatDate(new Date());
  const weather = form.querySelector('input[name="weather"]:checked');
  const weatherText = weather?.value === "その他"
    ? `その他（${weatherOtherInput.value.trim()}）`
    : weather?.value || "";
  document.getElementById("print-weather").textContent = weatherText;

  const leader = `${form.leaderLast.value} ${form.leaderFirst.value}`.trim();
  document.getElementById("print-leader").textContent = leader;
  document.getElementById("print-site").textContent = form.site.value.trim();
  document.getElementById("print-summary").textContent = form.summary.value.trim();

  const planBody = document.querySelector("#print-plan-table tbody");
  planBody.innerHTML = "";
  for (let i = 1; i <= 5; i += 1) {
    const work = form[`workPlan${i}`].value.trim();
    if (!work) continue;
    const place = form[`place${i}`].value.trim();
    const owner = `${form[`ownerLast${i}`].value.trim()} ${form[`ownerFirst${i}`].value.trim()}`.trim();
    const row = document.createElement("tr");
    row.innerHTML = `<td>${work}</td><td>${place}</td><td>${owner}</td>`;
    planBody.appendChild(row);
  }

  const hazardsWrap = document.getElementById("print-hazards");
  hazardsWrap.innerHTML = "";
  state.selectedHazards.forEach((haz) => {
    const tag = document.createElement("span");
    tag.textContent = haz.label;
    hazardsWrap.appendChild(tag);
  });

  const riskBody = document.querySelector("#print-risk-table tbody");
  riskBody.innerHTML = "";
  for (let i = 1; i <= 3; i += 1) {
    const hazard = form[`riskHazard${i}`].value.trim();
    const p = form[`riskPossibility${i}`].value;
    const s = form[`riskSeverity${i}`].value;
    const score = form[`riskScore${i}`].value;
    const action = form[`riskAction${i}`].value.trim();
    const row = document.createElement("tr");
    const scoreHtml = score ? `<span class="risk-level">${score}</span>` : "";
    row.innerHTML = `<td>${hazard}</td><td>${p}</td><td>${s}</td><td>${scoreHtml}</td><td>${action}</td>`;
    riskBody.appendChild(row);
  }

  const yoshiHtml = (checked) => (checked ? '<span class="yoshi">ヨシ！</span>' : "未");
  document.getElementById("print-precheck1").innerHTML = yoshiHtml(form.precheck1.checked);
  document.getElementById("print-precheck2").innerHTML = yoshiHtml(form.precheck2.checked);
  document.getElementById("print-precheck3").innerHTML = yoshiHtml(form.precheck3.checked);

  const otherRow = document.getElementById("print-precheck-other-row");
  const otherText = precheckOtherText.value.trim();
  if (otherText) {
    otherRow.style.display = "block";
    if (printPrecheckOtherLabel) printPrecheckOtherLabel.textContent = otherText;
    document.getElementById("print-precheck-other").innerHTML = yoshiHtml(form.precheckOther.checked);
    document.getElementById("print-precheck-other-text").textContent = "";
  } else {
    otherRow.style.display = "none";
  }
  document.getElementById("print-precheck-comment").textContent = form.precheckComment.value.trim();

  const signList = document.getElementById("print-sign-list");
  signList.innerHTML = "";
  let workerCount = 0;
  for (let i = 1; i <= 6; i += 1) {
    const last = form[`signLast${i}`].value.trim();
    const first = form[`signFirst${i}`].value.trim();
    if (!last && !first) continue;
    workerCount += 1;
    const li = document.createElement("li");
    li.textContent = `${last} ${first}`.trim();
    signList.appendChild(li);
  }
  document.getElementById("print-worker-count").textContent = workerCount.toString();
};

const updateStep3Actions = () => {
  const result = getAllResult();
  if (printBtn) printBtn.disabled = !result.ok;
  if (pngBtn) pngBtn.disabled = !result.ok;
  const step3ErrorsBtn = document.getElementById("show-step3-errors");
  if (step3ErrorsBtn) {
    step3ErrorsBtn.hidden = result.ok;
    step3ErrorsBtn.disabled = result.ok;
  }
  return result;
};

const updatePaperScale = () => {
  const wrap = document.querySelector(".preview-wrap");
  const paper = document.getElementById("paper");
  const stage = document.getElementById("paper-stage");
  if (!wrap || !paper || !stage) return;
  const baseWidth = paper.offsetWidth;
  const baseHeight = paper.offsetHeight;
  if (!baseWidth || !baseHeight) return;
  const scale = Math.min(1, wrap.clientWidth / baseWidth);
  stage.style.width = `${baseWidth * scale}px`;
  stage.style.height = `${baseHeight * scale}px`;
  paper.style.transform = `scale(${scale})`;
  paper.dataset.scale = String(scale);
};

const handleRoute = () => {
  const requested = getStepFromHash();
  const gates = getGateState();
  const target = canAccessStep(requested, gates) ? requested : getMaxAccessibleStep(gates);
  if (target !== requested) {
    setHashStep(target, { replace: true });
    return;
  }
  if (target === 2) {
    buildAcknowledge();
  }
  setStep(target);
  updateStepNav(gates);
  if (target === 3) {
    updatePreview();
    requestAnimationFrame(updatePaperScale);
    updateStep3Actions();
  }
};

toStep2Btn.addEventListener("click", () => {
  if (!canProceedStep1()) {
    showErrorsStep1();
    return;
  }
  buildAcknowledge();
  state.reachedStep = Math.max(state.reachedStep, 2);
  setHashStep(2);
});

toStep3Btn.addEventListener("click", () => {
  if (!state.ackComplete) return;
  state.reachedStep = Math.max(state.reachedStep, 3);
  setHashStep(3);
});

backToStep1Btn.addEventListener("click", () => setHashStep(1));
backToStep2Btn.addEventListener("click", () => setHashStep(2));

if (printBtn) {
  printBtn.addEventListener("click", () => exportPrint());
} else {
  notifyUser("印刷ボタンが見つかりません。", "warn");
}

if (pngBtn) {
  pngBtn.addEventListener("click", () => exportPng());
} else {
  notifyUser("PNGボタンが見つかりません。", "warn");
}

const step3ErrorsBtn = document.getElementById("show-step3-errors");
if (step3ErrorsBtn) {
  step3ErrorsBtn.addEventListener("click", () => {
    setHashStep(1);
    showErrorsStep1();
  });
}

if (resetAllBtn) {
  resetAllBtn.addEventListener("click", () => {
    state.reachedStep = 1;
    setHashStep(1, { replace: true });
    setStep(1);
    hideErrorsStep1();
    form.reset();
  });
}

if (showErrorsBtn) {
  showErrorsBtn.addEventListener("click", () => {
    const errors = showErrorsStep1();
    if (!errors.length) {
      showToast("未入力はありません。すべて入力済みです。", "success");
    }
  });
}

if (addWorkRowBtn) {
  addWorkRowBtn.addEventListener("click", () => {
    const lastVisible = getLastVisibleWorkRowIndex();
    const nextRow = getWorkRow(lastVisible + 1);
    if (!nextRow) return;
    setWorkRowVisible(nextRow, true);
    const focusTarget = nextRow.querySelector("textarea, input, select");
    if (focusTarget) focusTarget.focus();
    updateWorkAddButton();
    updateGates();
  });
}

if (addSignRowBtn) {
  addSignRowBtn.addEventListener("click", () => {
    const lastVisible = getLastVisibleSignRowIndex();
    const nextRow = getSignRow(lastVisible + 1);
    if (!nextRow) return;
    setSignRowVisible(nextRow, true);
    const focusTarget = nextRow.querySelector("input, textarea, select");
    if (focusTarget) focusTarget.focus();
    updateSignAddButton();
    updateGates();
  });
}

form.addEventListener("input", (event) => {
  if (event.target === weatherOtherInput || event.target === hazardOtherInput) {
    updateCounters();
  }
  if (event.target === precheckOtherText) {
    updatePrecheckOther();
  }
  if (
    event.target.name?.startsWith("workPlan") ||
    event.target.name?.startsWith("place") ||
    event.target.name?.startsWith("ownerLast") ||
    event.target.name?.startsWith("ownerFirst")
  ) {
    updateWorkAddButton();
  }
  if (event.target.name?.startsWith("signLast") || event.target.name?.startsWith("signFirst")) {
    updateSignAddButton();
  }
  if (event.target.name?.startsWith("riskPossibility") || event.target.name?.startsWith("riskSeverity")) {
    updateRiskScores();
  }

  if (event.target.name === "leaderLast" || event.target.name === "leaderFirst" || event.target.name === "site") {
    savePrefs({
      leaderLast: form.leaderLast.value.trim(),
      leaderFirst: form.leaderFirst.value.trim(),
      site: form.site.value.trim(),
    });
    syncLeaderSign();
  }
  updateGates();
});

form.addEventListener("change", (event) => {
  if (event.target.name === "weather") {
    updateWeatherOther();
  }
  if (event.target.name === "hazard") {
    updateHazardOther();
    buildAcknowledge();
  }
  updateGates();
});

form.addEventListener("reset", () => {
  setTimeout(() => {
    hideErrorsStep1();
    updateWeatherOther();
    updateHazardOther();
    updateCounters();
    resetWorkRows();
    updateRiskScores();
    updatePrecheckOther();
    buildAcknowledge();
    syncLeaderSign();
    resetSignRows();
    updateGates();
    handleRoute();
  }, 0);
});

const init = () => {
  initHazards(hazardList);
  const prefs = loadPrefs();
  if (prefs.leaderLast) form.leaderLast.value = prefs.leaderLast;
  if (prefs.leaderFirst) form.leaderFirst.value = prefs.leaderFirst;
  if (prefs.site) form.site.value = prefs.site;

  updateWeatherOther();
  updateHazardOther();
  updateCounters();
  ensureInitialRows();
  updateRiskScores();
  updatePrecheckOther();
  buildAcknowledge();
  updateGates();
  initPwaStatus();
  state.reachedStep = 1;
  setHashStep(1, { replace: true });
  setStep(1);
  window.addEventListener("hashchange", handleRoute);
  window.addEventListener("resize", updatePaperScale);
  handleRoute();
};

if (document.readyState === "loading") {
  window.addEventListener("DOMContentLoaded", ensureInitialRows);
} else {
  ensureInitialRows();
}

init();
