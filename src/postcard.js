function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function wrapText(ctx, text, maxWidth) {
  const lines = [];
  let line = "";
  for (const ch of text) {
    if (ch === "\n") {
      lines.push(line);
      line = "";
      continue;
    }
    const test = line + ch;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = ch;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export async function exportPostcard(item, { paintingSrc, paintingTitleText, phase = "day" }) {
  const W = 900;
  const H = 1200;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");

  // Warm linen paper backdrop
  const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
  bgGrad.addColorStop(0, "#fbf7ee");
  bgGrad.addColorStop(1, "#f2e8d4");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle museum frame border
  ctx.strokeStyle = "rgba(138, 114, 76, 0.28)";
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 36, W - 72, H - 72);
  ctx.strokeStyle = "rgba(138, 114, 76, 0.14)";
  ctx.lineWidth = 1;
  ctx.strokeRect(46, 46, W - 92, H - 92);

  // Artwork window area
  const imgX = 84;
  const imgY = 88;
  const imgW = W - 168;
  const imgH = 520;

  ctx.save();
  roundRect(ctx, imgX, imgY, imgW, imgH, 14);
  ctx.clip();

  let drewImage = false;
  if (paintingSrc) {
    try {
      const img = await loadImage(paintingSrc);
      const scale = Math.max(imgW / img.naturalWidth, imgH / img.naturalHeight);
      const drawW = img.naturalWidth * scale;
      const drawH = img.naturalHeight * scale;
      const dx = imgX + (imgW - drawW) / 2;
      const dy = imgY + (imgH - drawH) / 2;
      ctx.drawImage(img, dx, dy, drawW, drawH);
      drewImage = true;
    } catch {
      /* fallback gradient below */
    }
  }

  if (!drewImage) {
    const palettes = {
      dawn: ["#6b7eb5", "#e8b498"],
      day: ["#5e97c8", "#c8deea"],
      dusk: ["#6a4c82", "#de9070"],
      night: ["#1e325a", "#3f5884"],
    };
    const [top, bottom] = palettes[phase] || palettes.day;
    const sky = ctx.createLinearGradient(0, imgY, 0, imgY + imgH);
    sky.addColorStop(0, top);
    sky.addColorStop(1, bottom);
    ctx.fillStyle = sky;
    ctx.fillRect(imgX, imgY, imgW, imgH);
  }
  ctx.restore();

  // Artwork crisp inner frame
  ctx.save();
  roundRect(ctx, imgX, imgY, imgW, imgH, 14);
  ctx.strokeStyle = "rgba(92, 61, 36, 0.22)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  // Gallery plaque caption under painting
  if (paintingTitleText) {
    ctx.fillStyle = "#8a7962";
    ctx.font = '500 22px "Noto Serif SC", "Songti SC", "STSong", Georgia, serif';
    ctx.textAlign = "center";
    ctx.fillText(`《${paintingTitleText}》`, W / 2, imgY + imgH + 46);
  }

  // Divider line
  ctx.strokeStyle = "rgba(138, 114, 76, 0.24)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 42, imgY + imgH + 76);
  ctx.lineTo(W / 2 + 42, imgY + imgH + 76);
  ctx.stroke();

  // User sentence
  ctx.fillStyle = "#2b302a";
  ctx.font = '400 38px "Noto Serif SC", "Songti SC", "STSong", Georgia, serif';
  ctx.textAlign = "center";
  const lines = wrapText(ctx, item.text, W - 210);
  const lineHeight = 60;
  const blockHeight = lines.length * lineHeight;
  const textCenterY = imgY + imgH + 260;
  let y = textCenterY - blockHeight / 2 + 34;
  for (const line of lines) {
    ctx.fillText(line, W / 2, y);
    y += lineHeight;
  }

  // Bottom metadata
  const temp = item.temp == null || Number.isNaN(Number(item.temp)) ? "" : ` ${Math.round(Number(item.temp))}°`;
  const meta = [item.date, item.city, item.weather ? `${item.weather}${temp}` : ""].filter(Boolean).join("  ·  ");
  ctx.fillStyle = "#776b59";
  ctx.font = '400 22px -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = "left";
  ctx.fillText(meta || "窗台", 84, H - 92);

  // Subtle terracotta seal ("窗台")
  const sealSize = 54;
  const sealX = W - 84 - sealSize;
  const sealY = H - 126;
  ctx.save();
  roundRect(ctx, sealX, sealY, sealSize, sealSize, 8);
  ctx.fillStyle = "#b8573f";
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 250, 240, 0.45)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = "#fffaf0";
  ctx.font = '600 21px "Noto Serif SC", "Songti SC", "STSong", serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("窗台", sealX + sealSize / 2, sealY + sealSize / 2 + 1);
  ctx.restore();

  const blob = await new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob failed"))), "image/png");
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `窗台明信片-${item.date || "today"}.png`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
