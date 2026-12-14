import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { themeIcon } from "@/data/bioThemes";
import { getShopSocialLinks } from "@/lib/shopSocials";
import { getShopTitle } from "@/lib/shopTitle";
import type { ShopPageData, ShopPalette, ShopTemplate } from "@/types";
import { SOCIAL_ICONS, sfHeading, storefrontThemeStyle } from "../parts";
import BioAvatar from "./BioAvatar";
import BioBackdrop from "./BioBackdrop";

interface BioPreviewProps {
  template: ShopTemplate;
  palette: ShopPalette;
  profile: ShopPageData;
  className?: string;
  /** false: önbaxış donmuş halda göstərilir (qalereyada yalnız hover/görünəndə hərəkət edir). */
  animate?: boolean;
}

/** Qalereya və dizayn bölməsi üçün telefon ekranı ölçüsündə canlı (animasiyalı) önbaxış. */
export default function BioPreview({
  template,
  palette,
  profile,
  className = "relative",
  animate = true,
}: BioPreviewProps) {
  if (!template.bio) return null;
  const links = getShopSocialLinks(profile).slice(0, 3);
  const hasShop = profile.products.length > 0;

  return (
    <div
      style={storefrontThemeStyle(template, palette)}
      className={`isolate overflow-hidden text-[var(--sf-text)] [--bio-scale:0.5] ${animate ? "" : "bio-still"} ${className}`}
    >
      <BioBackdrop motif={template.bio} mini />

      <div className="relative z-10 h-full flex flex-col items-center px-[11%] pt-[16%] text-center">
        <BioAvatar src={profile.image} sticker={template.bio.avatar} alt="" size={58} />

        <p className={`mt-2.5 text-[13px] font-extrabold leading-tight flex items-center gap-1 ${sfHeading}`}>
          <span className="truncate max-w-[9rem]">{getShopTitle(profile)}</span>
          <Image src={themeIcon(template.bio.badge)} alt="" width={14} height={14} className="shrink-0" />
        </p>
        {profile.bio && (
          <p className="mt-1 text-[9.5px] leading-snug text-[var(--sf-muted)] line-clamp-2">{profile.bio}</p>
        )}

        <div className="mt-3.5 w-full flex flex-col gap-1.5">
          {links.map((link) => {
            const Icon = SOCIAL_ICONS[link.key];
            return (
              <span
                key={link.key}
                className="flex items-center gap-1.5 h-7 pl-1 pr-1 rounded-[var(--sf-btn-radius)] bg-[color-mix(in_srgb,var(--sf-bg)_55%,var(--sf-surface))] border border-[var(--sf-border)]"
              >
                <span className="w-5 h-5 rounded-full flex items-center justify-center bg-[var(--sf-accent)] text-[var(--sf-accent-text)]">
                  <Icon size={10} />
                </span>
                <span className="flex-1 text-[10px] font-bold pr-5">{link.name}</span>
              </span>
            );
          })}
          {hasShop && (
            <span className="flex items-center justify-center gap-1 h-7 rounded-[var(--sf-btn-radius)] bg-[var(--sf-accent)] text-[var(--sf-accent-text)] text-[10px] font-bold">
              Mağaza <ArrowUpRight size={10} />
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
