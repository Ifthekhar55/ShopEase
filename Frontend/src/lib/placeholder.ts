/** Inline SVG shown when a product has no image or its image fails to load. */
export const PLACEHOLDER_IMAGE =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><rect width="400" height="400" fill="#efeaff"/><g fill="none" stroke="#a894f5" stroke-width="10" stroke-linejoin="round" stroke-linecap="round"><path d="M130 160h140l-10 130a14 14 0 0 1-14 13H154a14 14 0 0 1-14-13z"/><path d="M165 180v-18a35 35 0 0 1 70 0v18"/></g></svg>`
  );

export const onImageError = (e: React.SyntheticEvent<HTMLImageElement>) => {
  const img = e.currentTarget;
  if (img.src !== PLACEHOLDER_IMAGE) img.src = PLACEHOLDER_IMAGE;
};
