export const initPwaStatus = () => {
  const chip = document.getElementById("pwa-status");
  const params = new URLSearchParams(window.location.search);
  const disable = params.get("nosw") === "1" || location.hostname === "localhost";

  if (disable) {
    if (chip) chip.textContent = "オフライン対応: 無効";
    return;
  }

  if (!("serviceWorker" in navigator)) {
    if (chip) chip.textContent = "オフライン対応: 非対応";
    return;
  }

  navigator.serviceWorker.register("./sw.js").then(() => {
    if (chip) chip.textContent = "オフライン対応: 有効";
  }).catch(() => {
    if (chip) chip.textContent = "オフライン対応: 失敗";
  });
};
