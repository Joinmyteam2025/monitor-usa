/** Local replacement for the retired Unsplash photo used across the blog. */
export const BLOG_IMAGE_FALLBACK = "/hero-poster.jpg";
export const BLOG_IMAGE_FALLBACK_ALT = "Neighborhood homes at dusk";

const BROKEN_UNSPLASH_PHOTO =
  /https:\/\/images\.unsplash\.com\/photo-1558618666-fcd25c85f82e(?:\?[^"'\\\s]*)?/g;

export function replaceBrokenBlogImageUrl(value) {
  if (!value) return value ?? "";
  return String(value).replace(BROKEN_UNSPLASH_PHOTO, BLOG_IMAGE_FALLBACK);
}

export function replaceBrokenBlogImagesInHtml(html) {
  if (!html) return html ?? "";
  return String(html).replace(/<img\b[^>]*>/gi, tag => {
    if (!tag.includes("photo-1558618666-fcd25c85f82e")) return tag;
    let next = tag.replace(
      /src=(["'])https:\/\/images\.unsplash\.com\/photo-1558618666-fcd25c85f82e[^"']*\1/i,
      `src=$1${BLOG_IMAGE_FALLBACK}$1`,
    );
    if (/\balt=(["']).*?\1/.test(next)) {
      next = next.replace(
        /\balt=(["']).*?\1/,
        `alt=$1${BLOG_IMAGE_FALLBACK_ALT}$1`,
      );
    }
    return next;
  });
}
