const SCALE = 2;
const PAPER_SELECTOR = "#paper";
const ALERT_ID = "toast";
const DEBUG = new URLSearchParams(window.location.search).get("debug") === "1";

const showAlert = (message, type = "error") => {
  const el = document.getElementById(ALERT_ID);
  if (!el) return;
  el.textContent = message;
  el.classList.remove("error", "warn", "success", "show");
  el.classList.add(type, "show");
  clearTimeout(el._alertTimer);
  el._alertTimer = setTimeout(() => {
    el.classList.remove("show");
  }, 3000);
};

const debugLog = (message, err) => {
  if (!DEBUG || !err) return;
  console.error(message, err);
};

const showError = (userMessage, err, debugMessage = userMessage) => {
  showAlert(userMessage, "error");
  debugLog(debugMessage, err);
};

const getPaper = () => document.querySelector(PAPER_SELECTOR);
const getPaperStage = () => document.getElementById("paper-stage");
const getFitTarget = () => document.getElementById("export-fit");

const hasExternalRefs = (root) => {
  if (!root) return false;
  const origin = window.location.origin;
  const imgs = [...root.querySelectorAll("img")];
  for (const img of imgs) {
    const src = img.getAttribute("src") || "";
    if (!src) continue;
    if (src.startsWith("data:") || src.startsWith("blob:")) continue;
    if (src.startsWith("//")) return true;
    if (src.startsWith("http")) {
      try {
        const url = new URL(src, origin);
        if (url.origin !== origin) return true;
      } catch {
        return true;
      }
    }
  }

  const styled = [root, ...root.querySelectorAll("[style]")];
  const externalUrlPattern = new RegExp("url\\((['\\\"])?https?:\\/\\/", "i");
  for (const el of styled) {
    const style = el.getAttribute?.("style") || "";
    if (style.includes("url(") && externalUrlPattern.test(style)) {
      return true;
    }
  }

  const nodes = [root, ...root.querySelectorAll("*")];
  for (const el of nodes) {
    const bg = window.getComputedStyle(el).backgroundImage || "";
    if (bg.includes("http://") || bg.includes("https://") || bg.includes("//")) {
      return true;
    }
  }
  return false;
};

const withPaperUnscaled = async (paper, task) => {
  const stage = getPaperStage();
  const prevTransform = paper.style.transform;
  const prevStageWidth = stage?.style.width;
  const prevStageHeight = stage?.style.height;
  const prevScale = paper.dataset.scale || "";
  const baseWidth = paper.offsetWidth;
  const baseHeight = paper.offsetHeight;

  paper.style.transform = "none";
  paper.dataset.scale = "1";
  if (stage) {
    stage.style.width = `${baseWidth}px`;
    stage.style.height = `${baseHeight}px`;
  }

  try {
    return await task(paper, { width: baseWidth, height: baseHeight });
  } finally {
    paper.style.transform = prevTransform;
    paper.dataset.scale = prevScale;
    if (stage) {
      stage.style.width = prevStageWidth || "";
      stage.style.height = prevStageHeight || "";
    }
  }
};

const getHtmlToImage = () => window.htmlToImage;
const getJsPdf = () => window.jspdf?.jsPDF;

const applyFitToSheet = () => {
  const sheet = getPaper();
  const fit = getFitTarget();
  if (!sheet || !fit) return;

  fit.style.transformOrigin = "top left";
  fit.style.transform = "none";

  const sheetRect = sheet.getBoundingClientRect();
  const fitRect = fit.getBoundingClientRect();
  if (!sheetRect.width || !sheetRect.height || !fitRect.width || !fitRect.height) return;

  const style = window.getComputedStyle(sheet);
  const padX = (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
  const padY = (parseFloat(style.paddingTop) || 0) + (parseFloat(style.paddingBottom) || 0);
  const baseW = sheet.offsetWidth || sheetRect.width;
  const baseH = sheet.offsetHeight || sheetRect.height;
  const scaleX = baseW ? sheetRect.width / baseW : 1;
  const scaleY = baseH ? sheetRect.height / baseH : 1;
  const innerW = Math.max(0, sheetRect.width - padX * scaleX);
  const innerH = Math.max(0, sheetRect.height - padY * scaleY);
  if (!innerW || !innerH) return;

  const sx = innerW / fitRect.width;
  const sy = innerH / fitRect.height;
  const scale = Math.min(1, sx, sy);
  const dx = (innerW - fitRect.width * scale) / 2;
  const dy = (innerH - fitRect.height * scale) / 2;
  fit.style.transform = `translate(${dx}px, ${dy}px) scale(${scale})`;
};

const scheduleFit = () => {
  if (scheduleFit._raf) cancelAnimationFrame(scheduleFit._raf);
  scheduleFit._raf = requestAnimationFrame(() => applyFitToSheet());
};

const ensurePaperReady = () => {
  const paper = getPaper();
  if (!paper) {
    showAlert("\u51fa\u529b\u5bfe\u8c61\u304c\u898b\u3064\u304b\u308a\u307e\u305b\u3093\u3002\uff08\u30bb\u30ec\u30af\u30bf\u4e0d\u4e00\u81f4\uff09", "error");
    return null;
  }
  if (!paper.offsetWidth || !paper.offsetHeight) {
    showAlert("\u51fa\u529b\u5bfe\u8c61\u306e\u30b5\u30a4\u30ba\u304c\u53d6\u5f97\u3067\u304d\u307e\u305b\u3093\u3002", "error");
    return null;
  }
  return paper;
};

const renderPaperToBlob = async () => {
  const paper = ensurePaperReady();
  if (!paper) return null;
  if (hasExternalRefs(paper)) {
    showAlert("\u0050\u004e\u0047\u51fa\u529b\u306b\u5931\u6557\u3057\u307e\u3057\u305f\u3002\u30d7\u30ec\u30d3\u30e5\u30fc\u5185\u306b\u5916\u90e8\u753b\u50cf\u304c\u542b\u307e\u308c\u3066\u3044\u308b\u53ef\u80fd\u6027\u304c\u3042\u308a\u307e\u3059\u3002\u307e\u305a\u306f\u5370\u5237\u0028\u0050\u0044\u0046\u0029\u3092\u3054\u5229\u7528\u304f\u3060\u3055\u3044\u3002", "error");
    return null;
  }
  const htmlToImage = getHtmlToImage();
  if (!htmlToImage?.toBlob) {
    showAlert("\u0050\u004e\u0047\u51fa\u529b\u306b\u5fc5\u8981\u306a\u30e9\u30a4\u30d6\u30e9\u30ea\u304c\u8aad\u307f\u8fbc\u307e\u308c\u3066\u3044\u307e\u305b\u3093\u3002", "error");
    return null;
  }
  try {
    return await withPaperUnscaled(paper, (_, size) => {
      applyFitToSheet();
      // Capture target is the fixed A4 sheet (#paper).
      return htmlToImage.toBlob(paper, {
        backgroundColor: "#fff",
        pixelRatio: SCALE,
        cacheBust: true,
        width: size.width,
        height: size.height,
      });
    });
  } catch (err) {
    showError(
      "\u0050\u004e\u0047\u51fa\u529b\u306b\u5931\u6557\u3057\u307e\u3057\u305f\u3002\u30d7\u30ec\u30d3\u30e5\u30fc\u5185\u306b\u5916\u90e8\u753b\u50cf\u304c\u542b\u307e\u308c\u3066\u3044\u308b\u53ef\u80fd\u6027\u304c\u3042\u308a\u307e\u3059\u3002\u307e\u305a\u306f\u5370\u5237\u0028\u0050\u0044\u0046\u0029\u3092\u3054\u5229\u7528\u304f\u3060\u3055\u3044\u3002",
      err,
      "renderPaperToBlob failed"
    );
    return null;
  }
};

const renderPaperToPng = async () => {
  const paper = ensurePaperReady();
  if (!paper) return null;
  if (hasExternalRefs(paper)) {
    showAlert("\u0050\u0044\u0046\u51fa\u529b\u306b\u5931\u6557\u3057\u307e\u3057\u305f\u3002\u30d7\u30ec\u30d3\u30e5\u30fc\u5185\u306b\u5916\u90e8\u753b\u50cf\u304c\u542b\u307e\u308c\u3066\u3044\u308b\u53ef\u80fd\u6027\u304c\u3042\u308a\u307e\u3059\u3002", "error");
    return null;
  }
  const htmlToImage = getHtmlToImage();
  if (!htmlToImage?.toPng) {
    showAlert("\u0050\u0044\u0046\u51fa\u529b\u306b\u5fc5\u8981\u306a\u30e9\u30a4\u30d6\u30e9\u30ea\u304c\u8aad\u307f\u8fbc\u307e\u308c\u3066\u3044\u307e\u305b\u3093\u3002", "error");
    return null;
  }
  try {
    return await withPaperUnscaled(paper, (_, size) => {
      applyFitToSheet();
      // Capture target is the fixed A4 sheet (#paper).
      return htmlToImage.toPng(paper, {
        backgroundColor: "#fff",
        pixelRatio: SCALE,
        cacheBust: true,
        width: size.width,
        height: size.height,
      });
    });
  } catch (err) {
    showError("\u0050\u0044\u0046\u51fa\u529b\u306b\u5931\u6557\u3057\u307e\u3057\u305f\u3002", err, "renderPaperToPng failed");
    return null;
  }
};

const createDownloadLink = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

const fitImageToPdf = (doc, dataUrl) => {
  const props = doc.getImageProperties(dataUrl);
  const pdfW = doc.internal.pageSize.getWidth();
  const pdfH = doc.internal.pageSize.getHeight();
  const ratio = Math.min(pdfW / props.width, pdfH / props.height);
  const imgW = props.width * ratio;
  const imgH = props.height * ratio;
  const x = (pdfW - imgW) / 2;
  const y = (pdfH - imgH) / 2;
  doc.addImage(dataUrl, "PNG", x, y, imgW, imgH);
};

export const exportPrint = async () => {
  try {
    const dataUrl = await renderPaperToPng();
    if (!dataUrl) return;
    const JsPdf = getJsPdf();
    if (!JsPdf) {
      showAlert("\u0050\u0044\u0046\u51fa\u529b\u306b\u5fc5\u8981\u306a\u30e9\u30a4\u30d6\u30e9\u30ea\u304c\u8aad\u307f\u8fbc\u307e\u308c\u3066\u3044\u307e\u305b\u3093\u3002", "error");
      return;
    }
    const doc = new JsPdf({ orientation: "landscape", unit: "mm", format: "a4" });
    fitImageToPdf(doc, dataUrl);
    doc.save("raky-ky.pdf");
  } catch (err) {
    showError("\u0050\u0044\u0046\u51fa\u529b\u306b\u5931\u6557\u3057\u307e\u3057\u305f\u3002", err, "exportPrint failed");
  }
};

export const exportPng = async () => {
  try {
    const blob = await renderPaperToBlob();
    if (!blob) return;

    const file = new File([blob], "raky-ky.png", { type: "image/png" });
    const shareData = {
      title: "\u0052\u0041\u004b\u0059\u0020\u30ea\u30b9\u30af\u30a2\u30bb\u30b9\u30e1\u30f3\u30c8\u0020\u004b\u0059\u0020\u6d3b\u52d5\u8868",
      text: "\u65bd\u5de5\u524d\u004b\u0059\u30b7\u30fc\u30c8",
      files: [file],
    };

    if (navigator.share && (!navigator.canShare || navigator.canShare(shareData))) {
      try {
        await navigator.share(shareData);
        return;
      } catch (err) {
        debugLog("share failed", err);
      }
    }

    createDownloadLink(blob, "raky-ky.png");
  } catch (err) {
    showError(
      "\u0050\u004e\u0047\u51fa\u529b\u306b\u5931\u6557\u3057\u307e\u3057\u305f\u3002\u30d7\u30ec\u30d3\u30e5\u30fc\u5185\u306b\u5916\u90e8\u753b\u50cf\u304c\u542b\u307e\u308c\u3066\u3044\u308b\u53ef\u80fd\u6027\u304c\u3042\u308a\u307e\u3059\u3002\u307e\u305a\u306f\u5370\u5237\u0028\u0050\u0044\u0046\u0029\u3092\u3054\u5229\u7528\u304f\u3060\u3055\u3044\u3002",
      err,
      "exportPng failed"
    );
  }
};

export const notifyUser = (message, type = "warn") => {
  showAlert(message, type);
};

window.addEventListener("resize", scheduleFit);
document.addEventListener("DOMContentLoaded", scheduleFit);
window.addEventListener("hashchange", scheduleFit);
