import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { INDIAN_STATES } from "@factori/shared";

const prisma = new PrismaClient();

const CATALOG_SEED = [
  {
    category: "T Shirts",
    skuName: "220 GSM Combed Cotton Oversized Round Neck T-Shirt",
    slug: "tshirts-220gsm-oversized-cotton",
    sourceUrl: "https://factori.com/products",
    isReadyToShip: true,
    moqReady: 10,
    moqContract: 100,
    basePriceInr: 245,
    tierPricing: [
      { minQty: 1, maxQty: 99, unitPriceInr: 245 },
      { minQty: 100, maxQty: 299, unitPriceInr: 215 },
      { minQty: 300, maxQty: 999, unitPriceInr: 189 },
      { minQty: 1000, maxQty: null, unitPriceInr: 168 },
    ],
    customizationOptions: {
      "Screen Print": 25,
      "DTF Print": 35,
      "Embroidery": 48,
      "Private Label Neck Tag + Polybag": 18,
    },
    gstPercent: 5,
    baseLeadDays: 10,
    weightGrams: 260,
    specs: {
      fabric: "100% Super Combed Ring-Spun Cotton (220 GSM)",
      stitching: "Double-needle shoulder & hem",
      sizes: ["S", "M", "L", "XL", "XXL"],
      colors: ["Black", "Navy", "White", "Lavender", "Olive", "Custom Pantone"],
    },
  },
  {
    category: "T Shirts",
    skuName: "180 GSM Polo Collar Corporate Pique T-Shirt",
    slug: "tshirts-180gsm-polo-pique",
    sourceUrl: "https://factori.com/products",
    isReadyToShip: true,
    moqReady: 15,
    moqContract: 100,
    basePriceInr: 290,
    tierPricing: [
      { minQty: 1, maxQty: 99, unitPriceInr: 290 },
      { minQty: 100, maxQty: 299, unitPriceInr: 255 },
      { minQty: 300, maxQty: 999, unitPriceInr: 225 },
      { minQty: 1000, maxQty: null, unitPriceInr: 199 },
    ],
    customizationOptions: {
      "Left Chest Embroidery": 38,
      "Screen Print": 25,
      "Private Label Neck Tag": 15,
    },
    gstPercent: 5,
    baseLeadDays: 12,
    weightGrams: 280,
    specs: {
      fabric: "Cotton-Rich Matty Pique (200-220 GSM)",
      collar: "Ribbed tipping polo collar",
      sizes: ["S", "M", "L", "XL", "XXL"],
    },
  },
  {
    category: "Hoodies",
    skuName: "320 GSM Cotton Fleece Corporate Pullover & Zipper Hoodie",
    slug: "hoodies-320gsm-cotton-fleece",
    sourceUrl: "https://factori.com/products",
    isReadyToShip: true,
    moqReady: 10,
    moqContract: 100,
    basePriceInr: 620,
    tierPricing: [
      { minQty: 1, maxQty: 99, unitPriceInr: 620 },
      { minQty: 100, maxQty: 299, unitPriceInr: 545 },
      { minQty: 300, maxQty: 999, unitPriceInr: 485 },
      { minQty: 1000, maxQty: null, unitPriceInr: 435 },
    ],
    customizationOptions: {
      "Embroidery": 65,
      "Screen Print": 38,
      "DTF Print": 45,
      "Private Label + Custom Hangtag": 22,
    },
    gstPercent: 12,
    baseLeadDays: 14,
    weightGrams: 620,
    specs: {
      fabric: "320 GSM Brushed Cotton Loopknit Fleece",
      features: "Double-lined hood, kangaroo pocket, bio-washed",
      sizes: ["S", "M", "L", "XL", "XXL"],
    },
  },
  {
    category: "Sweatshirt",
    skuName: "300 GSM Crewneck Fleece Sweatshirt",
    slug: "sweatshirt-300gsm-crewneck",
    sourceUrl: "https://factori.com/products",
    isReadyToShip: true,
    moqReady: 15,
    moqContract: 100,
    basePriceInr: 510,
    tierPricing: [
      { minQty: 1, maxQty: 99, unitPriceInr: 510 },
      { minQty: 100, maxQty: 299, unitPriceInr: 450 },
      { minQty: 300, maxQty: 999, unitPriceInr: 398 },
      { minQty: 1000, maxQty: null, unitPriceInr: 360 },
    ],
    customizationOptions: {
      "Embroidery": 55,
      "Screen Print": 32,
      "Private Label": 20,
    },
    gstPercent: 12,
    baseLeadDays: 14,
    weightGrams: 540,
    specs: {
      fabric: "300 GSM Cotton-Poly Fleece",
      finish: "Anti-pilling bio-wash",
    },
  },
  {
    category: "Corporate & Industrial Uniforms",
    skuName: "Heavy-Duty Poly-Cotton Corporate & Factory Workwear Set",
    slug: "uniforms-corporate-industrial-set",
    sourceUrl: "https://factori.com/products",
    isReadyToShip: false,
    moqReady: 50,
    moqContract: 100,
    basePriceInr: 780,
    tierPricing: [
      { minQty: 1, maxQty: 99, unitPriceInr: 780 },
      { minQty: 100, maxQty: 299, unitPriceInr: 695 },
      { minQty: 300, maxQty: 999, unitPriceInr: 620 },
      { minQty: 1000, maxQty: null, unitPriceInr: 565 },
    ],
    customizationOptions: {
      "Company Logo Embroidery": 55,
      "Reflective Safety Piping": 45,
      "Custom Pantone Dyeing": 40,
    },
    gstPercent: 12,
    baseLeadDays: 18,
    weightGrams: 680,
    specs: {
      fabric: "65/35 Twill Poly-Cotton 240 GSM",
      compliance: "Industrial wash-fastness & reinforced bar-tack stitching",
    },
  },
  {
    category: "School & College Uniforms",
    skuName: "Institutional Blazer, Shirt & Trouser Uniform Bundle",
    slug: "uniforms-school-college-bundle",
    sourceUrl: "https://factori.com/products",
    isReadyToShip: false,
    moqReady: 100,
    moqContract: 200,
    basePriceInr: 890,
    tierPricing: [
      { minQty: 1, maxQty: 99, unitPriceInr: 890 },
      { minQty: 100, maxQty: 299, unitPriceInr: 790 },
      { minQty: 300, maxQty: 999, unitPriceInr: 710 },
      { minQty: 1000, maxQty: null, unitPriceInr: 650 },
    ],
    customizationOptions: {
      "Crest Embroidery": 50,
      "Woven Name Labels": 15,
    },
    gstPercent: 5,
    baseLeadDays: 21,
    weightGrams: 750,
    specs: {
      fabric: "Breathable Mafatlal-grade shirting & suiting blend",
    },
  },
  {
    category: "Laptop Bags",
    skuName: "Water-Resistant 15.6-inch Executive Laptop Backpack (USB Port)",
    slug: "laptop-bags-executive-15inch",
    sourceUrl: "https://factori.com/products",
    isReadyToShip: true,
    moqReady: 10,
    moqContract: 100,
    basePriceInr: 680,
    tierPricing: [
      { minQty: 1, maxQty: 99, unitPriceInr: 680 },
      { minQty: 100, maxQty: 299, unitPriceInr: 590 },
      { minQty: 300, maxQty: 999, unitPriceInr: 525 },
      { minQty: 1000, maxQty: null, unitPriceInr: 470 },
    ],
    customizationOptions: {
      "Metal Badge Branding": 45,
      "Embroidery": 40,
      "Screen Print": 25,
    },
    gstPercent: 18,
    baseLeadDays: 10,
    weightGrams: 780,
    specs: {
      material: "1680D Ballistic Nylon + Padded 15.6\" Laptop Sleeve",
      capacity: "26L with anti-theft pocket & trolley strap",
    },
  },
  {
    category: "School & College Bags",
    skuName: "Ergonomic 3-Compartment Student Backpack",
    slug: "school-bags-3-compartment",
    sourceUrl: "https://factori.com/products",
    isReadyToShip: true,
    moqReady: 25,
    moqContract: 100,
    basePriceInr: 440,
    tierPricing: [
      { minQty: 1, maxQty: 99, unitPriceInr: 440 },
      { minQty: 100, maxQty: 299, unitPriceInr: 385 },
      { minQty: 300, maxQty: 999, unitPriceInr: 340 },
      { minQty: 1000, maxQty: null, unitPriceInr: 305 },
    ],
    customizationOptions: {
      "Screen Print": 22,
      "Embroidery": 35,
    },
    gstPercent: 18,
    baseLeadDays: 12,
    weightGrams: 620,
    specs: {
      material: "900D PU-Coated Polyester",
    },
  },
  {
    category: "Tote Bags",
    skuName: "12 oz Heavy Canvas Promotional & Retail Tote Bag",
    slug: "tote-bags-12oz-canvas",
    sourceUrl: "https://factori.com/products",
    isReadyToShip: true,
    moqReady: 50,
    moqContract: 150,
    basePriceInr: 135,
    tierPricing: [
      { minQty: 1, maxQty: 99, unitPriceInr: 135 },
      { minQty: 100, maxQty: 299, unitPriceInr: 112 },
      { minQty: 300, maxQty: 999, unitPriceInr: 96 },
      { minQty: 1000, maxQty: null, unitPriceInr: 82 },
    ],
    customizationOptions: {
      "Screen Print": 18,
      "DTF Full-Color Print": 28,
      "Woven Private Label": 10,
    },
    gstPercent: 12,
    baseLeadDays: 7,
    weightGrams: 180,
    specs: {
      material: "100% Organic Cotton Canvas (340 GSM)",
      dimensions: "15 x 16 x 4 inch gusset",
    },
  },
  {
    category: "Water Bottles",
    skuName: "Double-Wall Vacuum Insulated Stainless Steel Flask (750 ml)",
    slug: "water-bottles-750ml-insulated",
    sourceUrl: "https://factori.com/products",
    isReadyToShip: true,
    moqReady: 25,
    moqContract: 100,
    basePriceInr: 340,
    tierPricing: [
      { minQty: 1, maxQty: 99, unitPriceInr: 340 },
      { minQty: 100, maxQty: 299, unitPriceInr: 295 },
      { minQty: 300, maxQty: 999, unitPriceInr: 258 },
      { minQty: 1000, maxQty: null, unitPriceInr: 229 },
    ],
    customizationOptions: {
      "Laser Engraving": 28,
      "UV Rotary Print": 35,
      "Custom Gift Box": 32,
    },
    gstPercent: 18,
    baseLeadDays: 7,
    weightGrams: 380,
    specs: {
      grade: "304 Food-Grade Stainless Steel",
      insulation: "12 hrs hot / 24 hrs cold",
    },
  },
  {
    category: "Corporate Gifting",
    skuName: "4-in-1 Executive Onboarding & Festive Corporate Gift Kit",
    slug: "corporate-gifting-4in1-executive-kit",
    sourceUrl: "https://factori.com/products",
    isReadyToShip: true,
    moqReady: 25,
    moqContract: 100,
    basePriceInr: 899,
    tierPricing: [
      { minQty: 1, maxQty: 99, unitPriceInr: 899 },
      { minQty: 100, maxQty: 299, unitPriceInr: 799 },
      { minQty: 300, maxQty: 999, unitPriceInr: 720 },
      { minQty: 1000, maxQty: null, unitPriceInr: 649 },
    ],
    customizationOptions: {
      "Laser + Emboss Co-Branding": 65,
      "Custom Magnetic Sleeve Box": 85,
    },
    gstPercent: 18,
    baseLeadDays: 10,
    weightGrams: 950,
    specs: {
      contents: "A5 PU Leather Diary + Metal Pen + 500ml Vacuum Flask + Keychain in foam-cut box",
    },
  },
  {
    category: "Diary",
    skuName: "A5 Hardbound PU Leatherette Corporate Notebook (192 Pages)",
    slug: "diary-a5-hardbound-pu",
    sourceUrl: "https://factori.com/products",
    isReadyToShip: true,
    moqReady: 50,
    moqContract: 100,
    basePriceInr: 175,
    tierPricing: [
      { minQty: 1, maxQty: 99, unitPriceInr: 175 },
      { minQty: 100, maxQty: 299, unitPriceInr: 148 },
      { minQty: 300, maxQty: 999, unitPriceInr: 129 },
      { minQty: 1000, maxQty: null, unitPriceInr: 112 },
    ],
    customizationOptions: {
      "Blind Deboss / Foil Stamp": 22,
      "Custom Insert Pages": 35,
    },
    gstPercent: 12,
    baseLeadDays: 8,
    weightGrams: 320,
    specs: {
      paper: "80 GSM Natural Shade Acid-Free Paper",
    },
  },
  {
    category: "Pens",
    skuName: "Matte Metal Rollerball Executive Pen",
    slug: "pens-matte-metal-rollerball",
    sourceUrl: "https://factori.com/products",
    isReadyToShip: true,
    moqReady: 100,
    moqContract: 300,
    basePriceInr: 58,
    tierPricing: [
      { minQty: 1, maxQty: 99, unitPriceInr: 58 },
      { minQty: 100, maxQty: 299, unitPriceInr: 49 },
      { minQty: 300, maxQty: 999, unitPriceInr: 42 },
      { minQty: 1000, maxQty: null, unitPriceInr: 36 },
    ],
    customizationOptions: {
      "Laser Engraving": 10,
    },
    gstPercent: 18,
    baseLeadDays: 6,
    weightGrams: 45,
    specs: {
      body: "Anodized Brass Barrel with German Ink Refill",
    },
  },
  {
    category: "Caps",
    skuName: "6-Panel Brushed Cotton Twill Baseball Cap",
    slug: "caps-6panel-cotton-twill",
    sourceUrl: "https://factori.com/products",
    isReadyToShip: true,
    moqReady: 25,
    moqContract: 100,
    basePriceInr: 145,
    tierPricing: [
      { minQty: 1, maxQty: 99, unitPriceInr: 145 },
      { minQty: 100, maxQty: 299, unitPriceInr: 122 },
      { minQty: 300, maxQty: 999, unitPriceInr: 105 },
      { minQty: 1000, maxQty: null, unitPriceInr: 92 },
    ],
    customizationOptions: {
      "3D Puff Embroidery": 32,
      "Screen Print": 18,
    },
    gstPercent: 12,
    baseLeadDays: 8,
    weightGrams: 110,
    specs: {
      closure: "Brass Buckle Strap",
    },
  },
  {
    category: "Cups & Mugs",
    skuName: "330 ml Ceramic Sublimation & Corporate Logo Mug",
    slug: "cups-mugs-330ml-ceramic",
    sourceUrl: "https://factori.com/products",
    isReadyToShip: true,
    moqReady: 36,
    moqContract: 108,
    basePriceInr: 115,
    tierPricing: [
      { minQty: 1, maxQty: 99, unitPriceInr: 115 },
      { minQty: 100, maxQty: 299, unitPriceInr: 96 },
      { minQty: 300, maxQty: 999, unitPriceInr: 82 },
      { minQty: 1000, maxQty: null, unitPriceInr: 72 },
    ],
    customizationOptions: {
      "Full-Wrap Sublimation Print": 20,
      "Individual Corrugated Box": 14,
    },
    gstPercent: 12,
    baseLeadDays: 7,
    weightGrams: 360,
    specs: {
      grade: "AAA Gloss Ceramic, Microwave & Dishwasher Safe",
    },
  },
  {
    category: "Towels",
    skuName: "550 GSM Combed Terry Hotel & Corporate Bath Towel",
    slug: "towels-550gsm-terry-bath",
    sourceUrl: "https://factori.com/products",
    isReadyToShip: true,
    moqReady: 50,
    moqContract: 200,
    basePriceInr: 275,
    tierPricing: [
      { minQty: 1, maxQty: 99, unitPriceInr: 275 },
      { minQty: 100, maxQty: 299, unitPriceInr: 242 },
      { minQty: 300, maxQty: 999, unitPriceInr: 215 },
      { minQty: 1000, maxQty: null, unitPriceInr: 192 },
    ],
    customizationOptions: {
      "Border Embroidery": 30,
      "Jacquard Woven Logo": 42,
    },
    gstPercent: 5,
    baseLeadDays: 14,
    weightGrams: 520,
    specs: {
      size: "70 x 140 cm, 100% Zero-Twist Cotton",
    },
  },
];

function computeZoneForState(state: string): {
  zoneName: string;
  transitDays: number;
  freightPerKgInr: number;
} {
  if (state === "Karnataka") {
    return { zoneName: "Hub Local (Bengaluru)", transitDays: 2, freightPerKgInr: 18 };
  }
  if (["Tamil Nadu", "Kerala", "Andhra Pradesh", "Telangana", "Puducherry", "Goa"].includes(state)) {
    return { zoneName: "South Zone", transitDays: 3, freightPerKgInr: 28 };
  }
  if (["Maharashtra", "Gujarat", "Madhya Pradesh", "Chhattisgarh", "Odisha", "Dadra and Nagar Haveli and Daman and Diu"].includes(state)) {
    return { zoneName: "West & Central Zone", transitDays: 4, freightPerKgInr: 36 };
  }
  if (["Delhi", "Haryana", "Uttar Pradesh", "Rajasthan", "Punjab", "Chandigarh", "West Bengal", "Bihar", "Jharkhand", "Uttarakhand"].includes(state)) {
    return { zoneName: "North & East Metro", transitDays: 5, freightPerKgInr: 44 };
  }
  return { zoneName: "Special / Remote Zone", transitDays: 7, freightPerKgInr: 62 };
}

async function main() {
  console.log("Seeding Factori CatalogItem records...");
  for (const item of CATALOG_SEED) {
    await prisma.catalogItem.upsert({
      where: { slug: item.slug },
      update: item,
      create: item,
    });
  }

  console.log("Seeding 36 Indian States & UTs ShippingZone records...");
  for (const state of INDIAN_STATES) {
    const zone = computeZoneForState(state);
    await prisma.shippingZone.upsert({
      where: { state },
      update: zone,
      create: { state, ...zone },
    });
  }

  console.log(`Seed complete: ${CATALOG_SEED.length} SKUs, ${INDIAN_STATES.length} shipping zones.`);
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
