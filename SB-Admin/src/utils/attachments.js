/**
 * Reads selected FileList (images, videos, PDFs in any format) into
 * { name, type, dataUrl } objects for API submission.
 */
export async function readFilesAsAttachments(fileList) {
  const files = Array.from(fileList || []);
  const results = await Promise.all(
    files.map(
      (file) =>
        new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = () =>
            resolve({
              name: file.name,
              type: file.type || "application/octet-stream",
              dataUrl: reader.result,
            });
          reader.onerror = () => resolve(null);
          reader.readAsDataURL(file);
        })
    )
  );
  return results.filter(Boolean);
}

export function isImageAttachment(att) {
  return att?.type?.startsWith("image/") || /\.(png|jpe?g|gif|webp|bmp|svg|avif|heic)$/i.test(att?.name || "");
}

export function isVideoAttachment(att) {
  return att?.type?.startsWith("video/") || /\.(mp4|webm|ogg|mov|avi|mkv|m4v)$/i.test(att?.name || "");
}

export function isPdfAttachment(att) {
  return att?.type === "application/pdf" || /\.pdf$/i.test(att?.name || "");
}
