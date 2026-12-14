import Image from "next/image";
import { getShopDemo } from "@/data/shopDemos";

/** Ölçülər 390px telefon enindəki dəyərlərdir; kartın eninə görə kiçilir. */
const px = (value: number) => `${(value / 3.9).toFixed(2)}cqw`;

interface ClassicPreviewProps {
  name?: string | null;
  image?: string | null;
}

/** Klassik şablonun (PublicShopView) kiçildilmiş görünüşü: şablon seçimi kartlarında göstərilir. */
export default function ClassicPreview({ name, image }: ClassicPreviewProps) {
  const title = name || "Mağazam";
  const products = getShopDemo("vitrin")?.products.slice(0, 4) ?? [];
  return (
    <span aria-hidden className="absolute inset-0 block overflow-hidden bg-gray-50 text-gray-900" style={{ containerType: "inline-size" }}>
      <span className="flex items-center justify-between bg-white" style={{ padding: `${px(14)} ${px(16)}` }}>
        <span className="font-extrabold text-[#1a7a4a]" style={{ fontSize: px(20) }}>
          belink
        </span>
        <span className="rounded-full bg-[#1a7a4a]" style={{ width: px(84), height: px(24) }} />
      </span>
      <span
        className="flex flex-col items-center bg-white border border-gray-100"
        style={{ margin: px(14), padding: px(20), gap: px(10), borderRadius: px(24) }}
      >
        <span
          className="relative overflow-hidden rounded-full bg-emerald-50 text-[#1a7a4a] font-extrabold flex items-center justify-center"
          style={{ width: px(84), height: px(84), fontSize: px(30) }}
        >
          {image ? <Image src={image} alt="" fill unoptimized className="object-cover" /> : title.trim().charAt(0).toUpperCase()}
        </span>
        <span className="max-w-full truncate font-extrabold" style={{ fontSize: px(24), lineHeight: 1.2 }}>
          {title}
        </span>
        <span className="rounded-full border border-emerald-200 font-bold text-emerald-700" style={{ fontSize: px(13), padding: `${px(6)} ${px(16)}` }}>
          WhatsApp
        </span>
      </span>
      <span className="grid grid-cols-2" style={{ gap: px(12), padding: `0 ${px(14)}` }}>
        {products.map((product) => (
          <span key={product.id} className="flex flex-col bg-white border border-gray-100" style={{ padding: px(9), gap: px(8), borderRadius: px(20) }}>
            <span className="relative block aspect-[4/3] overflow-hidden" style={{ borderRadius: px(14) }}>
              <Image src={product.imageUrl} alt="" fill unoptimized className="object-cover" />
            </span>
            <span className="truncate font-bold" style={{ fontSize: px(13) }}>
              {product.title}
            </span>
            <span className="font-extrabold text-[#1a7a4a]" style={{ fontSize: px(14) }}>
              {product.price} AZN
            </span>
          </span>
        ))}
      </span>
    </span>
  );
}
