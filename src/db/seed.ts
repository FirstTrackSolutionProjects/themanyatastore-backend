import bcrypt from 'bcryptjs';
import { connectDatabase, sequelize } from '../config/database';
import { Category, Coupon, PartnerProfile, Product, ServiceZone, SiteSetting, User } from '../models';
import { generateReferralCode, slugify } from '../utils/helpers';
import { DEFAULT_SETTINGS } from '../utils/settings';

const SEED_CATEGORIES = [
  { name: 'Groceries', imageUrl: '/images/categories/groceries.webp', sortOrder: 1 },
  { name: 'Fresh Vegetables', imageUrl: '/images/categories/vegetables.webp', sortOrder: 2 },
  { name: 'Dairy', imageUrl: '/images/categories/dairy.webp', sortOrder: 3 },
  { name: 'Snacks', imageUrl: '/images/categories/snacks.webp', sortOrder: 4 },
  { name: 'Beverages', imageUrl: '/images/photos/snacks-beverages.webp', sortOrder: 5 },
  { name: 'Bakery', imageUrl: '/images/photos/bakery.webp', sortOrder: 6 },
  { name: 'Personal Care', imageUrl: '/images/photos/personal-care.webp', sortOrder: 7 },
  { name: 'Baby Care', imageUrl: '/images/categories/baby-care.webp', sortOrder: 8 },
  { name: 'Pharma & Wellness', imageUrl: '/images/categories/pharma.webp', sortOrder: 9 },
  { name: 'Household', imageUrl: null, sortOrder: 10 },
  { name: 'Mobile Accessories', imageUrl: '/images/categories/mobile-accessories.webp', sortOrder: 11 },
  { name: 'Footwear', imageUrl: '/images/categories/footwear.webp', sortOrder: 12 },
  { name: 'Garments', imageUrl: '/images/categories/garments.webp', sortOrder: 13 },
  { name: 'Sports Stuff', imageUrl: '/images/categories/sports.webp', sortOrder: 14 },
  { name: 'Flowers', imageUrl: '/images/categories/flowers.webp', sortOrder: 15 },
];

const SEED_PRODUCTS = [
  { name: 'Fresh Tomato', unit: '1 kg', price: 39, regularPrice: null, category: 'Fresh Vegetables', imageUrl: '/images/products/tomato.webp', description: 'Farm-fresh red tomatoes, sorted and washed.', stock: 80, isFeatured: true },
  { name: 'Onion', unit: '1 kg', price: 32, regularPrice: 40, category: 'Fresh Vegetables', imageUrl: '/images/products/onion.webp', description: 'Medium-size onions for everyday cooking.', stock: 120, isFeatured: true },
  { name: 'Potato', unit: '1 kg', price: 28, regularPrice: null, category: 'Fresh Vegetables', imageUrl: '/images/products/potato.webp', description: 'Fresh potatoes, great for daily use.', stock: 150, isFeatured: false },
  { name: 'Fresh Spinach', unit: '250 g', price: 20, regularPrice: null, category: 'Fresh Vegetables', imageUrl: '/images/products/spinach.webp', description: 'Tender spinach leaves, cleaned and ready to cook.', stock: 60, isFeatured: false },
  { name: 'Full Cream Milk', unit: '1 L', price: 68, regularPrice: null, category: 'Dairy', imageUrl: '/images/products/milk.webp', description: 'Fresh full cream milk, delivered chilled.', stock: 90, isFeatured: true },
  { name: 'Paneer', unit: '200 g', price: 90, regularPrice: 100, category: 'Dairy', imageUrl: '/images/products/paneer.webp', description: 'Soft, fresh paneer block.', stock: 45, isFeatured: true },
  { name: 'Salted Butter', unit: '100 g', price: 58, regularPrice: null, category: 'Dairy', imageUrl: '/images/products/butter.webp', description: 'Creamy salted butter for breakfast and baking.', stock: 50, isFeatured: false },
  { name: 'Fresh Curd', unit: '400 g', price: 45, regularPrice: null, category: 'Dairy', imageUrl: '/images/products/curd.webp', description: 'Thick and creamy set curd.', stock: 70, isFeatured: false },
  { name: 'Classic Salted Chips', unit: '52 g', price: 20, regularPrice: null, category: 'Snacks', imageUrl: '/images/products/chips.webp', description: 'Crispy salted potato chips.', stock: 200, isFeatured: true },
  { name: 'Cream Biscuits Family Pack', unit: '300 g', price: 60, regularPrice: null, category: 'Snacks', imageUrl: '/images/products/biscuits.webp', description: 'Family pack of cream biscuits.', stock: 110, isFeatured: false },
  { name: 'Masala Namkeen', unit: '200 g', price: 75, regularPrice: null, category: 'Snacks', imageUrl: '/images/products/namkeen.webp', description: 'Crunchy spiced namkeen for snack time.', stock: 85, isFeatured: false },
  { name: 'Mixed Fruit Juice', unit: '1 L', price: 99, regularPrice: 120, category: 'Beverages', imageUrl: '/images/products/juice.webp', description: 'Refreshing mixed fruit juice.', stock: 65, isFeatured: true },
  { name: 'Packaged Drinking Water', unit: '1 L', price: 20, regularPrice: null, category: 'Beverages', imageUrl: '/images/products/water.webp', description: 'Packaged drinking water.', stock: 300, isFeatured: false },
  { name: 'Whole Wheat Bread', unit: '400 g', price: 45, regularPrice: null, category: 'Bakery', imageUrl: '/images/products/bread.webp', description: 'Soft whole wheat sandwich bread.', stock: 40, isFeatured: false },
  { name: 'Butter Cookies', unit: '150 g', price: 55, regularPrice: null, category: 'Bakery', imageUrl: '/images/products/cookies.webp', description: 'Buttery cookies, perfect with tea.', stock: 75, isFeatured: false },
  { name: 'Hand Wash Refill', unit: '250 ml', price: 95, regularPrice: 110, category: 'Personal Care', imageUrl: '/images/products/handwash.webp', description: 'Gentle hand wash refill pack.', stock: 60, isFeatured: false },
  { name: 'Toothpaste', unit: '150 g', price: 75, regularPrice: null, category: 'Personal Care', imageUrl: '/images/products/toothpaste.webp', description: 'Daily toothpaste for fresh breath.', stock: 95, isFeatured: false },
  { name: 'Baby Wipes', unit: '72 pcs', price: 120, regularPrice: null, category: 'Baby Care', imageUrl: '/images/products/baby-wipes.webp', description: 'Soft, gentle baby wipes.', stock: 50, isFeatured: false },
  { name: 'First Aid Bandage Pack', unit: '1 pack', price: 49, regularPrice: null, category: 'Pharma & Wellness', imageUrl: '/images/products/bandages.webp', description: 'Assorted bandages for minor cuts.', stock: 100, isFeatured: false },
  { name: 'Basmati Rice', unit: '5 kg', price: 499, regularPrice: 560, category: 'Groceries', imageUrl: '/images/products/rice.webp', description: 'Long-grain basmati rice.', stock: 40, isFeatured: true },
  { name: 'Toor Dal', unit: '1 kg', price: 160, regularPrice: null, category: 'Groceries', imageUrl: '/images/products/toor-dal.webp', description: 'Split pigeon peas, cleaned.', stock: 80, isFeatured: true },
  { name: 'Refined Sunflower Oil', unit: '1 L', price: 150, regularPrice: null, category: 'Groceries', imageUrl: '/images/products/sunflower-oil.webp', description: 'Refined sunflower cooking oil.', stock: 70, isFeatured: false },
];

async function runSeed() {
  await connectDatabase();
  await sequelize.sync();

  // 1. Seed site settings (without overwriting owner-modified settings)
  for (const setting of DEFAULT_SETTINGS) {
    await SiteSetting.findOrCreate({
      where: { key: setting.key },
      defaults: setting,
    });
  }

  // 2. Seed Super Admin (Owner)
  const adminEmail = (process.env.SEED_ADMIN_EMAIL || 'owner@themanyatastore.com').toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'ChangeMe@Admin123';
  const adminName = process.env.SEED_ADMIN_NAME || 'ManyataStore Owner';

  const [adminUser] = await User.findOrCreate({
    where: { email: adminEmail },
    defaults: {
      name: adminName,
      email: adminEmail,
      passwordHash: await bcrypt.hash(adminPassword, 12),
      role: 'super_admin',
      referralCode: generateReferralCode(adminName),
      isActive: true,
    },
  });

  // 3. Seed approved Partner account
  const partnerEmail = (process.env.SEED_PARTNER_EMAIL || 'partner@themanyatastore.com').toLowerCase();
  const partnerPassword = process.env.SEED_PARTNER_PASSWORD || 'ChangeMe@Partner123';
  const partnerName = process.env.SEED_PARTNER_NAME || 'Fresh Harvest Mart';

  const [partnerUser] = await User.findOrCreate({
    where: { email: partnerEmail },
    defaults: {
      name: partnerName,
      email: partnerEmail,
      passwordHash: await bcrypt.hash(partnerPassword, 12),
      role: 'partner',
      referralCode: generateReferralCode(partnerName),
      isActive: true,
    },
  });

  await PartnerProfile.findOrCreate({
    where: { userId: partnerUser.id },
    defaults: {
      userId: partnerUser.id,
      businessName: partnerName,
      businessDescription: 'Verified grocery & daily essentials seller on ManyataStore.',
      approvalStatus: 'approved',
      approvedAt: new Date(),
    },
  });

  // 4. Seed Customer account
  const customerEmail = (process.env.SEED_CUSTOMER_EMAIL || 'customer@themanyatastore.com').toLowerCase();
  const customerPassword = process.env.SEED_CUSTOMER_PASSWORD || 'ChangeMe@Customer123';
  const customerName = process.env.SEED_CUSTOMER_NAME || 'Demo Customer';

  await User.findOrCreate({
    where: { email: customerEmail },
    defaults: {
      name: customerName,
      email: customerEmail,
      passwordHash: await bcrypt.hash(customerPassword, 12),
      role: 'customer',
      referralCode: generateReferralCode(customerName),
      isActive: true,
    },
  });

  // 5. Seed Categories
  const categoryMap = new Map<string, Category>();
  for (const cat of SEED_CATEGORIES) {
    const [row] = await Category.findOrCreate({
      where: { slug: slugify(cat.name) },
      defaults: {
        name: cat.name,
        slug: slugify(cat.name),
        imageUrl: cat.imageUrl,
        sortOrder: cat.sortOrder,
        isVisible: true,
      },
    });
    categoryMap.set(cat.name, row);
  }

  // 6. Seed Products assigned to the seeded partner
  for (const prod of SEED_PRODUCTS) {
    const category = categoryMap.get(prod.category);
    const slug = slugify(prod.name);
    await Product.findOrCreate({
      where: { slug },
      defaults: {
        name: prod.name,
        slug,
        unit: prod.unit,
        price: prod.price,
        regularPrice: prod.regularPrice,
        salePrice: prod.regularPrice && prod.regularPrice > prod.price ? prod.price : null,
        stock: prod.stock,
        description: prod.description,
        imageUrl: prod.imageUrl,
        categoryId: category?.id ?? null,
        partnerId: partnerUser.id,
        isActive: true,
        isFeatured: prod.isFeatured,
      },
    });
  }


  // 7. Seed Quick-Delivery Service Zones (sample pincodes; owner can manage in /admin)
  const SEED_ZONES = [
    { pincode: '700001', areaName: 'Dalhousie / BBD Bagh', city: 'Kolkata', etaMinutes: 12 },
    { pincode: '700016', areaName: 'Park Street', city: 'Kolkata', etaMinutes: 14 },
    { pincode: '700091', areaName: 'Salt Lake Sector V', city: 'Kolkata', etaMinutes: 15 },
    { pincode: '700156', areaName: 'New Town', city: 'Kolkata', etaMinutes: 18 },
    { pincode: '560001', areaName: 'MG Road', city: 'Bengaluru', etaMinutes: 12 },
    { pincode: '400001', areaName: 'Fort', city: 'Mumbai', etaMinutes: 15 },
    { pincode: '110001', areaName: 'Connaught Place', city: 'New Delhi', etaMinutes: 14 },
  ];
  for (const z of SEED_ZONES) {
    await ServiceZone.findOrCreate({ where: { pincode: z.pincode }, defaults: { ...z, isServiceable: true } });
  }

  // 8. Seed Promo Coupons (owner can add/disable in /admin)
  const SEED_COUPONS = [
    { code: 'WELCOME50', description: '₹50 off on your order above ₹299', discountType: 'flat' as const, discountValue: 50, minOrderAmount: 299, maxDiscount: null },
    { code: 'FRESH15', description: '15% off up to ₹150 on orders above ₹499', discountType: 'percent' as const, discountValue: 15, minOrderAmount: 499, maxDiscount: 150 },
    { code: 'EXPRESS20', description: 'Flat ₹20 off on orders above ₹199', discountType: 'flat' as const, discountValue: 20, minOrderAmount: 199, maxDiscount: null },
  ];
  for (const c of SEED_COUPONS) {
    await Coupon.findOrCreate({ where: { code: c.code }, defaults: { ...c, isActive: true } });
  }

  console.log('Seed complete!');
  console.log(`  - Super Admin: ${adminUser.email}`);
  console.log(`  - Partner:     ${partnerUser.email}`);
  console.log(`  - Customer:    ${customerEmail}`);
  console.log(`  - Categories:  ${SEED_CATEGORIES.length}`);
  console.log(`  - Products:    ${SEED_PRODUCTS.length}`);
  await sequelize.close();
}

runSeed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
