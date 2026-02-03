export const wrapText = (ctx, text, x, y, maxWidth, lineHeight, maxHeight) => {
  if (!text) return;
  const lines = [];
  const paragraphs = text.split(/\n/);

  const pushWrappedChars = (chars) => {
    let line = "";
    for (const ch of chars) {
      const test = line + ch;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = ch;
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
  };

  paragraphs.forEach((para) => {
    if (!para) {
      lines.push("");
      return;
    }
    if (/\s/.test(para)) {
      const words = para.split(/\s+/);
      let line = "";
      words.forEach((word) => {
        const test = line ? `${line} ${word}` : word;
        if (ctx.measureText(test).width > maxWidth && line) {
          lines.push(line);
          if (ctx.measureText(word).width > maxWidth) {
            pushWrappedChars([...word]);
            line = "";
          } else {
            line = word;
          }
        } else {
          line = test;
        }
      });
      if (line) lines.push(line);
    } else {
      pushWrappedChars([...para]);
    }
  });

  let currentY = y;
  lines.forEach((line) => {
    if (maxHeight && currentY > y + maxHeight - lineHeight) return;
    ctx.fillText(line, x, currentY);
    currentY += lineHeight;
  });
};

export const initDebug = () => {
  const params = new URLSearchParams(window.location.search);
  if (params.get("debug") !== "1") return;

  const panel = document.getElementById("debug-panel");
  const coords = document.getElementById("debug-coords");
  const copyBtn = document.getElementById("copy-coords");
  const canvas = document.getElementById("preview-canvas");
  if (!panel || !coords || !canvas) return;

  panel.hidden = false;

  const handleClick = (event) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = Math.round((event.clientX - rect.left) * scaleX);
    const y = Math.round((event.clientY - rect.top) * scaleY);
    coords.textContent = `${x}, ${y}`;
  };

  canvas.addEventListener("click", handleClick);

  copyBtn.addEventListener("click", async () => {
    if (!coords.textContent.includes(",")) return;
    try {
      await navigator.clipboard.writeText(coords.textContent);
    } catch (err) {
      // ignore
    }
  });
};
