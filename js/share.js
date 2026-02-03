const canvasToBlob = (canvas) =>
  new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/png", 1.0);
  });

const downloadBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

export const shareCanvasPng = async (canvas) => {
  const blob = await canvasToBlob(canvas);
  if (!blob) return;

  const file = new File([blob], "raky-ky.png", { type: "image/png" });
  const shareData = {
    title: "RAKY リスクアセスメント KY 活動表",
    text: "施工前KYシート",
    files: [file],
  };

  if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
    try {
      await navigator.share(shareData);
      return;
    } catch (err) {
      // fallback to download
    }
  }

  downloadBlob(blob, "raky-ky.png");
};
