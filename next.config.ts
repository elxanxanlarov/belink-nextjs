import type { NextConfig } from "next";

/** public/demo və public/themes şəkilləri nadir dəyişir: brauzer 7 gün keşdən götürür, sonra fonda yeniləyir. */
const STATIC_IMAGE_CACHE = "public, max-age=604800, stale-while-revalidate=86400";

const nextConfig: NextConfig = {
  // Yalnız `next dev`: saytı ev Wi-Fi-ındakı telefondan yoxlamaq üçün.
  allowedDevOrigins: ["192.168.1.*"],
  images: {
    // AVIF dəstəklənirsə ən yüngül format, yoxsa WebP.
    formats: ["image/avif", "image/webp"],
    // Sıxılmış şəkillər serverdə 31 gün saxlanır, hər dəfə yenidən hazırlanmır.
    minimumCacheTTL: 2678400,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },
    ],
  },
  async headers() {
    return ["/demo/:path*", "/themes/:path*"].map((source) => ({
      source,
      headers: [{ key: "Cache-Control", value: STATIC_IMAGE_CACHE }],
    }));
  },
};

export default nextConfig;
