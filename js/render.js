import { TEMPLATE_LAYOUT } from "./templateLayout.js";
import { wrapText } from "./utils.js";

const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

const formatDate = (date) => {
  const dayNames = ["日", "月", "火", "水", "木", "金", "土"];
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  const d = date.getDate();
  const w = dayNames[date.getDay()];
  return `${y}年${m}月${d}日（${w}）曜日`;
};

const getFieldValue = (form, selector) => {
  const el = form.querySelector(selector);
  return el ? el.value.trim() : "";
};

const getWeather = (form) => {
  const checked = form.querySelector('input[name="weather"]:checked');
  return checked ? checked.value : "";
};

const drawText = (ctx, text, field) => {
  if (!text) return;
  ctx.font = field.font;
  ctx.fillStyle = "#111";
  ctx.textAlign = field.align || "left";
  ctx.textBaseline = "top";
  if (field.maxWidth) {
    ctx.fillText(text, field.x, field.y, field.maxWidth);
  } else if (field.w) {
    wrapText(ctx, text, field.x, field.y, field.w, field.lineHeight || 24);
  } else {
    ctx.fillText(text, field.x, field.y);
  }
};

const drawMulti = (ctx, text, field) => {
  if (!text) return;
  ctx.font = field.font;
  ctx.fillStyle = "#111";
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  wrapText(ctx, text, field.x, field.y, field.w, field.lineHeight || 24, field.h);
};

const drawHazards = (ctx, selectedHazards) => {
  if (!selectedHazards.length) return;
  const hazardLabels = selectedHazards.map((h) => h.label).join(" / ");
  drawMulti(ctx, hazardLabels, TEMPLATE_LAYOUT.fields.hazardList);
};

const drawDebugGuides = (ctx) => {
  ctx.save();
  ctx.strokeStyle = "rgba(10,80,200,0.5)";
  ctx.lineWidth = 1;
  TEMPLATE_LAYOUT.lines.vertical.forEach((x) => {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, TEMPLATE_LAYOUT.canvas.height);
    ctx.stroke();
  });
  TEMPLATE_LAYOUT.lines.horizontal.forEach((y) => {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(TEMPLATE_LAYOUT.canvas.width, y);
    ctx.stroke();
  });

  ctx.strokeStyle = "rgba(200,80,10,0.5)";
  Object.values(TEMPLATE_LAYOUT.fields).forEach((field) => {
    if (field.w && field.h) {
      ctx.strokeRect(field.x, field.y, field.w, field.h);
      return;
    }
    if (field.maxWidth) {
      const match = field.font ? field.font.match(/(\d+)px/) : null;
      const fontSize = match ? Number(match[1]) : 24;
      const height = Math.round(fontSize * 1.4);
      ctx.strokeRect(field.x, field.y, field.maxWidth, height);
    }
  });

  ctx.restore();
};

export const renderToCanvas = async (canvas, form, selectedHazards) => {
  const ctx = canvas.getContext("2d");
  const base = await loadImage("./assets/template.png");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(base, 0, 0, canvas.width, canvas.height);

  const fields = TEMPLATE_LAYOUT.fields;
  drawText(ctx, "RAKY リスクアセスメント KY 活動表", fields.title);
  drawText(ctx, formatDate(new Date()), fields.date);
  drawText(ctx, getWeather(form), fields.weather);

  drawText(ctx, "株式会社テルミック", fields.company);
  drawText(ctx, getFieldValue(form, "#leader"), fields.leader);
  drawText(ctx, getFieldValue(form, "#site"), fields.site);
  drawText(ctx, getFieldValue(form, "#group"), fields.group);

  drawMulti(ctx, getFieldValue(form, "#work-plan"), fields.workPlan);
  drawMulti(ctx, getFieldValue(form, "#place"), fields.place);
  drawMulti(ctx, getFieldValue(form, "#owner"), fields.owner);
  drawMulti(ctx, getFieldValue(form, "#summary"), fields.summary);

  drawMulti(ctx, getFieldValue(form, "#participants"), fields.participants);
  drawMulti(ctx, getFieldValue(form, "#worker"), fields.worker);

  const selected = selectedHazards.length ? selectedHazards : [];
  drawHazards(ctx, selected);

  const riskBase = selected.length
    ? selected.map((haz) => `・${haz.label}：${haz.note}`).join("\n")
    : "";
  drawMulti(ctx, riskBase, fields.riskText);

  const measures = selected.length
    ? selected.map((haz) => `・${haz.label} 対策：${haz.note}`).join("\n")
    : "";
  drawMulti(ctx, measures, fields.measureText);

  if (window.location.search.includes("debug=1")) {
    drawDebugGuides(ctx);
  }
};
