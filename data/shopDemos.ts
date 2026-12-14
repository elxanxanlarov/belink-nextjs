import type { ShopCategory, ShopPageData, ShopProduct } from "@/types";

// Şablon önbaxışlarında göstərilən nümunə mağazalar. Şəkillər public/demo qovluğundadır.

function demoShop(
  templateId: string,
  shop: Pick<ShopPageData, "shopName" | "bio" | "banners"> & { instagram: string },
  categories: string[],
  products: [title: string, price: number, image: string, categoryIndex: number, description: string][]
): ShopPageData {
  const cats: ShopCategory[] = categories.map((name, i) => ({ id: `${templateId}-cat-${i}`, name }));
  const items: ShopProduct[] = products.map(([title, price, image, categoryIndex, description], i) => ({
    id: `${templateId}-product-${i}`,
    title,
    price,
    imageUrl: `/demo/${image}.jpg`,
    images: [`/demo/${image}.jpg`],
    description,
    categoryId: cats[categoryIndex].id,
    category: cats[categoryIndex],
  }));

  return {
    id: `demo-${templateId}`,
    username: `demo-${templateId}`,
    name: shop.shopName,
    shopName: shop.shopName,
    bio: shop.bio,
    image: null,
    whatsappPhone: null,
    instagram: shop.instagram,
    banners: shop.banners.map((b) => `/demo/${b}.jpg`),
    products: items,
  };
}

const SHOP_DEMOS: Record<string, ShopPageData> = {
  boutique: demoShop(
    "boutique",
    {
      shopName: "Nar Atelye",
      bio: "Şəkidə əl ilə hazırlanan keramika, soya şamları və hədiyyə dəstləri. Bakı daxilində 24 saata çatdırılma.",
      banners: ["nar-banner", "nar-banner-2"],
      instagram: "nar.atelye",
    },
    ["Keramika", "Şamlar", "Hədiyyə dəstləri"],
    [
      ["Əl işi fincan dəsti", 46.5, "nar-fincan", 0, "Dörd ədəd şirlənmiş gil fincan. Hər biri fərqli naxışla bişirilir."],
      ["Dəniz mavisi boşqablar", 72, "nar-boshqab", 0, "Altı nəfərlik boşqab dəsti, qabyuyan maşına davamlıdır."],
      ["Tutqun gil vaza", 38, "nar-vaza", 0, "Quru çiçəklər üçün dar boğazlı, 24 sm hündürlükdə vaza."],
      ["Vanil və sidr şamı", 19.9, "nar-sham", 1, "Soya mumu, pambıq fitil, təxminən 40 saat yanma müddəti."],
      ["Darçınlı qış şamı", 21.5, "nar-sham-2", 1, "Şüşə qabda, taxta qapaqla. Darçın və portağal qabığı ətri."],
      ["Bayram hədiyyə qutusu", 64, "nar-hediyye", 2, "Fincan, şam və əl ilə yazılmış təbrik kartı bir qutuda."],
    ]
  ),
  noir: demoShop(
    "noir",
    {
      shopName: "Zərif Zərgərlik",
      bio: "Sifarişlə hazırlanan üzüklər, mirvari boyunbağılar və saatlar. Hər məmulat sertifikatla təqdim olunur.",
      banners: ["zer-banner"],
      instagram: "zerif.zergerlik",
    },
    ["Üzüklər", "Boyunbağılar", "Sırğa və qolbaqlar", "Saatlar"],
    [
      ["Brilyant qaşlı üzük", 1840, "zer-uzuk", 0, "0.7 karat mərkəzi daş, ağ qızıl çərçivə. Ölçü sifarişə görə uyğunlaşdırılır."],
      ["Təbii mirvari boyunbağı", 615, "zer-mirvari", 1, "7 mm şirin su mirvarisi, gümüş qıfıl. Uzunluq 45 sm."],
      ["Sapfir sırğalar", 428, "zer-sirga", 2, "Damla formalı mavi daşlar, əl ilə düzülmüş kristal çərçivə."],
      ["Qızılı hörmə qolbaq", 372, "zer-qolbaq", 2, "Çəhrayı qızıl örtük, tənzimlənən qıfıl."],
      ["Ağ keramik saat", 289, "zer-saat", 3, "Kvars mexanizm, sapfir şüşə, silikon kəmər."],
    ]
  ),
  minimal: demoShop(
    "minimal",
    {
      shopName: "Sadə",
      bio: "Gündəlik geyim üçün az, amma uzunömürlü parçalar. Bakıda tikilir, kiçik partiyalarla satılır.",
      banners: [],
      instagram: "sade.geyim",
    },
    ["Üst geyim", "Köynək və hudi", "Aksesuar"],
    [
      ["Kərpic rəngli bomber", 119, "sade-godekce", 0, "Suya davamlı parça, iki daxili cib. Ölçülər: S, M, L, XL."],
      ["Toxunma ponço", 84, "sade-ponco", 0, "Pambıq iplikdən əl toxuması, saçaqlı ətək."],
      ["Ağ pambıq köynək", 27.5, "sade-koynek", 1, "220 qramlıq sıx pambıq, yuyulduqdan sonra formasını saxlayır."],
      ["Boz hudi", 68, "sade-hudi", 1, "İçi yumşaq astarlı, geniş kapüşon."],
      ["Şəhər bel çantası", 92, "sade-canta", 2, "15 düymlük noutbuk bölməsi, su keçirməyən fermuar."],
      ["Qara günəş eynəyi", 54, "sade-eynek", 2, "Polarizasiyalı linza, UV400 qoruma."],
    ]
  ),
  mozaika: demoShop(
    "mozaika",
    {
      shopName: "Gülçin Çiçək Evi",
      bio: "Hər səhər yığılan təzə buketlər və sifarişlə bişirilən tortlar. Eyni gün çatdırılma saat 18:00-a qədər.",
      banners: ["gul-banner"],
      instagram: "gulcin.cicek",
    },
    ["Buketlər", "Şirniyyat"],
    [
      ["Bağ gülləri buketi", 58, "gul-buket", 0, "Qızılgül, pion və evkalipt. Kağız bükümdə, lentlə."],
      ["Çəhrayı lalələr", 34.5, "gul-lale", 0, "On beş ədəd Hollandiya laləsi."],
      ["Ürək formalı kompozisiya", 76, "gul-urek", 0, "Qarışıq mövsümi çiçəklərdən qutu kompozisiyası."],
      ["Şokoladlı tort", 49, "gul-tort", 1, "Belçika şokoladı və kakao kremi, 1.2 kq."],
      ["Çiyələkli kapkeyklər", 22.8, "gul-kapkeyk", 1, "Altı ədəd, təzə çiyələk və vanil kremi ilə."],
    ]
  ),
  "klassik-premium": demoShop(
    "klassik-premium",
    {
      shopName: "Ev Sandığı",
      bio: "Evə rahatlıq gətirən qab-qacaq, şam, çiçək və hədiyyələr. Bakı daxilində eyni gün, bölgələrə poçtla çatdırılma.",
      banners: ["nar-banner-2", "nar-banner"],
      instagram: "ev.sandigi",
    },
    ["Mətbəx", "Dekor", "Hədiyyə", "Çiçək"],
    [
      ["Gil fincan dəsti", 46.5, "nar-fincan", 0, "Dörd ədəd şirlənmiş gil fincan."],
      ["Mavi boşqab dəsti", 72, "nar-boshqab", 0, "Altı nəfərlik, qabyuyan maşına davamlı."],
      ["Dar boğazlı vaza", 38, "nar-vaza", 1, "Quru çiçəklər üçün 24 sm vaza."],
      ["Vanil şamı", 19.9, "nar-sham", 1, "Soya mumu, təxminən 40 saat."],
      ["Darçın şamı", 21.5, "nar-sham-2", 1, "Şüşə qabda, taxta qapaqla."],
      ["Bayram qutusu", 64, "nar-hediyye", 2, "Fincan, şam və təbrik kartı."],
      ["Ürək kompozisiyası", 76, "gul-urek", 2, "Mövsümi çiçəklərdən qutu."],
      ["Bağ gülləri", 58, "gul-buket", 3, "Qızılgül, pion və evkalipt."],
      ["Çəhrayı lalələr", 34.5, "gul-lale", 3, "On beş ədəd lalə."],
      ["Şokoladlı tort", 49, "gul-tort", 2, "Belçika şokoladı, 1.2 kq."],
      ["Çiyələkli kapkeyk", 22.8, "gul-kapkeyk", 2, "Altı ədədlik qutu."],
      ["Təzə kənd çörəyi", 6.4, "kafe-corek", 0, "Tam taxıllı, gündəlik bişirilir."],
    ]
  ),
  menyu: demoShop(
    "menyu",
    {
      shopName: "Künc Kafe",
      bio: "Səhər yeməyi, odun sobasında pizza və öz qovurduğumuz qəhvə. Hər gün 09:00–23:00.",
      banners: ["kafe-banner"],
      instagram: "kunc.kafe",
    },
    ["Səhər yeməyi", "Pizza və salat", "Şirniyyat", "İsti içkilər"],
    [
      ["Banan pankeyk", 11.9, "kafe-pankeyk", 0, "Altı qat pankeyk, banan, qoz və ağcaqayın şərbəti."],
      ["Çörək səbəti", 7.2, "kafe-corek", 0, "Üç növ isti çörək, yağ və bal ilə."],
      ["Dörd pendirli pizza", 18.5, "kafe-pizza", 1, "Mozzarella, parmezan, qorqonzola və kənd pendiri."],
      ["Toyuqlu pizza", 17, "kafe-pizza-2", 1, "Hisə verilmiş toyuq, qırmızı soğan, keşniş."],
      ["Qızılbalıq boul", 16.8, "kafe-salat", 1, "Qızılbalıq, yumurta, qarğıdalı, qırmızı kələm."],
      ["Şokoladlı donat", 4.9, "kafe-donat", 2, "Tünd şokolad qlazuru və rəngli səpmə."],
      ["Şokoladlı tort dilimi", 7.5, "gul-tort", 2, "Kakao kremi və Belçika şokoladı."],
      ["Südlü çay və kuki", 6.5, "kafe-latte", 3, "Südlü çay, iki ədəd şokoladlı kuki ilə."],
    ]
  ),
  vitrin: demoShop(
    "vitrin",
    {
      shopName: "Hər Şey Bazarı",
      bio: "Geyim, ev əşyaları, aksesuar və hədiyyələr bir ünvanda. 50 AZN-dən yuxarı sifarişə çatdırılma pulsuzdur.",
      banners: [],
      instagram: "hersey.bazari",
    },
    ["Ev və mətbəx", "Geyim", "Aksesuar", "Çiçək və şirniyyat", "Qida"],
    [
      ["Gil fincan dəsti, 4 ədəd", 46.5, "nar-fincan", 0, "Şirlənmiş gil."],
      ["Mavi boşqab dəsti", 72, "nar-boshqab", 0, "Altı nəfərlik."],
      ["Tutqun gil vaza", 38, "nar-vaza", 0, "24 sm."],
      ["Vanil və sidr şamı", 19.9, "nar-sham", 0, "40 saat yanır."],
      ["Darçınlı qış şamı", 21.5, "nar-sham-2", 0, "Şüşə qabda."],
      ["Bayram hədiyyə qutusu", 64, "nar-hediyye", 0, "Hazır hədiyyə."],
      ["Kərpic rəngli bomber", 119, "sade-godekce", 1, "S–XL."],
      ["Toxunma ponço", 84, "sade-ponco", 1, "Əl toxuması."],
      ["Ağ pambıq köynək", 27.5, "sade-koynek", 1, "220 qram pambıq."],
      ["Boz hudi", 68, "sade-hudi", 1, "Astarlı."],
      ["Şəhər bel çantası", 92, "sade-canta", 2, "15 düym noutbuk bölməsi."],
      ["Qara günəş eynəyi", 54, "sade-eynek", 2, "UV400."],
      ["Mirvari boyunbağı", 615, "zer-mirvari", 2, "45 sm."],
      ["Hörmə qolbaq", 372, "zer-qolbaq", 2, "Tənzimlənən qıfıl."],
      ["Ağ keramik saat", 289, "zer-saat", 2, "Kvars mexanizm."],
      ["Bağ gülləri buketi", 58, "gul-buket", 3, "Kağız bükümdə."],
      ["Çəhrayı lalələr", 34.5, "gul-lale", 3, "15 ədəd."],
      ["Ürək kompozisiyası", 76, "gul-urek", 3, "Qutuda."],
      ["Şokoladlı tort", 49, "gul-tort", 3, "1.2 kq."],
      ["Çiyələkli kapkeyk", 22.8, "gul-kapkeyk", 3, "6 ədəd."],
      ["Kənd çörəyi", 6.4, "kafe-corek", 4, "Tam taxıllı."],
      ["Hazır pizza", 14.9, "kafe-pizza", 4, "Dondurulmuş, 450 q."],
      ["Donat qutusu", 13.5, "kafe-donat", 4, "3 ədəd."],
    ]
  ),
};

/** Link-in-bio temalarının nümunə profili: avatar 3D stikerdir, məhsullar istəyə bağlıdır. */
function bioDemo(
  templateId: string,
  profile: { name: string; bio: string; avatar: string; instagram?: string; tiktok?: string; youtube?: string; facebook?: string },
  products: [title: string, price: number, image: string, description: string][] = []
): ShopPageData {
  const category: ShopCategory = { id: `${templateId}-cat-0`, name: "Məhsullar" };
  return {
    id: `demo-${templateId}`,
    username: `demo-${templateId}`,
    name: profile.name,
    shopName: profile.name,
    bio: profile.bio,
    image: `/themes/${profile.avatar}.png`,
    whatsappPhone: null,
    instagram: profile.instagram,
    tiktok: profile.tiktok,
    youtube: profile.youtube,
    facebook: profile.facebook,
    banners: [],
    products: products.map(([title, price, image, description], i) => ({
      id: `${templateId}-product-${i}`,
      title,
      price,
      imageUrl: `/demo/${image}.jpg`,
      images: [`/demo/${image}.jpg`],
      description,
      categoryId: category.id,
      category,
    })),
  };
}

const BIO_DEMOS: Record<string, ShopPageData> = {
  "tema-gul": bioDemo(
    "tema-gul",
    { name: "Aysel Flowers", bio: "Hər buket bir hekayədir 🌸 Bakı daxilində 2 saata çatdırılma.", avatar: "rose", instagram: "aysel.flowers", tiktok: "aysel.flowers" },
    [
      ["Bağ gülləri buketi", 58, "gul-buket", "Qızılgül, pion və evkalipt. Kağız bükümdə, lentlə."],
      ["Çəhrayı lalələr", 34.5, "gul-lale", "On beş ədəd Hollandiya laləsi."],
      ["Ürək kompozisiyası", 76, "gul-urek", "Qarışıq mövsümi çiçəklərdən qutu kompozisiyası."],
      ["Çiyələkli kapkeyk", 22.8, "gul-kapkeyk", "Altı ədəd, təzə çiyələk və vanil kremi ilə."],
    ]
  ),
  "tema-teddy": bioDemo(
    "tema-teddy",
    { name: "Teddy Hədiyyə", bio: "Sevdiklərinizə yumşaq sürprizlər 🧸 Qablaşdırma hədiyyədir.", avatar: "teddy_bear", instagram: "teddy.hediyye", tiktok: "teddy.hediyye", youtube: "teddyhediyye" },
    [
      ["Bayram hədiyyə qutusu", 64, "nar-hediyye", "Fincan, şam və əl ilə yazılmış təbrik kartı bir qutuda."],
      ["Ürək qutusu", 76, "gul-urek", "Çiçək və şirniyyatla bəzədilmiş sürpriz qutu."],
      ["Donat dəsti", 13.5, "kafe-donat", "Üç rəngli şirli donat."],
    ]
  ),
  "tema-kepenek": bioDemo(
    "tema-kepenek",
    { name: "Nərmin Beauty", bio: "Təbii qulluq, sakit ritual 🦋 Hər həftə yeni video.", avatar: "butterfly", instagram: "nermin.beauty", youtube: "nerminbeauty", tiktok: "nermin.beauty" },
    [
      ["Çəhrayı lalələr", 34.5, "gul-lale", "Masanız üçün yaz təravəti."],
      ["Gil vaza", 38, "nar-vaza", "Quru çiçəklər üçün dar boğazlı vaza."],
    ]
  ),
  "tema-suret": bioDemo("tema-suret", {
    name: "Speed Life",
    bio: "Drive your dream 🏁 Tüninq, track day və gecə sürüşləri.",
    avatar: "racing_car",
    youtube: "speedlife",
    instagram: "speed.life.az",
    tiktok: "speedlife",
  }),
  "tema-gamer": bioDemo("tema-gamer", {
    name: "Kamran Plays",
    bio: "Hər axşam 21:00-da canlı yayım 🎮 Valorant · CS2 · Minecraft",
    avatar: "alien_monster",
    youtube: "kamranplays",
    tiktok: "kamranplays",
    instagram: "kamran.plays",
  }),
  "tema-ay": bioDemo("tema-ay", {
    name: "Moonlight",
    bio: "Dream big, shine softly ✨ Şeirlər, musiqi və gecə fikirləri.",
    avatar: "crescent_moon",
    instagram: "moonlight.az",
    tiktok: "moonlight.az",
    youtube: "moonlightaz",
  }),
  "tema-romantik": bioDemo(
    "tema-romantik",
    { name: "Sevgi Atelye", bio: "Sevgini xatırladan hədiyyələr 💗 Ad günü, nişan və toy üçün sifariş.", avatar: "heart_with_ribbon", instagram: "sevgi.atelye", tiktok: "sevgi.atelye" },
    [
      ["Ürək kompozisiyası", 76, "gul-urek", "Qutuda mövsümi çiçəklər."],
      ["Şokoladlı tort", 49, "gul-tort", "Belçika şokoladı, 1.2 kq."],
      ["Vanil şamı", 19.9, "nar-sham", "Soya mumu, 40 saat yanma."],
      ["Brilyant üzük", 1840, "zer-uzuk", "0.7 karat, ağ qızıl çərçivə."],
    ]
  ),
  "tema-luks": bioDemo(
    "tema-luks",
    { name: "Luxury Life", bio: "Be the best 👑 Sertifikatlı zərgərlik və saatlar.", avatar: "gem_stone", instagram: "luxury.life.az", facebook: "luxurylifeaz" },
    [
      ["Brilyant qaşlı üzük", 1840, "zer-uzuk", "0.7 karat mərkəzi daş, ağ qızıl çərçivə."],
      ["Təbii mirvari boyunbağı", 615, "zer-mirvari", "7 mm şirin su mirvarisi."],
      ["Ağ keramik saat", 289, "zer-saat", "Kvars mexanizm, sapfir şüşə."],
      ["Sapfir sırğalar", 428, "zer-sirga", "Damla formalı mavi daşlar."],
    ]
  ),
  "tema-magaza": bioDemo(
    "tema-magaza",
    { name: "Sadə Butik", bio: "Gündəlik geyim, kiçik partiyalar 🛍️ Bakıda pulsuz çatdırılma.", avatar: "shopping_bags", instagram: "sade.butik", tiktok: "sade.butik" },
    [
      ["Oversize hudi", 69, "sade-hudi", "Pambıq, unisex, dörd rəng."],
      ["Dəri çanta", 120, "sade-canta", "Əl işi, tənzimlənən qayış."],
      ["Günəş eynəyi", 45, "sade-eynek", "UV400 qoruma."],
      ["Kətan köynək", 54, "sade-koynek", "Yay üçün yüngül kətan."],
    ]
  ),
};

/** Peşəkar şablonların nümunə profili: avatar və üz şəkli real fotodur. */
function proDemo(
  templateId: string,
  profile: { name: string; bio: string; image: string; banner?: string; instagram?: string; tiktok?: string; youtube?: string; facebook?: string },
  products: [title: string, price: number, image: string, description: string, category?: string][]
): ShopPageData {
  // Kateqoriya yazılıbsa məhsullar ona görə qruplaşır (rəf və filtrlər üçün).
  const categories = new Map<string, ShopCategory>();
  const categoryOf = (name = "Məhsullar") => {
    if (!categories.has(name)) categories.set(name, { id: `${templateId}-cat-${categories.size}`, name });
    return categories.get(name)!;
  };
  const base = bioDemo(templateId, { ...profile, avatar: "sparkles" }, []);
  return {
    ...base,
    image: `/demo/${profile.image}.jpg`,
    whatsappPhone: "994501234567",
    banners: profile.banner ? [`/demo/${profile.banner}.jpg`] : [],
    products: products.map(([title, price, image, description, cat], i) => {
      const category = categoryOf(cat);
      return {
        id: `${templateId}-product-${i}`,
        title,
        price,
        imageUrl: `/demo/${image}.jpg`,
        images: [`/demo/${image}.jpg`],
        description,
        categoryId: category.id,
        category,
        // Nümunədə ilk üç məhsul "Seçilmiş" sliderində göstərilir.
        featured: i < 3,
      };
    }),
  };
}

const PRO_DEMOS: Record<string, ShopPageData> = {
  "gift-gul-butiki": proDemo(
    "gift-gul-butiki",
    { name: "Aysel Flowers", bio: "Hər buket bir hekayədir. Bakı daxilində 2 saata çatdırılma.", image: "gul-buket", banner: "gul-banner", instagram: "aysel.flowers", tiktok: "aysel.flowers" },
    [
      ["Bağ gülləri buketi", 58, "gul-buket", "Qızılgül, pion və evkalipt. Kağız bükümdə.", "Buketlər"],
      ["Ürək kompozisiyası", 76, "gul-urek", "Qutuda mövsümi çiçəklər.", "Kompozisiyalar"],
      ["Çəhrayı lalələr", 34.5, "gul-lale", "On beş ədəd Hollandiya laləsi.", "Buketlər"],
      ["Vanil şamı", 19.9, "nar-sham", "Buketə əlavə hədiyyə.", "Əlavələr"],
      ["Çiyələkli kapkeyk", 22.8, "gul-kapkeyk", "Altı ədəd, vanil kremi ilə.", "Əlavələr"],
    ]
  ),
  "gift-hediyye-qutusu": proDemo(
    "gift-hediyye-qutusu",
    { name: "Sürpriz Qutu", bio: "Hazır və fərdi hədiyyə qutuları. Qablaşdırma və təbrik kartı pulsuzdur.", image: "nar-hediyye", banner: "nar-banner", instagram: "surpriz.qutu", tiktok: "surpriz.qutu" },
    [
      ["Bayram hədiyyə qutusu", 64, "nar-hediyye", "Fincan, şam və təbrik kartı bir qutuda.", "Qutular"],
      ["Ürək qutusu", 76, "gul-urek", "Çiçək və şirniyyatla sürpriz qutu.", "Qutular"],
      ["Aromatik şam dəsti", 29.9, "nar-sham-2", "Üç ətir, soya mumu.", "Əlavələr"],
      ["Əl işi fincan", 18, "nar-fincan", "Şirli keramika, 250 ml.", "Əlavələr"],
      ["Donat qutusu", 13.5, "kafe-donat", "Üç rəngli şirli donat.", "Şirniyyat"],
      ["Şokoladlı tort", 49, "gul-tort", "1.2 kq, Belçika şokoladı.", "Şirniyyat"],
    ]
  ),
  "gift-cicek-vitrini": proDemo(
    "gift-cicek-vitrini",
    { name: "Gül Evi", bio: "Hər gün təzə çiçək. Sifariş 09:00–22:00, çatdırılma bütün Bakı üzrə.", image: "gul-lale", banner: "gul-banner", instagram: "gul.evi", facebook: "gulevi" },
    [
      ["Bağ gülləri buketi", 58, "gul-buket", "Qızılgül, pion və evkalipt.", "Buketlər"],
      ["Çəhrayı lalələr", 34.5, "gul-lale", "On beş ədəd lalə.", "Buketlər"],
      ["Ürək kompozisiyası", 76, "gul-urek", "Qutuda mövsümi çiçəklər.", "Kompozisiyalar"],
      ["Gil vazada quru gül", 45, "nar-vaza", "Uzun ömürlü kompozisiya.", "Kompozisiyalar"],
      ["Çiyələkli kapkeyk", 22.8, "gul-kapkeyk", "Buketə şirin əlavə.", "Əlavələr"],
      ["Vanil şamı", 19.9, "nar-sham", "40 saat yanma.", "Əlavələr"],
    ]
  ),
  "gift-sevgi": proDemo(
    "gift-sevgi",
    { name: "Sevgi Atelye", bio: "Sevgini xatırladan hədiyyələr. Ad günü, nişan və yubiley üçün sifariş.", image: "gul-urek", banner: "gul-banner", instagram: "sevgi.atelye", tiktok: "sevgi.atelye" },
    [
      ["Ürək kompozisiyası", 76, "gul-urek", "Qutuda qırmızı güllər.", "Çiçəklər"],
      ["Brilyant üzük", 1840, "zer-uzuk", "0.7 karat, ağ qızıl.", "Zərgərlik"],
      ["Mirvari boyunbağı", 615, "zer-mirvari", "7 mm şirin su mirvarisi.", "Zərgərlik"],
      ["Şokoladlı tort", 49, "gul-tort", "Belçika şokoladı, 1.2 kq.", "Şirniyyat"],
      ["Bağ gülləri buketi", 58, "gul-buket", "Qızılgül və pion.", "Çiçəklər"],
    ]
  ),
  "gift-shirin": proDemo(
    "gift-shirin",
    { name: "Şirin Künc", bio: "Ev şirniyyatı, tort və hədiyyə qutuları. Sifariş 1 gün əvvəldən.", image: "gul-kapkeyk", banner: "gul-tort", instagram: "shirin.kunc", tiktok: "shirin.kunc" },
    [
      ["Şokoladlı tort", 49, "gul-tort", "1.2 kq, Belçika şokoladı.", "Tortlar"],
      ["Çiyələkli kapkeyk", 22.8, "gul-kapkeyk", "Altı ədəd.", "Tortlar"],
      ["Pankeyk dəsti", 9.9, "kafe-pankeyk", "Giləmeyvə ilə.", "Tortlar"],
      ["Donat qutusu", 13.5, "kafe-donat", "Üç rəngli şirli donat.", "Hədiyyə qutuları"],
      ["Bayram qutusu", 64, "nar-hediyye", "Şirniyyat və şam.", "Hədiyyə qutuları"],
      ["Ürək kompozisiyası", 76, "gul-urek", "Çiçək və şirniyyat.", "Hədiyyə qutuları"],
      ["Çəhrayı lalələr", 34.5, "gul-lale", "Hədiyyəyə əlavə buket.", "Çiçəklər"],
      ["Bağ gülləri buketi", 58, "gul-buket", "Qızılgül və pion.", "Çiçəklər"],
    ]
  ),
  "gift-bahar": proDemo(
    "gift-bahar",
    { name: "Bahar Çiçəkləri", bio: "Mövsümi lalə, nərgiz və pion. Novruz üçün xüsusi kolleksiya.", image: "gul-lale", banner: "gul-banner", instagram: "bahar.cicek" },
    [
      ["Çəhrayı lalələr", 34.5, "gul-lale", "On beş ədəd Hollandiya laləsi.", "Buketlər"],
      ["Bağ gülləri buketi", 58, "gul-buket", "Pion və evkalipt.", "Buketlər"],
      ["Gil vazada kompozisiya", 45, "nar-vaza", "Masa üçün.", "Kompozisiyalar"],
      ["Ürək kompozisiyası", 76, "gul-urek", "Mövsümi çiçəklər.", "Kompozisiyalar"],
    ]
  ),
  "gift-luks": proDemo(
    "gift-luks",
    { name: "Zər Hədiyyə", bio: "Sertifikatlı zərgərlik və saatlar. Hədiyyə qablaşdırması daxildir.", image: "zer-uzuk", banner: "zer-banner", instagram: "zer.hediyye", facebook: "zerhediyye" },
    [
      ["Brilyant üzük", 1840, "zer-uzuk", "0.7 karat, ağ qızıl çərçivə.", "Üzüklər"],
      ["Mirvari boyunbağı", 615, "zer-mirvari", "7 mm şirin su mirvarisi.", "Boyunbağılar"],
      ["Keramik saat", 289, "zer-saat", "Kvars mexanizm, sapfir şüşə.", "Saatlar"],
      ["Sapfir sırğalar", 428, "zer-sirga", "Damla formalı mavi daşlar.", "Sırğalar"],
      ["Qızıl qolbaq", 540, "zer-qolbaq", "585 əyar, incə toxuma.", "Qolbaqlar"],
    ]
  ),
  "gift-ad-gunu": proDemo(
    "gift-ad-gunu",
    { name: "Bayram Evi", bio: "Ad günü tortları, hədiyyə dəstləri və bəzək. Bakıda eyni gün çatdırılma.", image: "gul-tort", banner: "nar-banner-2", instagram: "bayram.evi", tiktok: "bayram.evi", youtube: "bayramevi" },
    [
      ["Şokoladlı tort", 49, "gul-tort", "1.2 kq, yazı pulsuz.", "Tortlar"],
      ["Kapkeyk dəsti", 22.8, "gul-kapkeyk", "Altı ədəd.", "Tortlar"],
      ["Donat qutusu", 13.5, "kafe-donat", "Uşaqlar üçün.", "Tortlar"],
      ["Bayram hədiyyə qutusu", 64, "nar-hediyye", "Fincan, şam və kart.", "Hədiyyə dəstləri"],
      ["Şam dəsti", 29.9, "nar-sham-2", "Üç ətir.", "Hədiyyə dəstləri"],
      ["Çəhrayı lalələr", 34.5, "gul-lale", "Ad günü buketi.", "Çiçəklər"],
    ]
  ),
  "gift-florist-jurnal": proDemo(
    "gift-florist-jurnal",
    { name: "Pion Studio", bio: "Florist studiyası. Toy, nişan və tədbir dekoru.", image: "gul-buket", banner: "gul-banner", instagram: "pion.studio", facebook: "pionstudio" },
    [
      ["Bağ gülləri buketi", 58, "gul-buket", "Qızılgül, pion və evkalipt.", "Buketlər"],
      ["Çəhrayı lalələr", 34.5, "gul-lale", "On beş ədəd lalə.", "Buketlər"],
      ["Ürək kompozisiyası", 76, "gul-urek", "Qutuda mövsümi çiçəklər.", "Kompozisiyalar"],
      ["Gil vaza", 38, "nar-vaza", "Quru çiçəklər üçün.", "Vazalar"],
    ]
  ),
  "gift-usaq": proDemo(
    "gift-usaq",
    { name: "Balaca Sevinc", bio: "Uşaq hədiyyələri və şirin dəstlər. Hər sifarişə şar hədiyyə.", image: "kafe-donat", banner: "gul-kapkeyk", instagram: "balaca.sevinc", tiktok: "balaca.sevinc" },
    [
      ["Donat qutusu", 13.5, "kafe-donat", "Üç rəngli şirli donat.", "Şirniyyat"],
      ["Kapkeyk dəsti", 22.8, "gul-kapkeyk", "Altı ədəd.", "Şirniyyat"],
      ["Hədiyyə qutusu", 64, "nar-hediyye", "Sürpriz dəst.", "Hədiyyə qutuları"],
      ["Pankeyk", 9.9, "kafe-pankeyk", "Giləmeyvə ilə.", "Şirniyyat"],
    ]
  ),
  "gift-konfet": proDemo(
    "gift-konfet",
    { name: "Konfet Evi", bio: "Əl işi konfet, şokolad və şirin hədiyyə qutuları. Hər qutuya ad yazırıq.", image: "kafe-donat", banner: "gul-tort", instagram: "konfet.evi", tiktok: "konfet.evi" },
    [
      ["Şokoladlı tort", 49, "gul-tort", "Belçika şokoladı, 1.2 kq.", "Şokolad"],
      ["Donat qutusu", 13.5, "kafe-donat", "Üç rəngli şirli donat.", "Qutular"],
      ["Çiyələkli kapkeyk", 22.8, "gul-kapkeyk", "Altı ədəd, vanil kremi.", "Qutular"],
      ["Bayram şirniyyat qutusu", 64, "nar-hediyye", "Konfet, şam və təbrik kartı.", "Hədiyyə dəstləri"],
      ["Pankeyk dəsti", 9.9, "kafe-pankeyk", "Giləmeyvə və bal ilə.", "Şokolad"],
    ]
  ),
  "gift-piknik": proDemo(
    "gift-piknik",
    { name: "Səbət Studio", bio: "Səhər yeməyi və piknik səbətləri. Sevdiklərinizə dadlı sürpriz.", image: "kafe-pankeyk", banner: "kafe-banner", instagram: "sebet.studio", tiktok: "sebet.studio" },
    [
      ["Səhər yeməyi səbəti", 39, "kafe-pankeyk", "Pankeyk, giləmeyvə, bal və qəhvə.", "Səbətlər"],
      ["Latte dəsti", 14, "kafe-latte", "İki latte və ev peçenyesi.", "Səbətlər"],
      ["Çörək səbəti", 18.5, "kafe-corek", "Təzə çörək və kruassanlar.", "Səbətlər"],
      ["Çiyələkli kapkeyk", 22.8, "gul-kapkeyk", "Altı ədəd.", "Şirniyyat"],
      ["Çəhrayı lalələr", 34.5, "gul-lale", "Səbətə əlavə buket.", "Əlavələr"],
    ]
  ),
  "gift-yeni-il": proDemo(
    "gift-yeni-il",
    { name: "Qış Nağılı", bio: "Yeni il hədiyyələri, şamlar və bayram dəstləri. 31 dekabra qədər çatdırılma.", image: "nar-sham", banner: "nar-banner-2", instagram: "qis.nagili", facebook: "qisnagili" },
    [
      ["Yeni il hədiyyə qutusu", 64, "nar-hediyye", "Fincan, şam və bayram kartı.", "Hədiyyə qutuları"],
      ["Aromatik şam dəsti", 29.9, "nar-sham-2", "Darçın, portağal və şam iyi.", "Şamlar"],
      ["Vanil şamı", 19.9, "nar-sham", "40 saat yanma.", "Şamlar"],
      ["Əl işi fincan", 18, "nar-fincan", "Qış naxışlı keramika.", "Hədiyyə qutuları"],
      ["Şokoladlı tort", 49, "gul-tort", "Bayram süfrəsi üçün.", "Şirniyyat"],
    ]
  ),
  "gift-gece-bagi": proDemo(
    "gift-gece-bagi",
    { name: "Gecə Bağı", bio: "Axşam çatdırılması ilə romantik sürprizlər. 18:00–02:00 arası.", image: "gul-urek", banner: "gul-banner", instagram: "gece.bagi", tiktok: "gece.bagi" },
    [
      ["Ürək kompozisiyası", 76, "gul-urek", "Qırmızı güllər qutuda.", "Sürprizlər"],
      ["Aromatik şam dəsti", 29.9, "nar-sham-2", "Romantik axşam üçün.", "Sürprizlər"],
      ["Mirvari boyunbağı", 615, "zer-mirvari", "7 mm şirin su mirvarisi.", "Zərgərlik"],
      ["Bağ gülləri buketi", 58, "gul-buket", "Qızılgül və pion.", "Çiçəklər"],
    ]
  ),
  "gift-nar": proDemo(
    "gift-nar",
    { name: "Nar Suvenir", bio: "Milli motivli hədiyyələr və Novruz xonçası. Turistlər üçün xüsusi qablaşdırma.", image: "nar-boshqab", banner: "nar-banner", instagram: "nar.suvenir", facebook: "narsuvenir" },
    [
      ["Naxışlı boşqab", 42, "nar-boshqab", "Əl ilə rənglənmiş nar motivi.", "Suvenirlər"],
      ["Əl işi fincan", 18, "nar-fincan", "Şirli keramika, 250 ml.", "Suvenirlər"],
      ["Novruz hədiyyə qutusu", 64, "nar-hediyye", "Şirniyyat, şam və kart.", "Novruz"],
      ["Gil vaza", 38, "nar-vaza", "Dar boğazlı, terrakota.", "Ev dekoru"],
      ["Vanil şamı", 19.9, "nar-sham", "Xonçaya əlavə.", "Novruz"],
    ]
  ),
  "gift-afisa": proDemo(
    "gift-afisa",
    { name: "Bayram Bazarı", bio: "Bu həftə bütün hədiyyə dəstlərinə 20% endirim! Stok məhduddur.", image: "nar-hediyye", banner: "nar-banner-2", instagram: "bayram.bazari", tiktok: "bayram.bazari" },
    [
      ["Bayram hədiyyə qutusu", 51, "nar-hediyye", "Endirimli qiymət.", "Endirimdə"],
      ["Şam dəsti", 23.9, "nar-sham-2", "Üç ətir.", "Endirimdə"],
      ["Çəhrayı lalələr", 34.5, "gul-lale", "On beş ədəd.", "Yeni"],
      ["Şokoladlı tort", 49, "gul-tort", "1.2 kq.", "Yeni"],
      ["Donat qutusu", 13.5, "kafe-donat", "Üç ədəd.", "Endirimdə"],
    ]
  ),
  "gift-mozaika": proDemo(
    "gift-mozaika",
    { name: "Hədiyyə Atelyesi", bio: "Konsept hədiyyə mağazası: dekor, aksesuar və çiçək bir yerdə.", image: "nar-vaza", banner: "nar-banner", instagram: "hediyye.atelyesi", tiktok: "hediyye.atelyesi" },
    [
      ["Gil vaza", 38, "nar-vaza", "Quru çiçəklər üçün.", "Dekor"],
      ["Bağ gülləri buketi", 58, "gul-buket", "Qızılgül və pion.", "Çiçəklər"],
      ["Dəri çanta", 120, "sade-canta", "Əl işi, natural dəri.", "Aksesuar"],
      ["Günəş eynəyi", 45, "sade-eynek", "UV400 qoruma.", "Aksesuar"],
      ["Aromatik şam dəsti", 29.9, "nar-sham-2", "Üç ətir.", "Dekor"],
      ["Sapfir sırğalar", 428, "zer-sirga", "Damla formalı.", "Aksesuar"],
    ]
  ),
  "gift-tebrik-karti": proDemo(
    "gift-tebrik-karti",
    { name: "Ad Yazılı Hədiyyə", bio: "Fincan, şam və qutulara ad və təbrik yazırıq. Hazır olma 1 gün.", image: "nar-fincan", banner: "nar-banner", instagram: "adyazili.hediyye", tiktok: "adyazili.hediyye" },
    [
      ["Ad yazılı fincan", 22, "nar-fincan", "İstədiyiniz ad və tarix.", "Fərdi hədiyyələr"],
      ["Ad yazılı şam", 24.9, "nar-sham", "Qapağa yazı ilə.", "Fərdi hədiyyələr"],
      ["Təbrik qutusu", 64, "nar-hediyye", "Kartda sizin mətniniz.", "Qutular"],
      ["Ürək qutusu", 76, "gul-urek", "Çiçək və not.", "Qutular"],
    ]
  ),
  "gift-butik-foto": proDemo(
    "gift-butik-foto",
    { name: "Lila Butik", bio: "Çiçək, şam və zərif aksesuarlar. Hər sifariş əl ilə bükülür.", image: "gul-buket", banner: "gul-banner", instagram: "lila.butik", facebook: "lilabutik" },
    [
      ["Bağ gülləri buketi", 58, "gul-buket", "Qızılgül, pion və evkalipt.", "Çiçəklər"],
      ["Çəhrayı lalələr", 34.5, "gul-lale", "On beş ədəd.", "Çiçəklər"],
      ["Mirvari boyunbağı", 615, "zer-mirvari", "Şirin su mirvarisi.", "Aksesuar"],
      ["Vanil şamı", 19.9, "nar-sham", "40 saat yanma.", "Ev"],
      ["Gil vaza", 38, "nar-vaza", "Quru çiçəklər üçün.", "Ev"],
    ]
  ),
  "gift-toy": proDemo(
    "gift-toy",
    { name: "Ağ Lent", bio: "Nişan və toy hədiyyələri, xonça bəzəyi. Fərdi dizayn üçün yazın.", image: "zer-uzuk", banner: "zer-banner", instagram: "ag.lent", facebook: "aglent" },
    [
      ["Nişan üzüyü", 1840, "zer-uzuk", "0.7 karat, ağ qızıl.", "Zərgərlik"],
      ["Mirvari boyunbağı", 615, "zer-mirvari", "Gəlin üçün.", "Zərgərlik"],
      ["Bağ gülləri buketi", 58, "gul-buket", "Gəlin buketi.", "Çiçəklər"],
      ["Gil vazada kompozisiya", 45, "nar-vaza", "Masa dekoru.", "Dekor"],
      ["Qızıl qolbaq", 540, "zer-qolbaq", "585 əyar.", "Zərgərlik"],
    ]
  ),
  "pro-editorial": proDemo(
    "pro-editorial",
    { name: "Nar Studio", bio: "Əl işi keramika və ev aksesuarları. Bakı, Sabunçu küç. 12", image: "nar-vaza", banner: "nar-banner", instagram: "nar.studio", facebook: "narstudio" },
    [
      ["Gil vaza", 38, "nar-vaza", "Quru çiçəklər üçün dar boğazlı vaza.", "Vazalar"],
      ["Əl işi fincan", 18, "nar-fincan", "Şirli keramika, 250 ml.", "Fincanlar"],
      ["Dekor boşqab", 32, "nar-boshqab", "Divar və masa üçün, 24 sm.", "Boşqablar"],
      ["Vanil şamı", 19.9, "nar-sham", "Soya mumu, 40 saat yanma.", "Şamlar"],
    ]
  ),
  "pro-cover": proDemo(
    "pro-cover",
    { name: "Kafe Nanə", bio: "Səhər qəhvəsi, təzə çörək və ev şirniyyatı. Hər gün 08:00–23:00.", image: "kafe-latte", banner: "kafe-banner", instagram: "kafe.nane", tiktok: "kafe.nane" },
    [
      ["Latte", 6.5, "kafe-latte", "İkiqat espresso, buxarlanmış süd.", "İçkilər"],
      ["Pankeyk", 9.9, "kafe-pankeyk", "Ağcaqayın şərbəti və giləmeyvə ilə.", "Səhər yeməyi"],
      ["Sezar salatı", 12.5, "kafe-salat", "Toyuq, parmezan, krutonlar.", "Salatlar"],
      ["Marqarita pizza", 14.9, "kafe-pizza", "Mozzarella, reyhan, pomidor sousu.", "Pizza"],
    ]
  ),
  "pro-bento": proDemo(
    "pro-bento",
    { name: "Sadə Studio", bio: "Minimal gündəlik geyim. Kiçik partiyalar, keyfiyyətli parça.", image: "sade-koynek", banner: "sade-ponco", instagram: "sade.studio", tiktok: "sade.studio", youtube: "sadestudio" },
    [
      ["Oversize hudi", 69, "sade-hudi", "Pambıq, unisex, dörd rəng.", "Geyim"],
      ["Dəri çanta", 120, "sade-canta", "Əl işi, tənzimlənən qayış.", "Aksesuar"],
      ["Günəş eynəyi", 45, "sade-eynek", "UV400 qoruma.", "Aksesuar"],
      ["Kətan köynək", 54, "sade-koynek", "Yay üçün yüngül kətan.", "Geyim"],
    ]
  ),
  "pro-glass": proDemo(
    "pro-glass",
    { name: "Aysel Flowers", bio: "Hər buket bir hekayədir. Bakı daxilində 2 saata çatdırılma.", image: "gul-buket", banner: "gul-banner", instagram: "aysel.flowers", tiktok: "aysel.flowers" },
    [
      ["Bağ gülləri buketi", 58, "gul-buket", "Qızılgül, pion və evkalipt.", "Buketlər"],
      ["Çəhrayı lalələr", 34.5, "gul-lale", "On beş ədəd Hollandiya laləsi.", "Buketlər"],
      ["Ürək kompozisiyası", 76, "gul-urek", "Qutuda mövsümi çiçəklər.", "Kompozisiyalar"],
      ["Çiyələkli kapkeyk", 22.8, "gul-kapkeyk", "Altı ədəd, vanil kremi ilə.", "Şirniyyat"],
    ]
  ),
  "pro-noir": proDemo(
    "pro-noir",
    { name: "Zər Atelier", bio: "Sertifikatlı zərgərlik. Fərdi sifariş və qravüra.", image: "zer-uzuk", banner: "zer-banner", instagram: "zer.atelier", youtube: "zeratelier" },
    [
      ["Brilyant üzük", 1840, "zer-uzuk", "0.7 karat, ağ qızıl çərçivə.", "Üzüklər"],
      ["Mirvari boyunbağı", 615, "zer-mirvari", "7 mm şirin su mirvarisi.", "Boyunbağılar"],
      ["Keramik saat", 289, "zer-saat", "Kvars mexanizm, sapfir şüşə.", "Saatlar"],
      ["Qızıl qolbaq", 540, "zer-qolbaq", "585 əyar, incə toxuma.", "Qolbaqlar"],
    ]
  ),
  "pro-pastel": proDemo(
    "pro-pastel",
    { name: "Şirin Künc", bio: "Ev şirniyyatı və bayram tortları. Sifarişlər 1 gün əvvəldən.", image: "gul-kapkeyk", banner: "gul-tort", instagram: "shirin.kunc", tiktok: "shirin.kunc" },
    [
      ["Çiyələkli kapkeyk", 22.8, "gul-kapkeyk", "Altı ədəd.", "Tortlar"],
      ["Şokoladlı tort", 49, "gul-tort", "1.2 kq, Belçika şokoladı.", "Tortlar"],
      ["Donat qutusu", 13.5, "kafe-donat", "Üç rəngli şirli donat.", "Donatlar"],
      ["Pankeyk dəsti", 9.9, "kafe-pankeyk", "Giləmeyvə ilə.", "Səhər yeməyi"],
    ]
  ),
  "pro-poster": proDemo(
    "pro-poster",
    { name: "Urban Drop", bio: "Streetwear. Hər cümə yeni drop. Say məhduddur.", image: "sade-hudi", banner: "sade-godekce", instagram: "urban.drop", tiktok: "urban.drop", youtube: "urbandrop" },
    [
      ["Oversize hudi", 69, "sade-hudi", "Ağır pambıq, 400 qr.", "Hudilər"],
      ["Ponço", 85, "sade-ponco", "Su keçirməyən parça.", "Üst geyim"],
      ["Gödəkcə", 129, "sade-godekce", "Yüngül, qış üçün astarlı.", "Üst geyim"],
      ["Günəş eynəyi", 45, "sade-eynek", "UV400 qoruma.", "Aksesuar"],
    ]
  ),
  "pro-card": proDemo(
    "pro-card",
    { name: "Gül Evi", bio: "Florist və dekorator. Toy, nişan və korporativ tədbirlərin bəzədilməsi.", image: "gul-lale", banner: "nar-banner-2", instagram: "gul.evi", facebook: "gulevi" },
    [
      ["Gəlin buketi", 120, "gul-buket", "Fərdi dizayn, məsləhət daxil.", "Toy"],
      ["Masa kompozisiyası", 45, "gul-urek", "Tədbir masaları üçün.", "Tədbir"],
      ["Şam dekoru", 19.9, "nar-sham-2", "Aromatik şamlar dəsti.", "Dekor"],
    ]
  ),
};

export function getShopDemo(templateId: string): ShopPageData | null {
  return SHOP_DEMOS[templateId] ?? BIO_DEMOS[templateId] ?? PRO_DEMOS[templateId] ?? null;
}

/** Şablon kartlarında göstərilən üz şəkli. */
export function getShopDemoCover(templateId: string): string | null {
  const demo = SHOP_DEMOS[templateId] ?? BIO_DEMOS[templateId] ?? PRO_DEMOS[templateId];
  return demo ? (demo.banners[0] ?? demo.products[0]?.imageUrl ?? null) : null;
}
