export async function addWatermarkToImage(
  file: File,
  brandLabel = "BuySellCars.am"
): Promise<File> {
  if (typeof window === "undefined") return file;
  if (!file.type.startsWith("image/") || file.type === "image/gif") {
    return file;
  }

  const objectUrl = URL.createObjectURL(file);

  try {
    const img = new Image();
    img.crossOrigin = "anonymous";

    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("Failed to load image"));
      img.src = objectUrl;
    });

    const width = img.naturalWidth || img.width;
    const height = img.naturalHeight || img.height;
    if (!width || !height) return file;

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    ctx.drawImage(img, 0, 0, width, height);

    const pad = Math.max(10, Math.round(width * 0.02));
    const fontSize = Math.max(13, Math.min(34, Math.round(width * 0.024)));
    ctx.font = `600 ${fontSize}px system-ui, -apple-system, sans-serif`;

    const textWidth = ctx.measureText(brandLabel).width;
    const dotRadius = Math.max(3, Math.round(fontSize * 0.22));
    const gap = Math.max(6, Math.round(fontSize * 0.35));
    const boxW = Math.round(dotRadius * 2 + gap + textWidth + pad * 1.4);
    const boxH = Math.round(fontSize + pad * 0.9);

    const x = width - boxW - pad;
    const y = pad;
    const radius = Math.min(12, Math.round(boxH / 2));

    ctx.save();
    ctx.fillStyle = "rgba(15, 23, 42, 0.58)";
    ctx.beginPath();
    ctx.roundRect(x, y, boxW, boxH, radius);
    ctx.fill();

    ctx.fillStyle = "rgba(56, 189, 248, 0.95)";
    ctx.beginPath();
    ctx.arc(x + pad * 0.7 + dotRadius, y + boxH / 2, dotRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(255, 255, 255, 0.94)";
    ctx.textBaseline = "middle";
    ctx.fillText(
      brandLabel,
      x + pad * 0.7 + dotRadius * 2 + gap,
      y + boxH / 2 + 0.5
    );
    ctx.restore();

    const outputType = file.type === "image/png" ? "image/png" : "image/jpeg";
    const quality = outputType === "image/jpeg" ? 0.9 : undefined;

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, outputType, quality)
    );

    if (!blob) return file;

    const ext = outputType === "image/png" ? "png" : "jpg";
    const cleanName = file.name.replace(/\.[^.]+$/, `.${ext}`);
    return new File([blob], cleanName, { type: outputType });
  } catch {
    return file;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}