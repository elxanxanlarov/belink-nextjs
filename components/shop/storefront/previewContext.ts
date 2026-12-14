"use client";

import { createContext, useContext } from "react";

/**
 * Qalereya kartının içindəki kiçik önbaxış. Burada şəkillər kiçik ölçüdə,
 * tənbəl (lazy) yüklənir və heç biri "priority" olmur.
 */
export const PreviewImageContext = createContext(false);

export const useIsPreview = () => useContext(PreviewImageContext);

/** Yerli fayllar (/demo, /themes) Next.js ilə sıxılıb keşlənir; Cloudinary öz CDN-i ilə ölçülənir. */
export const isLocalImage = (src: string) => src.startsWith("/");
