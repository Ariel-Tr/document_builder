/** Image URLs accepted from data: http(s), blob, or a data URL with an image type. */
export const IMAGE_URL_PATTERN =
	/^(?:https?:\/\/|blob:|data:image\/(?:png|jpeg|webp|gif|svg\+xml)[;,])/i;
