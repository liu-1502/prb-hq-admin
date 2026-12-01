/** The till shows dish photos, so the console keeps them small and web-safe. */
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

export function imageError(file: File) {
  if (!IMAGE_TYPES.includes(file.type))
    return "Use a JPEG, PNG or WebP image.";
  if (file.size > 2 * 1024 * 1024)
    return "The image is over 2 MB. Use a smaller one.";
  return null;
}
