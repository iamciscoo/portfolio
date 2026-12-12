// Reduce large originals before they hit the server action body limit.
// The server still validates, strips metadata and encodes the final WebP.
export async function preparePhoto(file: File) {
  if (file.size <= 3500000) return file;
  if (
    file.size > 25000000 ||
    !["image/jpeg", "image/png", "image/webp"].includes(file.type)
  )
    throw Error();
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw Error();
    context.imageSmoothingQuality = "high";
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", 0.9),
    );
    if (!blob || blob.size > 3500000 || blob.type !== "image/webp")
      throw Error();
    return new File([blob], "photo.webp", { type: blob.type });
  } finally {
    bitmap.close();
  }
}
