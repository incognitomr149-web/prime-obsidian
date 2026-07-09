import { PrismaClient } from "@prisma/client";
import { db } from "../src/lib/db";

const slugify = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

async function main() {
  console.log("🌱 Seeding OBSIDIAN catalog...");

  // ── Admin user ─────────────────────────────────────────────
  const bcrypt = await import("bcryptjs");
  const adminPass = await bcrypt.hash("Admin@12345", 12);
  const admin = await db.user.upsert({
    where: { email: "admin@obsidian.example.com" },
    update: {},
    create: {
      email: "admin@obsidian.example.com",
      name: "OBSIDIAN Concierge",
      passwordHash: adminPass,
      role: "ADMIN",
      emailVerified: new Date(),
    },
  });

  const demoPass = await bcrypt.hash("Customer@12345", 12);
  const demo = await db.user.upsert({
    where: { email: "demo@obsidian.example.com" },
    update: {},
    create: {
      email: "demo@obsidian.example.com",
      name: "Valued Client",
      passwordHash: demoPass,
      role: "CUSTOMER",
      emailVerified: new Date(),
    },
  });

  // ── Categories ─────────────────────────────────────────────
  const categories = [
    { name: "Audio", slug: "audio", description: "Reference-grade listening, crafted for connoisseurs.", imageUrl: "/products/headphones.png" },
    { name: "Wearables", slug: "wearables", description: "Intelligent companions in titanium and sapphire.", imageUrl: "/products/watch.png" },
    { name: "Workspace", slug: "workspace", description: "Instruments for the considered desk.", imageUrl: "/products/keyboard.png" },
    { name: "Power", slug: "power", description: "Energy, distilled to its finest form.", imageUrl: "/products/charger.png" },
    { name: "Mobile", slug: "mobile", description: "Protection and poise for your everyday device.", imageUrl: "/products/phonecase.png" },
    { name: "Travel", slug: "travel", description: "Engineered for the discerning journey.", imageUrl: "/products/sleeve.png" },
  ];
  const catMap: Record<string, string> = {};
  for (const c of categories) {
    const rec = await db.category.upsert({
      where: { slug: c.slug },
      update: {},
      create: c,
    });
    catMap[c.slug] = rec.id;
  }

  // ── Products ───────────────────────────────────────────────
  type SeedProduct = {
    name: string; sku: string; cat: string; price: number; compareAt?: number;
    stock: number; featured?: boolean; limited?: boolean; rating?: number; reviewCount?: number;
    description: string; features: string[]; specs: Record<string, string>;
    image: string; variants?: { name: string; value: string; priceAdjustment?: number; stock?: number }[];
  };

  const products: SeedProduct[] = [
    {
      name: "Obsidian Pro ANC Headphones",
      sku: "OBS-AUD-001", cat: "audio", price: 749, compareAt: 899, stock: 24, featured: true, rating: 4.9, reviewCount: 128,
      description: "Reference-grade adaptive noise cancellation housed in milled titanium and memory-foam leather. Forty hours of playback, tuned by ear in our atelier.",
      features: ["Adaptive ANC with 6-mic array", "40-hour battery, USB-C fast charge", "Lossless USB-C audio", "Hand-stitched nappa leather cushions"],
      specs: { Driver: "40mm beryllium", Bluetooth: "5.4 / LDAC", Weight: "284g", Warranty: "3 years" },
      image: "/products/headphones.png",
      variants: [
        { name: "Finish", value: "Obsidian Black", stock: 14 },
        { name: "Finish", value: "Brushed Titanium", priceAdjustment: 80, stock: 10 },
      ],
    },
    {
      name: "Aether Wireless Earbuds",
      sku: "OBS-AUD-002", cat: "audio", price: 329, stock: 40, featured: true, rating: 4.8, reviewCount: 86,
      description: "Featherweight titanium-shell earbuds with spatial audio and a charging case machined from a single billet.",
      features: ["Spatial audio with head tracking", "8-hour per-charge playback", "Titanium charging case", "IPX5 sweat resistance"],
      specs: { Driver: "11mm dynamic", Bluetooth: "5.4", Case: "Titanium", Weight: "4.6g each" },
      image: "/products/earbuds.png",
    },
    {
      name: "Chrono S Smartwatch",
      sku: "OBS-WEAR-001", cat: "wearables", price: 1099, compareAt: 1249, stock: 18, featured: true, limited: true, rating: 4.9, reviewCount: 54,
      description: "A grade-5 titanium case, sapphire crystal, and a sapphire ECG sensor. Health intelligence, presented with restraint.",
      features: ["Grade-5 titanium case", "Sapphire crystal + AMOLED", "ECG, SpO2, sleep stages", "14-day battery life"],
      specs: { Case: "42mm titanium", Display: "1.4\" AMOLED", Water: "10 ATM", Battery: "14 days" },
      image: "/products/watch.png",
      variants: [
        { name: "Strap", value: "Black Leather", stock: 9 },
        { name: "Strap", value: "Titanium Link", priceAdjustment: 120, stock: 9 },
      ],
    },
    {
      name: "Halo Smart Ring",
      sku: "OBS-WEAR-002", cat: "wearables", price: 399, stock: 30, featured: false, rating: 4.7, reviewCount: 41,
      description: "A whisper of titanium on the finger, reading your sleep, recovery, and readiness without a screen in sight.",
      features: ["Sleep & recovery tracking", "7-day battery", "Brushed titanium", "No subscription required"],
      specs: { Material: "Titanium", Sensors: "PPG, temperature", Battery: "7 days", Waterproof: "100m" },
      image: "/products/ring.png",
    },
    {
      name: "Titan Mechanical Keyboard",
      sku: "OBS-WS-001", cat: "workspace", price: 459, stock: 22, featured: true, rating: 4.9, reviewCount: 73,
      description: "An aerospace-grade aluminium chassis, gasket-mounted plate, and pre-lubed linear switches. Tuned to a satisfying thunk.",
      features: ["Gasket-mounted aluminium", "Pre-lubed linear switches", "Hot-swappable", "USB-C + Bluetooth"],
      specs: { Layout: "75%", Switches: "Linear, lubed", Material: "Aluminium", Backlight: "Per-key RGB" },
      image: "/products/keyboard.png",
    },
    {
      name: "Glide Wireless Mouse",
      sku: "OBS-WS-002", cat: "workspace", price: 189, stock: 35, featured: false, rating: 4.7, reviewCount: 38,
      description: "A magnesium chassis sculpted for the hand, with a magnetic charging dock in milled aluminium.",
      features: ["Magnesium shell", "8000 DPI sensor", "Magnetic charging dock", "Multi-device pairing"],
      specs: { Sensor: "8000 DPI", Battery: "70 days", Weight: "74g", Connect: "USB-C / BT" },
      image: "/products/mouse.png",
    },
    {
      name: "Carbon Wireless Charger",
      sku: "OBS-PWR-001", cat: "power", price: 129, stock: 60, featured: false, rating: 4.6, reviewCount: 52,
      description: "A disc of carbon fibre and matte metal, delivering 15W to any Qi device with thermal precision.",
      features: ["15W Qi charging", "Carbon-fibre surface", "Thermal protection", "USB-C included"],
      specs: { Output: "15W", Input: "USB-C PD", Material: "Carbon fibre", Diameter: "96mm" },
      image: "/products/charger.png",
    },
    {
      name: "Vault Power Bank",
      sku: "OBS-PWR-002", cat: "power", price: 149, compareAt: 179, stock: 48, featured: true, rating: 4.8, reviewCount: 29,
      description: "10,000 mAh in a brushed-aluminium sleeve no thicker than a pen, with a hidden OLED charge display.",
      features: ["10,000 mAh", "65W USB-C PD", "Hidden OLED display", "Pass-through charging"],
      specs: { Capacity: "10000 mAh", Output: "65W", Display: "OLED", Material: "Aluminium" },
      image: "/products/powerbank.png",
    },
    {
      name: "Velluto Leather Phone Case",
      sku: "OBS-MOB-001", cat: "mobile", price: 89, stock: 80, featured: false, rating: 4.7, reviewCount: 64,
      description: "Full-grain Italian leather over a shock-diffusing core, patinaing beautifully with use.",
      features: ["Full-grain Italian leather", "Military-grade drop core", "Microfibre lining", "Wireless-charge ready"],
      specs: { Material: "Italian leather", Drop: "4m rated", Lining: "Microfibre", Wireless: "Yes" },
      image: "/products/phonecase.png",
      variants: [
        { name: "Device", value: "iPhone 15 Pro", stock: 30 },
        { name: "Device", value: "iPhone 15 Pro Max", stock: 25 },
        { name: "Device", value: "Galaxy S24", stock: 25 },
      ],
    },
    {
      name: "Noir Laptop Sleeve",
      sku: "OBS-TRV-001", cat: "travel", price: 169, compareAt: 199, stock: 28, featured: false, limited: true, rating: 4.8, reviewCount: 22,
      description: "A slim sleeve of waxed leather and carbon-fibre weave, lined in charcoal suede for devices up to 16 inches.",
      features: ["Waxed leather + carbon weave", "Charcoal suede lining", "Magnetic closure", "Fits 16\" laptops"],
      specs: { Size: "16\"", Material: "Leather + carbon", Lining: "Suede", Closure: "Magnetic" },
      image: "/products/sleeve.png",
    },
  ];

  for (const p of products) {
    const slug = slugify(p.name);
    const rec = await db.product.upsert({
      where: { slug },
      update: {
        price: p.price,
        compareAtPrice: p.compareAt ?? null,
        stock: p.stock,
        isFeatured: !!p.featured,
        isLimited: !!p.limited,
        rating: p.rating ?? 0,
        reviewCount: p.reviewCount ?? 0,
      },
      create: {
        name: p.name,
        slug,
        sku: p.sku,
        description: p.description,
        features: JSON.stringify(p.features),
        specs: JSON.stringify(p.specs),
        price: p.price,
        compareAtPrice: p.compareAt ?? null,
        stock: p.stock,
        lowStockThreshold: 5,
        isFeatured: !!p.featured,
        isLimited: !!p.limited,
        rating: p.rating ?? 0,
        reviewCount: p.reviewCount ?? 0,
        categoryId: catMap[p.cat],
      },
    });
    // images
    const existingImg = await db.productImage.count({ where: { productId: rec.id } });
    if (existingImg === 0) {
      await db.productImage.create({
        data: { productId: rec.id, url: p.image, altText: p.name, position: 0 },
      });
    }
    // variants
    if (p.variants?.length) {
      const existingVar = await db.productVariant.count({ where: { productId: rec.id } });
      if (existingVar === 0) {
        for (const v of p.variants) {
          await db.productVariant.create({
            data: {
              productId: rec.id,
              name: v.name,
              value: v.value,
              priceAdjustment: v.priceAdjustment ?? 0,
              stock: v.stock ?? 0,
            },
          });
        }
      }
    }
  }

  // ── Coupons ────────────────────────────────────────────────
  await db.coupon.upsert({
    where: { code: "WELCOME10" },
    update: {},
    create: {
      code: "WELCOME10",
      description: "10% off your first order",
      type: "PERCENT",
      value: 10,
      minOrder: 100,
      isActive: true,
    },
  });
  await db.coupon.upsert({
    where: { code: "OBSIDIAN50" },
    update: {},
    create: {
      code: "OBSIDIAN50",
      description: "$50 off orders over $500",
      type: "FIXED",
      value: 50,
      minOrder: 500,
      isActive: true,
    },
  });

  console.log(`✅ Seeded ${products.length} products, ${categories.length} categories, 2 users, 2 coupons`);
  console.log(`   Admin:  admin@obsidian.example.com / Admin@12345`);
  console.log(`   Demo:   demo@obsidian.example.com / Customer@12345`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
