/**
 * DEMO CATALOG: synthetic placeholder data so the storefront can be designed
 * before the database exists. Prices, stock, specs and deal end dates are
 * illustrative. Photos are Unsplash stock placeholders.
 *
 * This module is the seam the real data layer replaces: keep the exported
 * function signatures (getProducts, getProduct, searchProducts…) and back them
 * with Prisma later.
 */

export type CategoryId =
  | "phones"
  | "laptops"
  | "tablets"
  | "watches"
  | "audio"
  | "speakers"
  | "power"
  | "computer"
  | "networking"
  | "gaming"
  | "home";

export type Condition = "new" | "refurbished";

export type ProductImage = { src: string; alt: string };

export type ColorVariant = { name: string; hex: string };
export type OptionValue = { label: string; priceDelta?: number };
export type OptionGroup = { name: string; values: OptionValue[] };

export type Product = {
  id: string;
  slug: string;
  name: string;
  brand: string;
  category: CategoryId;
  condition: Condition;
  /** Refurbished grade shown next to the condition, e.g. "Grade A" */
  grade?: string;
  images: ProductImage[];
  price: number; // XAF, base variant
  was?: number; // XAF, compare-at price
  stock: number;
  colors?: ColorVariant[];
  options?: OptionGroup[];
  wholesale?: { minQty: number; price: number }[];
  warrantyMonths: number;
  highlights: string[];
  specs: [string, string][];
  description: string;
  /** ISO date when the flash deal ends */
  dealEndsAt?: string;
  bestseller?: boolean;
  addedAt: string; // ISO date
};

export const categories: { id: CategoryId; name: string; image: string }[] = [
  { id: "phones", name: "Phones", image: u("1616410011236-7a42121dd981") },
  { id: "laptops", name: "Laptops", image: u("1541807084-5c52b6b3adef") },
  { id: "tablets", name: "Tablets", image: u("1544244015-0df4b3ffc6b0") },
  { id: "watches", name: "Smartwatches", image: u("1546868871-7041f2a55e12") },
  { id: "audio", name: "Earphones & Headphones", image: u("1609081219090-a6d81d3085bf") },
  { id: "speakers", name: "Speakers", image: u("1608043152269-423dbba4e7e1") },
  { id: "power", name: "Power banks & Chargers", image: u("1609091839311-d5365f9ff1c5") },
  { id: "computer", name: "Computer accessories", image: u("1625948515291-69613efd103f") },
  { id: "gaming", name: "Gaming", image: u("1606144042614-b2417e99c4e3") },
  { id: "home", name: "TVs & Home electronics", image: u("1593305841991-05c297ba4575") },
  { id: "networking", name: "Networking", image: u("1600003263720-95b45a4035d5") },
];

function u(id: string) {
  return `https://images.unsplash.com/photo-${id}`;
}

/** Build a product image list. "zoom" adds a close-up crop of the same photo. */
function imgs(name: string, ids: (string | { id: string; zoom: [number, number] })[]): ProductImage[] {
  return ids.map((entry, i) => {
    if (typeof entry === "string") return { src: u(entry), alt: `${name}, view ${i + 1}` };
    const [x, y] = entry.zoom;
    return {
      src: `${u(entry.id)}?crop=focalpoint&fp-x=${x}&fp-y=${y}&fp-z=2.2`,
      alt: `${name}, close-up`,
    };
  });
}

const iso = (daysFromNow: number) => new Date(Date.UTC(2026, 11, 5 + daysFromNow, 22, 0, 0)).toISOString();

const raw: Omit<Product, "id">[] = [
  /* ------------------------------------------------------------ phones */
  {
    slug: "samsung-galaxy-s21-plus-5g",
    name: "Samsung Galaxy S21+ 5G",
    brand: "Samsung",
    category: "phones",
    condition: "new",
    images: imgs("Samsung Galaxy S21+ 5G", [
      "1610945265064-0e34e5519bbf",
      { id: "1610945265064-0e34e5519bbf", zoom: [0.42, 0.32] },
    ]),
    price: 289000,
    was: 335000,
    stock: 14,
    colors: [
      { name: "Phantom Violet", hex: "#a79bc6" },
      { name: "Phantom Black", hex: "#1e1e22" },
    ],
    options: [{ name: "Storage", values: [{ label: "128 GB" }, { label: "256 GB", priceDelta: 18000 }] }],
    wholesale: [
      { minQty: 5, price: 274000 },
      { minQty: 20, price: 262000 },
    ],
    warrantyMonths: 12,
    highlights: ["6.7″ Dynamic AMOLED 120 Hz", "Triple camera, 8K video", "4,800 mAh, 25 W fast charge", "Dual SIM, 5G"],
    specs: [
      ["Display", "6.7″ Dynamic AMOLED 2X, 120 Hz"],
      ["Processor", "Exynos 2100 (5 nm)"],
      ["RAM", "8 GB"],
      ["Rear camera", "12 MP + 12 MP ultra-wide + 64 MP telephoto"],
      ["Front camera", "10 MP"],
      ["Battery", "4,800 mAh, 25 W wired, 15 W wireless"],
      ["SIM", "Dual nano-SIM"],
      ["Network", "2G / 3G / 4G / 5G"],
      ["OS", "Android 14, One UI"],
    ],
    description:
      "Flagship performance with a smooth 120 Hz screen and a pro-grade triple camera. Sealed box, international version, works on MTN, Orange and Camtel networks.",
    dealEndsAt: iso(1),
    bestseller: true,
    addedAt: "2026-11-02",
  },
  {
    slug: "apple-iphone-11-pro-refurbished",
    name: "Apple iPhone 11 Pro, Refurbished",
    brand: "Apple",
    category: "phones",
    condition: "refurbished",
    grade: "Grade A",
    images: imgs("Apple iPhone 11 Pro", ["1574944985070-8f3ebc6b79d2", "1580910051074-3eb694886505"]),
    price: 198000,
    was: 235000,
    stock: 22,
    colors: [
      { name: "Silver", hex: "#e7e7e2" },
      { name: "Midnight Green", hex: "#4e5851" },
      { name: "Space Gray", hex: "#535150" },
    ],
    options: [{ name: "Storage", values: [{ label: "64 GB" }, { label: "256 GB", priceDelta: 30000 }] }],
    wholesale: [{ minQty: 10, price: 186000 }],
    warrantyMonths: 6,
    highlights: ["Battery health 85% or more", "Triple 12 MP camera", "Face ID", "Tested, cleaned, boxed"],
    specs: [
      ["Display", "5.8″ Super Retina XDR OLED"],
      ["Chip", "A13 Bionic"],
      ["Rear camera", "Triple 12 MP (wide, ultra-wide, telephoto)"],
      ["Battery health", "85% or more (checked)"],
      ["SIM", "Nano-SIM + eSIM"],
      ["Condition", "Grade A: light marks only, fully functional"],
    ],
    description:
      "Professionally refurbished iPhone 11 Pro. Every unit is tested on 40+ points, cleaned and shipped with a compatible cable.",
    bestseller: true,
    addedAt: "2026-10-20",
  },
  {
    slug: "apple-iphone-12",
    name: "Apple iPhone 12",
    brand: "Apple",
    category: "phones",
    condition: "refurbished",
    grade: "Grade A",
    images: imgs("Apple iPhone 12", ["1616410011236-7a42121dd981", "1511707171634-5f897ff02aa9"]),
    price: 248000,
    was: 279000,
    stock: 9,
    colors: [
      { name: "(PRODUCT)RED", hex: "#c8102e" },
      { name: "White", hex: "#f2f2ef" },
      { name: "Blue", hex: "#1f4e79" },
    ],
    options: [{ name: "Storage", values: [{ label: "64 GB" }, { label: "128 GB", priceDelta: 16000 }] }],
    warrantyMonths: 6,
    highlights: ["6.1″ OLED", "5G", "Dual 12 MP camera", "MagSafe"],
    specs: [
      ["Display", "6.1″ Super Retina XDR OLED"],
      ["Chip", "A14 Bionic"],
      ["Camera", "Dual 12 MP"],
      ["Network", "5G"],
      ["Condition", "Grade A"],
    ],
    description: "A14 performance and 5G in a flat-edge design. Refurbished and tested, battery health 85% or more.",
    addedAt: "2026-11-15",
  },
  {
    slug: "apple-iphone-x-refurbished",
    name: "Apple iPhone X, Refurbished",
    brand: "Apple",
    category: "phones",
    condition: "refurbished",
    grade: "Grade B",
    images: imgs("Apple iPhone X", ["1523206489230-c012c64b2b48", "1592899677977-9c10ca588bbd"]),
    price: 112000,
    was: 128000,
    stock: 31,
    colors: [{ name: "Space Gray", hex: "#3c3c3e" }],
    options: [{ name: "Storage", values: [{ label: "64 GB" }, { label: "256 GB", priceDelta: 14000 }] }],
    wholesale: [
      { minQty: 10, price: 104000 },
      { minQty: 50, price: 98000 },
    ],
    warrantyMonths: 3,
    highlights: ["5.8″ OLED", "Face ID", "Visible marks on frame", "Battery health 80% or more"],
    specs: [
      ["Display", "5.8″ OLED"],
      ["Chip", "A11 Bionic"],
      ["Condition", "Grade B: visible marks, fully functional"],
    ],
    description: "An affordable entry into iPhone. Grade B units show light wear but pass every functional test.",
    addedAt: "2026-09-12",
  },
  {
    slug: "xiaomi-redmi-note-13",
    name: "Xiaomi Redmi Note 13",
    brand: "Xiaomi",
    category: "phones",
    condition: "new",
    images: imgs("Xiaomi Redmi Note 13", [
      "1598327105666-5b89351aff97",
      { id: "1598327105666-5b89351aff97", zoom: [0.5, 0.75] },
    ]),
    price: 112000,
    was: 129000,
    stock: 48,
    colors: [
      { name: "Midnight Black", hex: "#1b1c20" },
      { name: "Mint Green", hex: "#b9d8c4" },
    ],
    options: [
      { name: "Memory", values: [{ label: "6 GB + 128 GB" }, { label: "8 GB + 256 GB", priceDelta: 18000 }] },
    ],
    wholesale: [
      { minQty: 10, price: 103500 },
      { minQty: 50, price: 98000 },
    ],
    warrantyMonths: 12,
    highlights: ["6.67″ AMOLED 120 Hz", "108 MP camera", "5,000 mAh, 33 W", "Dual SIM"],
    specs: [
      ["Display", "6.67″ AMOLED, 120 Hz"],
      ["Processor", "Snapdragon 685"],
      ["Camera", "108 MP main"],
      ["Battery", "5,000 mAh, 33 W"],
      ["SIM", "Dual nano-SIM + microSD"],
    ],
    description: "Big AMOLED screen, all-day battery and a 108 MP camera at a mid-range price.",
    dealEndsAt: iso(1),
    bestseller: true,
    addedAt: "2026-11-25",
  },
  {
    slug: "google-pixel-7-refurbished",
    name: "Google Pixel 7, Refurbished",
    brand: "Google",
    category: "phones",
    condition: "refurbished",
    grade: "Grade A",
    images: imgs("Google Pixel 7", ["1598965402089-897ce52e8355"]),
    price: 189000,
    was: 215000,
    stock: 7,
    colors: [{ name: "Obsidian", hex: "#2b2c2e" }],
    warrantyMonths: 6,
    highlights: ["Tensor G2", "Best-in-class camera", "6.3″ OLED 90 Hz"],
    specs: [
      ["Display", "6.3″ OLED, 90 Hz"],
      ["Chip", "Google Tensor G2"],
      ["Camera", "50 MP + 12 MP ultra-wide"],
    ],
    description: "Pixel camera quality, clean Android, refurbished to Grade A.",
    addedAt: "2026-11-28",
  },
  {
    slug: "tecno-camon-20",
    name: "Tecno Camon 20",
    brand: "Tecno",
    category: "phones",
    condition: "new",
    images: imgs("Tecno Camon 20", ["1601784551446-20c9e07cdbdb"]),
    price: 98000,
    stock: 64,
    colors: [
      { name: "Predawn Black", hex: "#121212" },
      { name: "Glacier Glow", hex: "#dfe9ef" },
    ],
    options: [{ name: "Memory", values: [{ label: "8 GB + 256 GB" }] }],
    wholesale: [{ minQty: 10, price: 91000 }],
    warrantyMonths: 12,
    highlights: ["6.67″ AMOLED", "64 MP camera", "5,000 mAh"],
    specs: [
      ["Display", "6.67″ AMOLED"],
      ["Camera", "64 MP"],
      ["Battery", "5,000 mAh, 33 W"],
    ],
    description: "Popular all-rounder with a bright AMOLED screen and a big battery.",
    bestseller: true,
    addedAt: "2026-10-05",
  },
  {
    slug: "infinix-hot-40",
    name: "Infinix Hot 40",
    brand: "Infinix",
    category: "phones",
    condition: "new",
    images: imgs("Infinix Hot 40", ["1567581935884-3349723552ca"]),
    price: 79000,
    was: 86000,
    stock: 120,
    colors: [{ name: "Starlit Black", hex: "#16181d" }],
    wholesale: [
      { minQty: 10, price: 73500 },
      { minQty: 50, price: 70000 },
    ],
    warrantyMonths: 12,
    highlights: ["6.78″ 90 Hz", "50 MP camera", "5,000 mAh, 18 W"],
    specs: [
      ["Display", "6.78″ IPS, 90 Hz"],
      ["Camera", "50 MP"],
      ["Battery", "5,000 mAh"],
    ],
    description: "A big-screen budget phone that resellers move fast.",
    addedAt: "2026-11-30",
  },
  {
    slug: "samsung-galaxy-a15",
    name: "Samsung Galaxy A15",
    brand: "Samsung",
    category: "phones",
    condition: "new",
    images: imgs("Samsung Galaxy A15", ["1585060544812-6b45742d762f"]),
    price: 92000,
    stock: 3,
    colors: [{ name: "Blue Black", hex: "#22252e" }],
    warrantyMonths: 12,
    highlights: ["6.5″ Super AMOLED", "50 MP camera", "5,000 mAh"],
    specs: [
      ["Display", "6.5″ Super AMOLED, 90 Hz"],
      ["Camera", "50 MP"],
    ],
    description: "Samsung reliability at an entry price.",
    addedAt: "2026-08-14",
  },

  /* ------------------------------------------------------------ laptops */
  {
    slug: "apple-macbook-pro-15-2019-a1990-refurbished",
    name: "Apple MacBook Pro 15″ 2019 (A1990), Refurbished",
    brand: "Apple",
    category: "laptops",
    condition: "refurbished",
    grade: "Grade A, 95% cosmetic",
    images: imgs("Apple MacBook Pro 15″ 2019", [
      "1611186871348-b1ce696e52c9",
      "1541807084-5c52b6b3adef",
      "1484788984921-03950022c9ef",
      "1496181133206-80ce9b88a853",
    ]),
    price: 244000,
    was: 290000,
    stock: 11,
    colors: [
      { name: "Space Gray", hex: "#6b6d70" },
      { name: "Silver", hex: "#d9dadc" },
    ],
    options: [
      {
        name: "Configuration",
        values: [{ label: "i7 · 16 GB · 256 GB SSD" }, { label: "i7 · 16 GB · 512 GB SSD", priceDelta: 35000 }],
      },
    ],
    wholesale: [
      { minQty: 3, price: 236000 },
      { minQty: 10, price: 228000 },
    ],
    warrantyMonths: 6,
    highlights: ["Intel Core i7, 6-core", "Dedicated Radeon Pro graphics", "15.4″ Retina, True Tone", "Touch Bar, Touch ID"],
    specs: [
      ["Model", "A1990 (2019)"],
      ["Processor", "Intel Core i7 9th gen, 6-core"],
      ["Memory", "16 GB DDR4"],
      ["Storage", "256 GB or 512 GB SSD"],
      ["Graphics", "AMD Radeon Pro 555X (4 GB)"],
      ["Display", "15.4″ Retina, 2880 × 1800"],
      ["Keyboard", "US QWERTY (FR AZERTY stickers on request)"],
      ["Condition", "Grade A: about 95% cosmetic, battery checked"],
    ],
    description:
      "Powerful 15-inch MacBook Pro with dedicated graphics, ideal for design, editing and development. Refurbished, tested and wiped, with a charger included.",
    dealEndsAt: iso(2),
    bestseller: true,
    addedAt: "2026-11-20",
  },
  {
    slug: "apple-macbook-air-m1",
    name: "Apple MacBook Air M1 13″",
    brand: "Apple",
    category: "laptops",
    condition: "refurbished",
    grade: "Grade A",
    images: imgs("Apple MacBook Air M1", ["1517336714731-489689fd1ca8", "1525547719571-a2d4ac8945e2"]),
    price: 335000,
    was: 372000,
    stock: 6,
    colors: [
      { name: "Space Gray", hex: "#6b6d70" },
      { name: "Gold", hex: "#e3cdb4" },
    ],
    options: [{ name: "Configuration", values: [{ label: "8 GB · 256 GB" }, { label: "16 GB · 512 GB", priceDelta: 70000 }] }],
    warrantyMonths: 6,
    highlights: ["Apple M1 chip", "Up to 18 h battery", "Fanless, silent"],
    specs: [
      ["Chip", "Apple M1, 8-core"],
      ["Memory", "8 GB or 16 GB"],
      ["Display", "13.3″ Retina"],
      ["Battery", "Up to 18 hours"],
    ],
    description: "Silent, all-day MacBook Air with Apple silicon.",
    addedAt: "2026-11-01",
  },
  {
    slug: "dell-latitude-5420",
    name: "Dell Latitude 5420 14″",
    brand: "Dell",
    category: "laptops",
    condition: "refurbished",
    grade: "Grade A",
    images: imgs("Dell Latitude 5420", ["1588872657578-7efd1f1555ed", "1593642632559-0c6d3fc62b89"]),
    price: 215000,
    was: 245000,
    stock: 18,
    options: [
      {
        name: "Configuration",
        values: [{ label: "i5 · 8 GB · 256 GB" }, { label: "i5 · 16 GB · 512 GB", priceDelta: 32000 }],
      },
    ],
    wholesale: [
      { minQty: 5, price: 204000 },
      { minQty: 20, price: 196000 },
    ],
    warrantyMonths: 6,
    highlights: ["Intel Core i5 11th gen", "Business build", "Windows 11 Pro"],
    specs: [
      ["Processor", "Intel Core i5-1145G7"],
      ["Display", "14″ Full HD"],
      ["OS", "Windows 11 Pro"],
    ],
    description: "Reliable business laptop, popular with offices and schools. Bulk pricing available.",
    bestseller: true,
    addedAt: "2026-10-28",
  },
  {
    slug: "microsoft-surface-pro-7",
    name: "Microsoft Surface Pro 7 with Keyboard",
    brand: "Microsoft",
    category: "laptops",
    condition: "refurbished",
    grade: "Grade A",
    images: imgs("Microsoft Surface Pro 7", ["1633114128174-2f8aa49759b0"]),
    price: 255000,
    stock: 4,
    warrantyMonths: 6,
    highlights: ["2-in-1 tablet and laptop", "Type Cover included", "Intel Core i5"],
    specs: [
      ["Processor", "Intel Core i5 10th gen"],
      ["Display", "12.3″ PixelSense touch"],
      ["Included", "Type Cover keyboard"],
    ],
    description: "Laptop power in a tablet. Ships with the keyboard cover.",
    addedAt: "2026-11-18",
  },

  /* ------------------------------------------------------------ tablets */
  {
    slug: "apple-ipad-air-10-9",
    name: "Apple iPad Air 10.9″",
    brand: "Apple",
    category: "tablets",
    condition: "new",
    images: imgs("Apple iPad Air 10.9″", [
      "1544244015-0df4b3ffc6b0",
      { id: "1544244015-0df4b3ffc6b0", zoom: [0.55, 0.4] },
    ]),
    price: 318000,
    was: 349000,
    stock: 4,
    colors: [
      { name: "Space Gray", hex: "#6b6d70" },
      { name: "Sky Blue", hex: "#a9c7dd" },
    ],
    options: [{ name: "Storage", values: [{ label: "64 GB Wi-Fi" }, { label: "256 GB Wi-Fi", priceDelta: 60000 }] }],
    warrantyMonths: 12,
    highlights: ["10.9″ Liquid Retina", "Apple Pencil support", "USB-C"],
    specs: [
      ["Display", "10.9″ Liquid Retina"],
      ["Chip", "A14 Bionic"],
      ["Connectivity", "Wi-Fi 6, USB-C"],
    ],
    description: "Thin, light and powerful. Pencil sold separately.",
    addedAt: "2026-10-30",
  },
  {
    slug: "samsung-galaxy-tab-a8",
    name: "Samsung Galaxy Tab A8 10.5″",
    brand: "Samsung",
    category: "tablets",
    condition: "new",
    images: imgs("Samsung Galaxy Tab A8", ["1544866092-1935c5ef2a8f"]),
    price: 138000,
    was: 152000,
    stock: 15,
    options: [{ name: "Version", values: [{ label: "32 GB Wi-Fi" }, { label: "64 GB LTE", priceDelta: 22000 }] }],
    wholesale: [{ minQty: 10, price: 129000 }],
    warrantyMonths: 12,
    highlights: ["10.5″ display", "LTE option with SIM slot", "7,040 mAh"],
    specs: [
      ["Display", "10.5″ TFT"],
      ["Battery", "7,040 mAh"],
    ],
    description: "Family and school tablet, LTE version takes a SIM card.",
    addedAt: "2026-09-25",
  },

  /* ------------------------------------------------------------ watches */
  {
    slug: "apple-watch-se-44mm",
    name: "Apple Watch SE 44 mm",
    brand: "Apple",
    category: "watches",
    condition: "new",
    images: imgs("Apple Watch SE", ["1546868871-7041f2a55e12"]),
    price: 142000,
    stock: 9,
    colors: [
      { name: "Midnight", hex: "#1f2229" },
      { name: "Starlight", hex: "#efe7da" },
    ],
    warrantyMonths: 12,
    highlights: ["Heart-rate and sleep tracking", "Crash detection", "Water resistant 50 m"],
    specs: [
      ["Case", "44 mm aluminium"],
      ["Connectivity", "GPS"],
      ["Compatibility", "iPhone only"],
    ],
    description: "Essential Apple Watch features at a lower price.",
    addedAt: "2026-10-10",
  },
  {
    slug: "amazfit-pop-3r",
    name: "Amazfit Pop 3R Smartwatch",
    brand: "Amazfit",
    category: "watches",
    condition: "new",
    images: imgs("Amazfit Pop 3R", ["1523275335684-37898b6baf30"]),
    price: 34000,
    was: 41000,
    stock: 40,
    colors: [{ name: "Silver", hex: "#dcdcdc" }],
    wholesale: [{ minQty: 10, price: 30500 }],
    warrantyMonths: 6,
    highlights: ["AMOLED round display", "Bluetooth calls", "12-day battery"],
    specs: [
      ["Display", "1.43″ AMOLED"],
      ["Battery", "Up to 12 days"],
    ],
    description: "Round AMOLED smartwatch that works with Android and iPhone.",
    dealEndsAt: iso(1),
    addedAt: "2026-11-10",
  },

  /* ------------------------------------------------------------ audio */
  {
    slug: "apple-airpods-pro",
    name: "Apple AirPods Pro",
    brand: "Apple",
    category: "audio",
    condition: "new",
    images: imgs("Apple AirPods Pro", [
      "1572569511254-d8f925fe2cbb",
      { id: "1572569511254-d8f925fe2cbb", zoom: [0.45, 0.45] },
    ]),
    price: 98000,
    was: 125000,
    stock: 31,
    wholesale: [{ minQty: 10, price: 89000 }],
    warrantyMonths: 12,
    highlights: ["Active noise cancelling", "Transparency mode", "MagSafe case"],
    specs: [
      ["Type", "In-ear, true wireless"],
      ["Battery", "6 h (30 h with case)"],
    ],
    description: "Immersive sound with active noise cancelling.",
    dealEndsAt: iso(1),
    bestseller: true,
    addedAt: "2026-10-01",
  },
  {
    slug: "apple-airpods-2",
    name: "Apple AirPods (2nd generation)",
    brand: "Apple",
    category: "audio",
    condition: "new",
    images: imgs("Apple AirPods 2", ["1600294037681-c80b4cb5b434"]),
    price: 62000,
    stock: 26,
    warrantyMonths: 12,
    highlights: ["Easy pairing", "24 h with case"],
    specs: [["Battery", "5 h (24 h with case)"]],
    description: "The classic AirPods.",
    addedAt: "2026-07-22",
  },
  {
    slug: "apple-airpods-max",
    name: "Apple AirPods Max",
    brand: "Apple",
    category: "audio",
    condition: "new",
    images: imgs("Apple AirPods Max", ["1609081219090-a6d81d3085bf"]),
    price: 365000,
    stock: 2,
    colors: [{ name: "Silver", hex: "#d6d6d6" }],
    warrantyMonths: 12,
    highlights: ["Over-ear ANC", "Spatial audio", "20 h battery"],
    specs: [["Battery", "20 hours"]],
    description: "Premium over-ear headphones.",
    addedAt: "2026-11-22",
  },
  {
    slug: "sony-wh-ch720n",
    name: "Sony WH-CH720N Wireless Headphones",
    brand: "Sony",
    category: "audio",
    condition: "new",
    images: imgs("Sony WH-CH720N", ["1550009158-9ebf69173e03"]),
    price: 72000,
    was: 85000,
    stock: 12,
    colors: [{ name: "Black", hex: "#1a1a1a" }],
    warrantyMonths: 12,
    highlights: ["Noise cancelling", "35 h battery", "Lightweight"],
    specs: [["Battery", "Up to 35 hours"]],
    description: "Light, comfortable noise-cancelling headphones.",
    addedAt: "2026-10-18",
  },
  {
    slug: "oraimo-boompop-2",
    name: "Oraimo BoomPop 2 Bluetooth Headphones",
    brand: "Oraimo",
    category: "audio",
    condition: "new",
    images: imgs("Oraimo BoomPop 2", ["1505740420928-5e560c06d30e"]),
    price: 15500,
    was: 18000,
    stock: 200,
    wholesale: [
      { minQty: 20, price: 13200 },
      { minQty: 100, price: 12400 },
    ],
    warrantyMonths: 6,
    highlights: ["Deep bass", "40 h playtime", "Foldable"],
    specs: [["Battery", "Up to 40 hours"]],
    description: "Best-selling budget headphones, great for resellers.",
    bestseller: true,
    addedAt: "2026-09-01",
  },
  {
    slug: "oraimo-freepods-4",
    name: "Oraimo FreePods 4 ANC Earbuds",
    brand: "Oraimo",
    category: "audio",
    condition: "new",
    images: imgs("Oraimo FreePods 4", ["1606220945770-b5b6c2c55bf1"]),
    price: 21000,
    stock: 150,
    wholesale: [{ minQty: 20, price: 18500 }],
    warrantyMonths: 6,
    highlights: ["Active noise cancelling", "35 h with case"],
    specs: [["Battery", "Up to 35 h with case"]],
    description: "Affordable ANC earbuds.",
    addedAt: "2026-11-05",
  },
  {
    slug: "samsung-galaxy-buds-2",
    name: "Samsung Galaxy Buds2",
    brand: "Samsung",
    category: "audio",
    condition: "new",
    images: imgs("Samsung Galaxy Buds2", ["1590658268037-6bf12165a8df"]),
    price: 48000,
    was: 56000,
    stock: 0,
    warrantyMonths: 12,
    highlights: ["ANC", "Compact fit"],
    specs: [["Battery", "5 h (20 h with case)"]],
    description: "Compact noise-cancelling earbuds.",
    addedAt: "2026-08-30",
  },
  {
    slug: "studio-over-ear-headphones",
    name: "Over-ear Studio Headphones (wired)",
    brand: "KRC Select",
    category: "audio",
    condition: "new",
    images: imgs("Over-ear Studio Headphones", ["1583394838336-acd977736f90"]),
    price: 18000,
    stock: 45,
    wholesale: [{ minQty: 20, price: 15000 }],
    warrantyMonths: 3,
    highlights: ["40 mm drivers", "3.5 mm jack", "Foldable"],
    specs: [["Connection", "3.5 mm wired"]],
    description: "Comfortable wired headphones for work and study.",
    addedAt: "2026-06-11",
  },

  /* ------------------------------------------------------------ speakers */
  {
    slug: "jbl-flip-5",
    name: "JBL Flip 5 Portable Speaker",
    brand: "JBL",
    category: "speakers",
    condition: "new",
    images: imgs("JBL Flip 5", ["1608043152269-423dbba4e7e1"]),
    price: 54000,
    was: 69000,
    stock: 22,
    colors: [
      { name: "Black", hex: "#1c1c1c" },
      { name: "Blue", hex: "#1f5fa8" },
    ],
    wholesale: [{ minQty: 10, price: 48500 }],
    warrantyMonths: 12,
    highlights: ["Waterproof IPX7", "12 h battery", "PartyBoost"],
    specs: [
      ["Battery", "12 hours"],
      ["Waterproof", "IPX7"],
    ],
    description: "Bold sound, waterproof, ready for anywhere.",
    dealEndsAt: iso(2),
    bestseller: true,
    addedAt: "2026-10-12",
  },
  {
    slug: "edifier-r1280t",
    name: "Edifier R1280T Bookshelf Speakers",
    brand: "Edifier",
    category: "speakers",
    condition: "new",
    images: imgs("Edifier R1280T", ["1545454675-3531b543be5d"]),
    price: 68000,
    stock: 8,
    warrantyMonths: 12,
    highlights: ["42 W RMS", "Wood finish", "Remote control"],
    specs: [["Power", "42 W RMS"]],
    description: "Warm, room-filling sound for home and office.",
    addedAt: "2026-09-19",
  },

  /* ------------------------------------------------------------ power */
  {
    slug: "xiaomi-power-bank-20000",
    name: "Xiaomi Mi Power Bank 20,000 mAh",
    brand: "Xiaomi",
    category: "power",
    condition: "new",
    images: imgs("Xiaomi Mi Power Bank", ["1609091839311-d5365f9ff1c5"]),
    price: 16500,
    was: 21000,
    stock: 120,
    wholesale: [
      { minQty: 20, price: 13900 },
      { minQty: 100, price: 12800 },
    ],
    warrantyMonths: 6,
    highlights: ["18 W fast charge", "USB-C in/out", "Charges a phone 4–5 times"],
    specs: [
      ["Capacity", "20,000 mAh"],
      ["Output", "18 W"],
    ],
    description: "Essential for power cuts and travel.",
    dealEndsAt: iso(1),
    bestseller: true,
    addedAt: "2026-09-08",
  },

  /* ------------------------------------------------------------ computer */
  {
    slug: "logitech-m185-wireless-mouse",
    name: "Logitech M185 Wireless Mouse",
    brand: "Logitech",
    category: "computer",
    condition: "new",
    images: imgs("Logitech M185", ["1527864550417-7fd91fc51a46"]),
    price: 7500,
    stock: 300,
    wholesale: [{ minQty: 50, price: 6200 }],
    warrantyMonths: 12,
    highlights: ["Plug-and-play USB receiver", "1-year battery"],
    specs: [["Connection", "2.4 GHz USB"]],
    description: "Reliable wireless mouse for office and school.",
    addedAt: "2026-05-02",
  },
  {
    slug: "logitech-g-pro-wireless",
    name: "Logitech G Pro Wireless Gaming Mouse",
    brand: "Logitech",
    category: "computer",
    condition: "new",
    images: imgs("Logitech G Pro Wireless", ["1615663245857-ac93bb7c39e7"]),
    price: 58000,
    stock: 6,
    warrantyMonths: 12,
    highlights: ["HERO 25K sensor", "80 g", "LIGHTSPEED wireless"],
    specs: [["Sensor", "HERO 25K"]],
    description: "Pro-grade lightweight gaming mouse.",
    addedAt: "2026-11-12",
  },
  {
    slug: "apple-magic-keyboard",
    name: "Apple Magic Keyboard",
    brand: "Apple",
    category: "computer",
    condition: "new",
    images: imgs("Apple Magic Keyboard", ["1587829741301-dc798b83add3"]),
    price: 52000,
    stock: 10,
    warrantyMonths: 12,
    highlights: ["Rechargeable", "Bluetooth"],
    specs: [["Layout", "US English"]],
    description: "Slim wireless keyboard for Mac and iPad.",
    addedAt: "2026-08-02",
  },
  {
    slug: "keychron-k2-mechanical-keyboard",
    name: "Keychron K2 Mechanical Keyboard",
    brand: "Keychron",
    category: "computer",
    condition: "new",
    images: imgs("Keychron K2", ["1625948515291-69613efd103f"]),
    price: 64000,
    stock: 7,
    options: [{ name: "Switch", values: [{ label: "Brown" }, { label: "Red" }, { label: "Blue" }] }],
    warrantyMonths: 12,
    highlights: ["Hot-swappable", "Bluetooth + USB-C", "Mac and Windows"],
    specs: [["Layout", "75%"]],
    description: "Compact wireless mechanical keyboard.",
    addedAt: "2026-11-27",
  },
  {
    slug: "intel-core-i5-12400f",
    name: "Intel Core i5-12400F Processor",
    brand: "Intel",
    category: "computer",
    condition: "new",
    images: imgs("Intel Core i5-12400F", ["1600003263720-95b45a4035d5"]),
    price: 88000,
    stock: 14,
    warrantyMonths: 12,
    highlights: ["6 cores, 12 threads", "Up to 4.4 GHz", "LGA 1700"],
    specs: [["Socket", "LGA 1700"]],
    description: "Best-value desktop CPU for builds and upgrades.",
    addedAt: "2026-10-22",
  },

  /* ------------------------------------------------------------ gaming */
  {
    slug: "sony-playstation-5",
    name: "Sony PlayStation 5 Console",
    brand: "Sony",
    category: "gaming",
    condition: "new",
    images: imgs("Sony PlayStation 5", ["1606813907291-d86efa9b94db", "1606144042614-b2417e99c4e3"]),
    price: 385000,
    was: 420000,
    stock: 5,
    options: [{ name: "Edition", values: [{ label: "Disc" }, { label: "Digital", priceDelta: -40000 }] }],
    warrantyMonths: 12,
    highlights: ["4K gaming up to 120 fps", "Ultra-fast SSD", "DualSense controller"],
    specs: [
      ["Storage", "825 GB SSD"],
      ["Output", "4K, HDR"],
    ],
    description: "Next-gen gaming with the DualSense controller.",
    dealEndsAt: iso(2),
    bestseller: true,
    addedAt: "2026-11-08",
  },
  {
    slug: "sony-dualshock-4",
    name: "Sony DualShock 4 Controller",
    brand: "Sony",
    category: "gaming",
    condition: "new",
    images: imgs("Sony DualShock 4", ["1592840496694-26d035b52b48"]),
    price: 29000,
    stock: 35,
    wholesale: [{ minQty: 10, price: 25500 }],
    warrantyMonths: 6,
    highlights: ["PS4 and PC", "Rechargeable"],
    specs: [["Compatibility", "PS4, PC"]],
    description: "The classic PlayStation controller.",
    addedAt: "2026-07-15",
  },
  {
    slug: "meta-quest-2",
    name: "Meta Quest 2 VR Headset",
    brand: "Meta",
    category: "gaming",
    condition: "refurbished",
    grade: "Grade A",
    images: imgs("Meta Quest 2", ["1622979135225-d2ba269cf1ac"]),
    price: 175000,
    stock: 3,
    warrantyMonths: 6,
    highlights: ["Standalone VR", "128 GB"],
    specs: [["Storage", "128 GB"]],
    description: "All-in-one virtual reality, no PC needed.",
    addedAt: "2026-11-29",
  },
  {
    slug: "gaming-pc-rtx-3060-bundle",
    name: "Gaming PC Bundle, RTX 3060 + 27″ Monitor",
    brand: "KRC Select",
    category: "gaming",
    condition: "new",
    images: imgs("Gaming PC Bundle", ["1593640408182-31c70c8268f5"]),
    price: 1150000,
    stock: 2,
    warrantyMonths: 12,
    highlights: ["Core i5 + RTX 3060", "27″ 165 Hz monitor", "RGB keyboard and mouse"],
    specs: [
      ["CPU", "Intel Core i5-12400F"],
      ["GPU", "NVIDIA RTX 3060 12 GB"],
    ],
    description: "Ready-to-play gaming setup, assembled and tested in Douala.",
    addedAt: "2026-12-01",
  },

  /* ------------------------------------------------------------ home */
  {
    slug: "hisense-43-smart-tv",
    name: "Hisense 43″ 4K Smart TV",
    brand: "Hisense",
    category: "home",
    condition: "new",
    images: imgs("Hisense 43″ Smart TV", ["1593305841991-05c297ba4575"]),
    price: 189000,
    was: 215000,
    stock: 10,
    options: [{ name: "Size", values: [{ label: "43″" }, { label: "55″", priceDelta: 85000 }] }],
    warrantyMonths: 12,
    highlights: ["4K UHD", "Netflix, YouTube built in", "Dolby Vision"],
    specs: [["Resolution", "3840 × 2160"]],
    description: "Big-screen 4K entertainment with built-in apps.",
    addedAt: "2026-10-26",
  },
  {
    slug: "dell-24-monitor",
    name: "Dell 24″ Full HD Monitor",
    brand: "Dell",
    category: "home",
    condition: "new",
    images: imgs("Dell 24″ Monitor", ["1585792180666-f7347c490ee2"]),
    price: 86000,
    stock: 16,
    wholesale: [{ minQty: 5, price: 80000 }],
    warrantyMonths: 12,
    highlights: ["IPS panel", "HDMI + DisplayPort"],
    specs: [["Panel", "24″ IPS, 1920 × 1080"]],
    description: "Crisp office monitor.",
    addedAt: "2026-09-29",
  },
  {
    slug: "lg-27-4k-monitor",
    name: "LG 27″ 4K UHD Monitor",
    brand: "LG",
    category: "home",
    condition: "new",
    images: imgs("LG 27″ 4K Monitor", ["1619953942547-233eab5a70d6"]),
    price: 198000,
    stock: 5,
    warrantyMonths: 12,
    highlights: ["4K IPS", "HDR10", "USB-C"],
    specs: [["Panel", "27″ IPS, 3840 × 2160"]],
    description: "Sharp 4K for creative work.",
    addedAt: "2026-11-14",
  },
  {
    slug: "hp-color-laserjet-mfp-178nw",
    name: "HP Color LaserJet MFP 178nw",
    brand: "HP",
    category: "home",
    condition: "new",
    images: imgs("HP Color LaserJet MFP 178nw", ["1612815154858-60aa4c59eaa6"]),
    price: 245000,
    stock: 4,
    warrantyMonths: 12,
    highlights: ["Print, scan, copy", "Wi-Fi", "Colour laser"],
    specs: [["Functions", "Print, scan, copy"]],
    description: "Compact colour laser all-in-one for small offices.",
    addedAt: "2026-08-21",
  },
  {
    slug: "google-nest-mini",
    name: "Google Nest Mini Smart Speaker",
    brand: "Google",
    category: "home",
    condition: "new",
    images: imgs("Google Nest Mini", ["1558089687-f282ffcbc126"]),
    price: 28000,
    stock: 20,
    warrantyMonths: 12,
    highlights: ["Voice assistant", "Wall mountable"],
    specs: [["Assistant", "Google Assistant"]],
    description: "Small smart speaker with Google Assistant.",
    addedAt: "2026-07-30",
  },
];

export const products: Product[] = raw.map((p) => ({ ...p, id: p.slug }));

/* ------------------------------------------------------------ queries */

export type SortKey = "relevance" | "price-asc" | "price-desc" | "newest" | "discount";

export type ProductQuery = {
  q?: string;
  category?: CategoryId;
  brands?: string[];
  condition?: Condition;
  min?: number;
  max?: number;
  inStock?: boolean;
  sort?: SortKey;
};

export const brands = [...new Set(products.map((p) => p.brand))].sort();

export function getProduct(slug: string) {
  return products.find((p) => p.slug === slug);
}

export function categoryName(id: CategoryId) {
  return categories.find((c) => c.id === id)?.name ?? id;
}

export function discountPct(p: { price: number; was?: number }) {
  return p.was ? Math.round(((p.was - p.price) / p.was) * 100) : 0;
}

export function searchProducts(query: ProductQuery) {
  const terms = (query.q ?? "").toLowerCase().split(/\s+/).filter(Boolean);
  let list = products.filter((p) => {
    if (query.category && p.category !== query.category) return false;
    if (query.brands?.length && !query.brands.includes(p.brand)) return false;
    if (query.condition && p.condition !== query.condition) return false;
    if (query.min != null && p.price < query.min) return false;
    if (query.max != null && p.price > query.max) return false;
    if (query.inStock && p.stock === 0) return false;
    if (terms.length) {
      const hay = `${p.name} ${p.brand} ${categoryName(p.category)} ${p.highlights.join(" ")}`.toLowerCase();
      if (!terms.every((t) => hay.includes(t))) return false;
    }
    return true;
  });
  switch (query.sort) {
    case "price-asc":
      list = [...list].sort((a, b) => a.price - b.price);
      break;
    case "price-desc":
      list = [...list].sort((a, b) => b.price - a.price);
      break;
    case "newest":
      list = [...list].sort((a, b) => b.addedAt.localeCompare(a.addedAt));
      break;
    case "discount":
      list = [...list].sort((a, b) => discountPct(b) - discountPct(a));
      break;
  }
  return list;
}

export function relatedProducts(p: Product, n = 8) {
  return products.filter((x) => x.category === p.category && x.id !== p.id).slice(0, n);
}

/** Cameroon's 10 regions with SAMPLE delivery estimates (working days) and fees. */
export const regions = [
  { name: "Littoral", city: "Douala", days: 1, fee: 1500 },
  { name: "Centre", city: "Yaoundé", days: 2, fee: 2500 },
  { name: "Ouest", city: "Bafoussam", days: 2, fee: 3000 },
  { name: "Sud-Ouest", city: "Buea", days: 2, fee: 3000 },
  { name: "Nord-Ouest", city: "Bamenda", days: 3, fee: 3500 },
  { name: "Sud", city: "Ebolowa", days: 3, fee: 3500 },
  { name: "Est", city: "Bertoua", days: 4, fee: 4500 },
  { name: "Adamaoua", city: "Ngaoundéré", days: 4, fee: 5000 },
  { name: "Nord", city: "Garoua", days: 5, fee: 5500 },
  { name: "Extrême-Nord", city: "Maroua", days: 5, fee: 6000 },
];

export const formatXAF = (n: number) =>
  `${new Intl.NumberFormat("fr-FR").format(n).replace(/ | /g, " ")} FCFA`;

/** Unit price for a quantity, applying wholesale tiers. */
export function unitPriceFor(base: number, qty: number, tiers?: { minQty: number; price: number }[], delta = 0) {
  if (!tiers?.length) return base + delta;
  const tier = [...tiers].sort((a, b) => b.minQty - a.minQty).find((t) => qty >= t.minQty);
  return (tier ? tier.price : base) + delta;
}

/** Image URL helper: appends sizing to an Unsplash URL that may already carry params. */
export function imgUrl(src: string, w: number, h = w, q = 70, fit: "crop" | "max" = "crop") {
  const sep = src.includes("?") ? "&" : "?";
  return `${src}${sep}w=${w}&h=${h}&fit=${fit}&q=${q}&fm=webp`;
}
