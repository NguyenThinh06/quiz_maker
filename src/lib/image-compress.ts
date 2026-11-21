/**
 * Compresses an image client-side to WebP format with max dimension bounds,
 * reducing typical mobile camera shots (3-5MB) down to 30-80KB.
 */
export async function compressQuestionImage(
  file: File,
  maxWidth = 900,
  quality = 0.82,
): Promise<File> {
  // If the file is already a GIF, preserve animation without re-encoding to static canvas
  if (file.type === "image/gif") {
    return file;
  }

  // If already small webp (< 100KB), no need to re-encode
  if (file.type === "image/webp" && file.size < 100 * 1024) {
    return file;
  }

  return new Promise((resolve) => {
    const reader = new FileReader();

    reader.onload = (event) => {
      const img = new Image();

      img.onload = () => {
        let { width, height } = img;

        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext("2d");
        if (!ctx) {
          return resolve(file); // Fallback to original
        }

        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (blob) => {
            if (!blob) {
              return resolve(file); // Fallback
            }

            const cleanName = file.name.replace(/\.[^/.]+$/, "");
            const compressedFile = new File([blob], `${cleanName}.webp`, {
              type: "image/webp",
              lastModified: Date.now(),
            });

            // If compressed version is somehow larger than original, keep original
            if (compressedFile.size >= file.size) {
              resolve(file);
            } else {
              resolve(compressedFile);
            }
          },
          "image/webp",
          quality,
        );
      };

      img.onerror = () => resolve(file);
      img.src = event.target?.result as string;
    };

    reader.onerror = () => resolve(file);
    reader.readAsDataURL(file);
  });
}
