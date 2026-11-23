export type CategorySlug =
  | "face-care"
  | "body-care"
  | "scrubs-oils"
  | "care-sets";

export interface StoreCategory {
  id: string;
  number: string;
  name: string;
  slug: CategorySlug;
  tagline: string;
  description: string;
  badge: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  categorySlug: CategorySlug;
  categoryName: string;
  price: number;
  oldPrice?: number;
  rating: number;
  reviewsCount: number;
  size: string;
  skinType: string;
  badge?: string;
  image: string;
  benefits: string[];
  inStock: boolean;
}

export const STORE_CATEGORIES: StoreCategory[] = [
  {
    id: "cat-1",
    number: "01",
    name: "العناية بالوجه والبشرة",
    slug: "face-care",
    tagline: "إشراقة نقية وتوازن يومي",
    description:
      "تركيبات مركزة من السيروم والغسول وكريمات الترطيب والحماية المصممة لتجديد نضارة الوجه بعمق وأمان.",
    badge: "الأكثر طلباً",
  },
  {
    id: "cat-2",
    number: "02",
    name: "العناية بالجسم والترطيب",
    slug: "body-care",
    tagline: "نعومة حريرية تدوم 48 ساعة",
    description:
      "زبدة جسم غنية ولوشن سريع الامتصاص بتركيبات مغذية توحّد لون البشرة وتمنحك ترطيباً فائقاً بلا لزوجة.",
    badge: "ترطيب عميق",
  },
  {
    id: "cat-3",
    number: "03",
    name: "السكراب والزيوت الطبيعية",
    slug: "scrubs-oils",
    tagline: "تجديد فوري ولمعان طبيعي",
    description:
      "مقشرات ناعمة وزيوت نقية معصورة على البارد لإزالة الجلد الميت واستعادة مرونة ولمعان بشرتك الطبيعي.",
    badge: "نقاء طبيعي",
  },
  {
    id: "cat-4",
    number: "04",
    name: "مجموعات العناية والهدايا",
    slug: "care-sets",
    tagline: "روتين متكامل بتوفير حقيقي",
    description:
      "باكدجات فاخرة تجمع أهم خطوات روتينك اليومي في عبوات أنيقة مثالية للعناية الشخصية أو الإهداء.",
    badge: "توفير حتى 25%",
  },
];

export const MOCK_PRODUCTS: Product[] = [
  // ========= 01. العناية بالوجه والبشرة =========
  {
    id: "prod-fc-1",
    slug: "gold-vitamin-c-glow-serum",
    name: "سيروم فيتامين C الذهبي للنضارة",
    subtitle: "تفتيح فوري وتوحيد لون البشرة بتركيز 15%",
    categorySlug: "face-care",
    categoryName: "العناية بالوجه والبشرة",
    price: 480,
    oldPrice: 620,
    rating: 4.9,
    reviewsCount: 148,
    size: "30 مل",
    skinType: "جميع أنواع البشرة",
    badge: "الأكثر مبيعاً",
    image:
      "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=800&q=80",
    benefits: [
      "يعزز إشراقة البشرة ويقلل البقع الداكنة وآثار الإرهاق",
      "مدعّم بحمض الهيالورونيك وفيتامين E لمضاعفة الترطيب",
      "قوام خفيف سريع الامتصاص لا يترك أي أثر دهني",
    ],
    inStock: true,
  },
  {
    id: "prod-fc-2",
    slug: "hyaluronic-deep-hydra-serum",
    name: "سيروم الهيالورونيك المكثف للترطيب",
    subtitle: "امتلاء فوري وتقليل الخطوط الدقيقة",
    categorySlug: "face-care",
    categoryName: "العناية بالوجه والبشرة",
    price: 430,
    oldPrice: 540,
    rating: 4.8,
    reviewsCount: 112,
    size: "30 مل",
    skinType: "الجافة والمختلطة",
    badge: "جديد",
    image:
      "https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?auto=format&fit=crop&w=800&q=80",
    benefits: [
      "ثلاث جزيئات هيالورونيك لاختراق أعمق طبقات البشرة",
      "يعيد بناء حاجز البشرة ويحافظ على الرطوبة طوال اليوم",
      "خالٍ تماماً من العطور والبارابين ومناسب للبشرة الحساسة",
    ],
    inStock: true,
  },
  {
    id: "prod-fc-3",
    slug: "velvet-foam-facial-cleanser",
    name: "غسول الرغوة المخملية لتنقية المسام",
    subtitle: "تنظيف عميق لطيف بالنياسيناميد والبانثينول",
    categorySlug: "face-care",
    categoryName: "العناية بالوجه والبشرة",
    price: 290,
    oldPrice: 360,
    rating: 4.9,
    reviewsCount: 94,
    size: "150 مل",
    skinType: "الدهنية والمختلطة",
    image:
      "https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=800&q=80",
    benefits: [
      "يزيل الشوائب والدهون الزائدة دون التسبب في جفاف البشرة",
      "يساعد على تقليل مظهر المسام الواسعة بانتظام الاستخدام",
      "يحافظ على درجة الحموضة الطبيعية للوجه (pH متوازن)",
    ],
    inStock: true,
  },
  {
    id: "prod-fc-4",
    slug: "royal-night-repair-cream",
    name: "كريم الليل الملكي لتجديد الخلايا",
    subtitle: "عناية ليلية مكثفة بالكولاجين والسيراميد",
    categorySlug: "face-care",
    categoryName: "العناية بالوجه والبشرة",
    price: 550,
    oldPrice: 690,
    rating: 4.9,
    reviewsCount: 76,
    size: "50 مل",
    skinType: "جميع أنواع البشرة",
    badge: "إصدار فاخر",
    image:
      "https://images.unsplash.com/photo-1570194065650-d99fb4b8ccb0?auto=format&fit=crop&w=800&q=80",
    benefits: [
      "يدعم تجديد خلايا البشرة أثناء النوم لاستيقاظ أكثر نضارة",
      "غني بالسيراميد لدعم مرونة الجلد ومقاومة علامات الإجهاد",
      "ملمس مخملي فاخر يندمج بنعومة مع البشرة",
    ],
    inStock: true,
  },

  // ========= 02. العناية بالجسم والترطيب =========
  {
    id: "prod-bc-1",
    slug: "whipped-shea-gold-body-butter",
    name: "زبدة الشيا المخفوقة بالفانيليا والعنبر",
    subtitle: "ترطيب عميق ورائحة فاخرة تدوم طوال اليوم",
    categorySlug: "body-care",
    categoryName: "العناية بالجسم والترطيب",
    price: 380,
    oldPrice: 470,
    rating: 5.0,
    reviewsCount: 163,
    size: "250 جم",
    skinType: "الجافة وشديدة الجفاف",
    badge: "الأكثر مبيعاً",
    image:
      "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=800&q=80",
    benefits: [
      "زبدة شيا خام نقية مخفوقة بقوام كريمي خفيف سريع الذوبان",
      "تمنح الجسم لمعاناً صحياً ونعومة فورية من أول استخدام",
      "مثالية للمناطق شديدة الجفاف كالكوعين والركبتين",
    ],
    inStock: true,
  },
  {
    id: "prod-bc-2",
    slug: "silk-brightening-body-lotion",
    name: "لوشن الحرير لترطيب وتوحيد لون الجسم",
    subtitle: "مدعّم بالنياسيناميد وزيت اللوز الحلو",
    categorySlug: "body-care",
    categoryName: "العناية بالجسم والترطيب",
    price: 340,
    oldPrice: 420,
    rating: 4.8,
    reviewsCount: 89,
    size: "300 مل",
    skinType: "جميع أنواع البشرة",
    image:
      "https://images.unsplash.com/photo-1556229010-6c3f2c9ca5f8?auto=format&fit=crop&w=800&q=80",
    benefits: [
      "امتصاص فوري خلال ثوانٍ بدون أي ملمس دهني على الملابس",
      "يساعد تدريجياً على تفتيح التصبغات وتوحيد لون الجسم",
      "ترطيب متوازن يدوم حتى 48 ساعة متواصلة",
    ],
    inStock: true,
  },
  {
    id: "prod-bc-3",
    slug: "golden-musk-body-mist",
    name: "معطر ومرطب الجسم بالمسك الذهبي",
    subtitle: "انتعاش عطري راقٍ مع لمسة ترطيب ناعمة",
    categorySlug: "body-care",
    categoryName: "العناية بالجسم والترطيب",
    price: 310,
    oldPrice: 390,
    rating: 4.9,
    reviewsCount: 121,
    size: "200 مل",
    skinType: "جميع أنواع البشرة",
    badge: "ثبات عالي",
    image:
      "https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format&fit=crop&w=800&q=80",
    benefits: [
      "تركيبة لطيفة خالية من الكحول القاسي لا تسبب اسمرار البشرة",
      "نفحات فاخرة من المسك الأبيض والعنبر الدافئ",
      "مثالي للاستخدام اليومي بعد الاستحمام مباشرة",
    ],
    inStock: true,
  },
  {
    id: "prod-bc-4",
    slug: "velvet-hands-feet-cream",
    name: "كريم الإصلاح المكثف لليدين والقدمين",
    subtitle: "بالـ Urea 10% والبانثينول لتنعيم فوري",
    categorySlug: "body-care",
    categoryName: "العناية بالجسم والترطيب",
    price: 240,
    oldPrice: 300,
    rating: 4.7,
    reviewsCount: 64,
    size: "120 مل",
    skinType: "البشرة الجافة والخشنة",
    image:
      "https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format&fit=crop&w=800&q=80",
    benefits: [
      "يعالج الخشونة والتشققات ويستعيد نعومة اليدين والقدمين",
      "يكوّن طبقة حماية غير مرئية تحفظ الرطوبة بعد الغسيل",
      "نتائج ملحوظة خلال 7 أيام من الاستخدام الليلي",
    ],
    inStock: true,
  },

  // ========= 03. السكراب والزيوت الطبيعية =========
  {
    id: "prod-so-1",
    slug: "arabica-coffee-gold-body-scrub",
    name: "سكراب القهوة العربية وزيت الأرجان",
    subtitle: "تقشير عميق وتنشيط فوري لإشراقة الجسم",
    categorySlug: "scrubs-oils",
    categoryName: "السكراب والزيوت الطبيعية",
    price: 320,
    oldPrice: 410,
    rating: 4.9,
    reviewsCount: 137,
    size: "300 جم",
    skinType: "جميع أنواع البشرة",
    badge: "الأكثر مبيعاً",
    image:
      "https://images.unsplash.com/photo-1556228578-0d85b1a4d571?auto=format&fit=crop&w=800&q=80",
    benefits: [
      "يزيل خلايا الجلد الميت بلطف ويقلل مظهر جلد الوزة",
      "غني بزيت الأرجان وفيتامين E لترك البشرة ناعمة ومرطبة",
      "يساعد على تنشيط الدورة الدموية ومنح الجسم ملمساً مشدوداً",
    ],
    inStock: true,
  },
  {
    id: "prod-so-2",
    slug: "pure-moroccan-argan-elixir",
    name: "زيت الأرجان المغربي النقي 100%",
    subtitle: "معصور على البارد للبشرة والجسم والأظافر",
    categorySlug: "scrubs-oils",
    categoryName: "السكراب والزيوت الطبيعية",
    price: 460,
    oldPrice: 580,
    rating: 5.0,
    reviewsCount: 98,
    size: "100 مل",
    skinType: "جميع أنواع البشرة",
    badge: "عضوي نقي",
    image:
      "https://images.unsplash.com/photo-1611930022073-b7a4ba5fcccd?auto=format&fit=crop&w=800&q=80",
    benefits: [
      "زيت بكر نقي 100% خالٍ من أي زيوت معدنية أو إضافات",
      "يمنح لمعاناً حريرياً فورياً ويعزز مرونة البشرة الجافة",
      "مثالي كخطوة نهائية لحبس الرطوبة بعد الاستحمام",
    ],
    inStock: true,
  },
  {
    id: "prod-so-3",
    slug: "sugar-honey-glow-polish",
    name: "مقشر السكر الذهبي بالعسل والشيا",
    subtitle: "حبيبات سكر دقيقة لتقشير ناعم بلا تحسس",
    categorySlug: "scrubs-oils",
    categoryName: "السكراب والزيوت الطبيعية",
    price: 310,
    oldPrice: 380,
    rating: 4.8,
    reviewsCount: 72,
    size: "280 جم",
    skinType: "الحساسة والعادية",
    image:
      "https://images.unsplash.com/photo-1601049541289-9b1b7bbbfe19?auto=format&fit=crop&w=800&q=80",
    benefits: [
      "تقشير لطيف جداً يناسب البشرة الحساسة دون خدش أو احمرار",
      "يغذي البشرة بخلاصة العسل الطبيعي وزبدة الشيا",
      "يجهز البشرة لامتصاص اللوشن والزيوت بأعلى كفاءة",
    ],
    inStock: true,
  },
  {
    id: "prod-so-4",
    slug: "shimmering-dry-body-oil",
    name: "زيت الجسم الجاف بلمعة اللؤلؤ الذهبي",
    subtitle: "إضاءة فاخرة وسريعة الجفاف للمناسبات واليومي",
    categorySlug: "scrubs-oils",
    categoryName: "السكراب والزيوت الطبيعية",
    price: 420,
    oldPrice: 520,
    rating: 4.9,
    reviewsCount: 84,
    size: "100 مل",
    skinType: "جميع أنواع البشرة",
    badge: "إصدار خاص",
    image:
      "https://images.unsplash.com/photo-1617897903246-719242758050?auto=format&fit=crop&w=800&q=80",
    benefits: [
      "تركيبة جافة لا تلتصق بالملابس وتمنح بريقاً ذهبياً راقياً",
      "مزيج من زيت الجوجوبا واللوز الحلو لتغذية فورية",
      "عطر ناعم يدوم لساعات طويلة",
    ],
    inStock: true,
  },

  // ========= 04. مجموعات العناية والهدايا =========
  {
    id: "prod-cs-1",
    slug: "royal-glow-complete-routine-box",
    name: "بوكس الروتين الملكي المتكامل للوجه",
    subtitle: "غسول + سيروم فيتامين C + سيروم هيالورونيك + كريم ليل",
    categorySlug: "care-sets",
    categoryName: "مجموعات العناية والهدايا",
    price: 1390,
    oldPrice: 1850,
    rating: 5.0,
    reviewsCount: 192,
    size: "4 منتجات كاملة",
    skinType: "جميع أنواع البشرة",
    badge: "وفّر 460 ج.م",
    image:
      "https://images.unsplash.com/photo-1612817288484-6f916006741a?auto=format&fit=crop&w=800&q=80",
    benefits: [
      "روتين صباحي ومسائي متكامل يغطي التنظيف والترطيب والتفتيح",
      "يأتي داخل بوكس هدايا فاخر أسود وذهبي جاهز للتقديم",
      "توفير حقيقي 25% مقارنة بشراء كل منتج منفرداً",
    ],
    inStock: true,
  },
  {
    id: "prod-cs-2",
    slug: "silk-body-spa-luxury-set",
    name: "مجموعة سبا الجسم الحريري الفاخرة",
    subtitle: "سكراب القهوة + زبدة الشيا + زيت الأرجان + معطر الجسم",
    categorySlug: "care-sets",
    categoryName: "مجموعات العناية والهدايا",
    price: 1190,
    oldPrice: 1580,
    rating: 4.9,
    reviewsCount: 134,
    size: "4 منتجات كاملة",
    skinType: "جميع أنواع البشرة",
    badge: "الأكثر طلباً للهدايا",
    image:
      "https://images.unsplash.com/photo-1615397349754-cfa2066a298e?auto=format&fit=crop&w=800&q=80",
    benefits: [
      "تجربة سبا منزلي فاخرة لتقشير وترطيب وتعطير الجسم بالكامل",
      "مثالية للعرائس والمناسبات الخاصة والهدايا الراقية",
      "تغليف فاخر مع بطاقة إهداء مجانية",
    ],
    inStock: true,
  },
  {
    id: "prod-cs-3",
    slug: "essential-hydration-duo",
    name: "ثنائي الترطيب اليومي السريع",
    subtitle: "لوشن الحرير للجسم + كريم اليدين والقدمين",
    categorySlug: "care-sets",
    categoryName: "مجموعات العناية والهدايا",
    price: 490,
    oldPrice: 640,
    rating: 4.8,
    reviewsCount: 79,
    size: "منتجان",
    skinType: "الجافة والعادية",
    badge: "وفّر 150 ج.م",
    image:
      "https://images.unsplash.com/photo-1526947425960-945c6e72858f?auto=format&fit=crop&w=800&q=80",
    benefits: [
      "ترطيب متكامل للجسم واليدين بسعر اقتصادي موفّر",
      "حجم عملي يدوم أكثر من شهرين من الاستخدام اليومي",
      "مناسب لجميع الفصول وخاصة فترات الجفاف",
    ],
    inStock: true,
  },
  {
    id: "prod-cs-4",
    slug: "magic-vip-signature-box",
    name: "صندوق Magic Partners الذهبي VIP",
    subtitle: "المجموعة الشاملة: 6 منتجات مختارة للوجه والجسم",
    categorySlug: "care-sets",
    categoryName: "مجموعات العناية والهدايا",
    price: 1890,
    oldPrice: 2550,
    rating: 5.0,
    reviewsCount: 115,
    size: "6 منتجات كاملة",
    skinType: "جميع أنواع البشرة",
    badge: "إصدار VIP",
    image:
      "https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=800&q=80",
    benefits: [
      "تضم أفضل 6 منتجات مبيعاً للوجه والجسم والزيوت في صندوق ملكي",
      "أعلى نسبة توفير في المتجر + شحن مجاني بالكامل",
      "هدية استثنائية تترك انطباعاً فاخراً لا يُنسى",
    ],
    inStock: true,
  },
];