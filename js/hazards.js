export const HAZARDS = [
  {
    id: "height",
    label: "高所・開口部",
    note: "足場の安全確認、開口部の養生、墜落防止を徹底する。",
  },
  {
    id: "electric",
    label: "電気作業",
    note: "遮断確認、感電防止具の使用、無電圧確認を行う。",
  },
  {
    id: "confined",
    label: "入坑・槽内",
    note: "換気・酸素濃度測定、監視員配置、退避手順を確認する。",
  },
  {
    id: "fire",
    label: "引火・可燃物",
    note: "火気管理、可燃物除去、消火器配置を徹底する。",
  },
  {
    id: "gas",
    label: "高圧ガス",
    note: "ボンベ固定、漏洩点検、周囲立入禁止を行う。",
  },
  {
    id: "temp",
    label: "高温・低温",
    note: "火傷・凍傷対策、保護具の着用、接触防止を徹底する。",
  },
  {
    id: "toxic",
    label: "有害・有毒物",
    note: "取り扱い手順遵守、換気、保護具着用を徹底する。",
  },
  {
    id: "machine",
    label: "機械動作",
    note: "可動域の立入禁止、合図の統一、停止手順を共有する。",
  },
  {
    id: "vehicle",
    label: "重機・車両",
    note: "誘導員配置、接触防止、死角確認を徹底する。",
  },
  {
    id: "other",
    label: "その他",
    note: "リスク内容を共有し、対策を事前に確認する。",
  },
];

export const initHazards = (container) => {
  container.innerHTML = "";
  HAZARDS.forEach((hazard) => {
    const item = document.createElement("div");
    item.className = "hazard-item";
    item.innerHTML = `
      <label>
        <input type="checkbox" name="hazard" value="${hazard.id}">
        ${hazard.label}
      </label>
    `;
    container.appendChild(item);
  });
};

export const getSelectedHazards = (container, otherText = "") => {
  const selectedIds = [...container.querySelectorAll("input[name=\"hazard\"]:checked")]
    .map((input) => input.value);

  return HAZARDS.filter((hazard) => selectedIds.includes(hazard.id)).map((hazard) => {
    if (hazard.id !== "other") return hazard;
    const label = otherText ? `その他（${otherText}）` : "その他";
    return { ...hazard, label };
  });
};

export const buildHazardAcknowledge = (container, selectedHazards, onChange) => {
  container.innerHTML = "";
  const acknowledged = {};

  if (!selectedHazards.length) {
    container.innerHTML = "<p class=\"note\">危険要因が未選択です。</p>";
    return acknowledged;
  }

  selectedHazards.forEach((hazard) => {
    acknowledged[hazard.id] = false;
    const item = document.createElement("div");
    item.className = "hazard-ack-item";
    item.innerHTML = `
      <p class="note">選択された作業内容には「${hazard.label}」といった危険が含まれていることを認識していますか？</p>
      <p class="note">${hazard.note}</p>
      <label>
        <input type="checkbox" data-ack="${hazard.id}">
        確認しました
      </label>
    `;
    const checkbox = item.querySelector("input[type=\"checkbox\"]");
    checkbox.addEventListener("change", () => {
      acknowledged[hazard.id] = checkbox.checked;
      if (onChange) onChange();
    });
    container.appendChild(item);
  });

  return acknowledged;
};
