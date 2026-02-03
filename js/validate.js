const addError = (errors, key, message, selector) => {
  errors.push({ key, message, selector });
};

const isHidden = (el) => Boolean(el && el.hidden);
const hasAnyValue = (...values) => values.some((value) => Boolean(value));

export const validateAll = (form, options = {}) => {
  const errors = [];
  const includeAck = Boolean(options.includeAck);
  const ackComplete = options.ackComplete !== undefined ? Boolean(options.ackComplete) : true;

  const weather = form.querySelector('input[name="weather"]:checked');
  const weatherOther = form.weatherOther?.value.trim() || "";
  if (!weather) {
    addError(errors, "weather", "天候を選択してください", "[data-field=\"weather\"]");
  } else if (weather.value === "その他" && !weatherOther) {
    addError(errors, "weather", "天候（その他）の内容を入力してください", "#weather-other");
  }

  if (!form.leaderLast.value.trim()) {
    addError(errors, "leaderLast", "リーダー姓を入力してください", "[name=\"leaderLast\"]");
  }
  if (!form.leaderFirst.value.trim()) {
    addError(errors, "leaderFirst", "リーダー名を入力してください", "[name=\"leaderFirst\"]");
  }
  if (!form.site.value.trim()) {
    addError(errors, "site", "現場名を入力してください", "[name=\"site\"]");
  }
  if (!form.summary.value.trim()) {
    addError(errors, "summary", "作業概要を入力してください", "#summary");
  }

  const workErrorKey = "workTable";
  const owners = [];
  for (let i = 1; i <= 5; i += 1) {
    const rowEl = form.querySelector(`.table-row[data-work-row=\"${i}\"]`) ||
      form.querySelector(`.table-row[data-row=\"${i}\"]`);
    if (!rowEl || isHidden(rowEl)) continue;

    const work = form[`workPlan${i}`]?.value.trim() || "";
    const place = form[`place${i}`]?.value.trim() || "";
    const ownerLast = form[`ownerLast${i}`]?.value.trim() || "";
    const ownerFirst = form[`ownerFirst${i}`]?.value.trim() || "";
    const rowHasAny = hasAnyValue(work, place, ownerLast, ownerFirst);
    const rowRequired = i === 1 || rowHasAny;

    if (rowRequired && !work) {
      addError(errors, workErrorKey, `作業内容${i}は必須です`, `[name=\"workPlan${i}\"]`);
    }
    if (rowRequired && !place) {
      addError(errors, workErrorKey, `場所${i}は必須です`, `[name=\"place${i}\"]`);
    }
    if (rowRequired && !ownerLast) {
      addError(errors, workErrorKey, `担当者${i}の姓は必須です`, `[name=\"ownerLast${i}\"]`);
    }
    if (rowRequired && !ownerFirst) {
      addError(errors, workErrorKey, `担当者${i}の名は必須です`, `[name=\"ownerFirst${i}\"]`);
    }
    if (ownerLast && ownerFirst) {
      owners.push(`${ownerLast} ${ownerFirst}`.trim());
    }
  }

  const hazards = form.querySelectorAll('input[name="hazard"]:checked');
  const hazardOtherChecked = [...hazards].some((h) => h.value === "other");
  if (!hazards.length) {
    addError(errors, "hazards", "危険要因を最低1つ選択してください", "[data-field=\"hazards\"]");
  } else if (hazardOtherChecked && !form.hazardOther.value.trim()) {
    addError(errors, "hazards", "その他の内容を入力してください", "#hazard-other");
  }

  if (includeAck && !ackComplete) {
    addError(errors, "ack", "注意事項の確認が未完了です", "#hazard-acknowledge");
  }

  const baseChecks = ["precheck1", "precheck2", "precheck3"];
  baseChecks.forEach((key) => {
    if (!form[key].checked) {
      addError(errors, "precheck", "作業前チェックは必須です", `[name=\"${key}\"]`);
    }
  });
  if (form.precheckOtherText.value.trim() && !form.precheckOther.checked) {
    addError(errors, "precheck", "ほかのチェックも確認してください", "[name=\"precheckOther\"]");
  }

  const riskErrorKey = "risk";
  const hazardsText = [];
  const actionsText = [];
  for (let i = 1; i <= 3; i += 1) {
    const hazard = form[`riskHazard${i}`].value.trim();
    const action = form[`riskAction${i}`].value.trim();
    const p = form[`riskPossibility${i}`].value;
    const s = form[`riskSeverity${i}`].value;

    if (!hazard) {
      addError(errors, riskErrorKey, "リスクアセスメントの全行を入力してください", `[name=\"riskHazard${i}\"]`);
    }
    if (!action) {
      addError(errors, riskErrorKey, "リスクアセスメントの全行を入力してください", `[name=\"riskAction${i}\"]`);
    }
    if (!p) {
      addError(errors, riskErrorKey, "リスクアセスメントの全行を入力してください", `[name=\"riskPossibility${i}\"]`);
    }
    if (!s) {
      addError(errors, riskErrorKey, "リスクアセスメントの全行を入力してください", `[name=\"riskSeverity${i}\"]`);
    }
    hazardsText.push(hazard);
    actionsText.push(action);
  }

  const seenHazards = new Set();
  for (const text of hazardsText) {
    if (!text) continue;
    if (seenHazards.has(text)) {
      addError(errors, riskErrorKey, "「起こりうる危険」は重複不可です", ".risk-table");
      break;
    }
    seenHazards.add(text);
  }
  const seenActions = new Set();
  for (const text of actionsText) {
    if (!text) continue;
    if (seenActions.has(text)) {
      addError(errors, riskErrorKey, "「こうする」は重複不可です", ".risk-table");
      break;
    }
    seenActions.add(text);
  }

  const signErrorKey = "sign";
  const signs = [];
  for (let i = 1; i <= 6; i += 1) {
    const rowEl = form.querySelector(`.sign-row[data-sign-row=\"${i}\"]`);
    if (!rowEl || isHidden(rowEl)) continue;
    const last = form[`signLast${i}`]?.value.trim() || "";
    const first = form[`signFirst${i}`]?.value.trim() || "";
    const rowHasAny = hasAnyValue(last, first);

    if (i === 1) {
      if (!last || !first) {
        addError(errors, signErrorKey, "リーダーサインは必須です", "[name=\"signLast1\"], [name=\"signFirst1\"]");
      }
    } else if (rowHasAny) {
      if (!last) {
        addError(errors, signErrorKey, "参加者サインは姓・名どちらも入力してください", `[name=\"signLast${i}\"]`);
      }
      if (!first) {
        addError(errors, signErrorKey, "参加者サインは姓・名どちらも入力してください", `[name=\"signFirst${i}\"]`);
      }
    }

    if (last && first) signs.push(`${last} ${first}`.trim());
  }

  const ownerSet = new Set(owners);
  const signSet = new Set(signs);
  const leaderLast = form.leaderLast.value.trim();
  const leaderFirst = form.leaderFirst.value.trim();
  const leaderComplete = leaderLast && leaderFirst;
  const leaderName = `${leaderLast} ${leaderFirst}`.trim();
  if (leaderComplete && !signSet.has(leaderName)) {
    addError(errors, signErrorKey, "リーダーが参加者サインに含まれていません", ".sign-grid");
  }
  for (const owner of ownerSet) {
    if (!signSet.has(owner)) {
      addError(errors, signErrorKey, "担当者が参加者サインに含まれていません", ".sign-grid");
      break;
    }
  }

  return { ok: errors.length === 0, errors };
};

export const validateStep1 = (form) => validateAll(form, { includeAck: false });
export const canProceedStep1 = (form) => validateAll(form, { includeAck: false }).ok;
