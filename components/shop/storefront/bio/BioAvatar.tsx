import Image from "next/image";
import { themeIcon } from "@/data/bioThemes";
import { optimizeAvatarUrl } from "@/lib/cloudinaryUrl";

interface BioAvatarProps {
  src?: string | null;
  /** Şəkil yoxdursa göstərilən 3D stiker. */
  sticker: string;
  alt: string;
  size: number;
}

/** Fırlanan qradiyent halqalı profil şəkli; 3D stiker şəkillər kəsilmədən ortalanır. */
export default function BioAvatar({ src, sticker, alt, size }: BioAvatarProps) {
  const isSticker = !src || src.startsWith("/themes/");
  const image = src ?? themeIcon(sticker);
  const isExternal = image.startsWith("http://") || image.startsWith("https://");
  const ring = Math.max(3, Math.round(size * 0.04));

  return (
    <div className="relative shrink-0" style={{ width: size + ring * 4, height: size + ring * 4 }}>
      <div
        className="absolute -inset-[30%] rounded-full opacity-60"
        style={{ background: "radial-gradient(circle, var(--bio-glow) 0%, transparent 65%)" }}
        aria-hidden="true"
      />
      <div className="bio-ring absolute inset-0 rounded-full" aria-hidden="true" />
      <div className="absolute rounded-full bg-[var(--sf-bg)]" style={{ inset: ring }}>
        <div
          className="absolute rounded-full overflow-hidden"
          style={{
            inset: ring,
            background: isSticker ? "radial-gradient(circle at 50% 35%, var(--sf-surface), var(--bio-backdrop))" : undefined,
          }}
        >
          <Image
            src={isExternal ? optimizeAvatarUrl(image, size) : image}
            alt={alt}
            fill
            unoptimized={isExternal}
            sizes={`${size}px`}
            className={isSticker ? "object-contain p-[14%]" : "object-cover"}
          />
        </div>
      </div>
    </div>
  );
}
