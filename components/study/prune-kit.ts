/** The 국밥 table photo the pruning chapter's figures draw, loaded once. */

const PHOTO_SRC = "/study/gukbap-table.webp";

let photo: HTMLImageElement | null = null;
/** The photo once it has loaded, else null (callers draw a grey box meanwhile). */
export function mealImage(): HTMLImageElement | null {
  if (typeof window === "undefined") return null;
  if (!photo) {
    photo = new window.Image();
    photo.src = PHOTO_SRC;
  }
  return photo.complete && photo.naturalWidth > 0 ? photo : null;
}
