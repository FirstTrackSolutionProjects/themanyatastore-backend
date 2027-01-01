import { DataTypes, Model, type InferAttributes, type InferCreationAttributes, type CreationOptional, type NonAttribute } from 'sequelize';
import { sequelize } from '../config/database';
import type {
  OrderStatus,
  PartnerApprovalStatus,
  TicketCategory,
  TicketPriority,
  TicketStatus,
  UserRole,
} from '../types';

export class User extends Model<InferAttributes<User>, InferCreationAttributes<User>> {
  declare id: CreationOptional<number>;
  declare name: string;
  declare email: string;
  declare passwordHash: string;
  declare role: CreationOptional<UserRole>;
  declare phone: CreationOptional<string | null>;
  declare profileImageUrl: CreationOptional<string | null>;
  declare referralCode: CreationOptional<string | null>;
  declare referredById: CreationOptional<number | null>;
  declare rewardPoints: CreationOptional<number>;
  declare isActive: CreationOptional<boolean>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;

  declare partnerProfile?: NonAttribute<PartnerProfile | null>;
}

User.init(
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    name: { type: DataTypes.STRING(120), allowNull: false },
    email: { type: DataTypes.STRING(180), allowNull: false, unique: true },
    passwordHash: { type: DataTypes.STRING(255), allowNull: false },
    role: {
      type: DataTypes.ENUM('customer', 'partner', 'super_admin'),
      allowNull: false,
      defaultValue: 'customer',
    },
    phone: { type: DataTypes.STRING(30), allowNull: true },
    profileImageUrl: { type: DataTypes.STRING(500), allowNull: true },
    referralCode: { type: DataTypes.STRING(24), allowNull: true, unique: true },
    referredById: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    rewardPoints: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: 'users' }
);

export class PartnerProfile extends Model<
  InferAttributes<PartnerProfile>,
  InferCreationAttributes<PartnerProfile>
> {
  declare id: CreationOptional<number>;
  declare userId: number;
  declare businessName: string;
  declare businessDescription: CreationOptional<string | null>;
  declare phone: CreationOptional<string | null>;
  declare address: CreationOptional<string | null>;
  declare gstNumber: CreationOptional<string | null>;
  declare approvalStatus: CreationOptional<PartnerApprovalStatus>;
  declare adminNotes: CreationOptional<string | null>;
  declare approvedAt: CreationOptional<Date | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;

  declare user?: NonAttribute<User>;
}

PartnerProfile.init(
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    userId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, unique: true },
    businessName: { type: DataTypes.STRING(160), allowNull: false },
    businessDescription: { type: DataTypes.TEXT, allowNull: true },
    phone: { type: DataTypes.STRING(30), allowNull: true },
    address: { type: DataTypes.STRING(300), allowNull: true },
    gstNumber: { type: DataTypes.STRING(40), allowNull: true },
    approvalStatus: {
      type: DataTypes.ENUM('pending', 'approved', 'suspended'),
      allowNull: false,
      defaultValue: 'pending',
    },
    adminNotes: { type: DataTypes.TEXT, allowNull: true },
    approvedAt: { type: DataTypes.DATE, allowNull: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: 'partner_profiles' }
);

export class Category extends Model<InferAttributes<Category>, InferCreationAttributes<Category>> {
  declare id: CreationOptional<number>;
  declare name: string;
  declare slug: string;
  declare imageUrl: CreationOptional<string | null>;
  declare isVisible: CreationOptional<boolean>;
  declare sortOrder: CreationOptional<number>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

Category.init(
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    name: { type: DataTypes.STRING(120), allowNull: false, unique: true },
    slug: { type: DataTypes.STRING(140), allowNull: false, unique: true },
    imageUrl: { type: DataTypes.STRING(500), allowNull: true },
    isVisible: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    sortOrder: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: 'categories' }
);

export class Product extends Model<InferAttributes<Product>, InferCreationAttributes<Product>> {
  declare id: CreationOptional<number>;
  declare partnerId: CreationOptional<number | null>;
  declare categoryId: CreationOptional<number | null>;
  declare name: string;
  declare slug: string;
  declare unit: CreationOptional<string | null>;
  declare price: number;
  declare regularPrice: CreationOptional<number | null>;
  declare salePrice: CreationOptional<number | null>;
  declare stock: CreationOptional<number>;
  declare description: CreationOptional<string>;
  declare imageUrl: CreationOptional<string | null>;
  declare isActive: CreationOptional<boolean>;
  declare isFeatured: CreationOptional<boolean>;
  declare brand: CreationOptional<string | null>;
  declare highlights: CreationOptional<string | null>;
  declare specifications: CreationOptional<string | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;

  declare category?: NonAttribute<Category | null>;
  declare partner?: NonAttribute<User | null>;
}

Product.init(
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    partnerId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    categoryId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    name: { type: DataTypes.STRING(180), allowNull: false },
    slug: { type: DataTypes.STRING(220), allowNull: false, unique: true },
    unit: { type: DataTypes.STRING(60), allowNull: true },
    price: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    regularPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
    salePrice: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
    stock: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    description: { type: DataTypes.TEXT, allowNull: false, defaultValue: '' },
    imageUrl: { type: DataTypes.STRING(500), allowNull: true },
    isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    isFeatured: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    brand: { type: DataTypes.STRING(120), allowNull: true },
    highlights: { type: DataTypes.TEXT, allowNull: true },
    specifications: { type: DataTypes.TEXT, allowNull: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: 'products' }
);

export class Order extends Model<InferAttributes<Order>, InferCreationAttributes<Order>> {
  declare id: CreationOptional<number>;
  declare orderNumber: string;
  declare customerId: number;
  declare status: CreationOptional<OrderStatus>;
  declare paymentMethod: CreationOptional<'cod' | 'online_pending'>;
  declare paymentStatus: CreationOptional<'pending' | 'paid' | 'refunded'>;
  declare shippingAddress: string;
  declare shippingCity: CreationOptional<string | null>;
  declare shippingPincode: CreationOptional<string | null>;
  declare customerPhone: CreationOptional<string | null>;
  declare subtotal: number;
  declare deliveryFee: number;
  declare handlingFee: CreationOptional<number>;
  declare discountAmount: CreationOptional<number>;
  declare couponCode: CreationOptional<string | null>;
  declare deliverySlot: CreationOptional<string>;
  declare estimatedEtaMinutes: CreationOptional<number>;
  declare total: number;
  declare notes: CreationOptional<string | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;

  declare items?: NonAttribute<OrderItem[]>;
  declare customer?: NonAttribute<User>;
}

Order.init(
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    orderNumber: { type: DataTypes.STRING(40), allowNull: false, unique: true },
    customerId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    status: {
      type: DataTypes.ENUM('placed', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled'),
      allowNull: false,
      defaultValue: 'placed',
    },
    paymentMethod: {
      type: DataTypes.ENUM('cod', 'online_pending'),
      allowNull: false,
      defaultValue: 'cod',
    },
    paymentStatus: {
      type: DataTypes.ENUM('pending', 'paid', 'refunded'),
      allowNull: false,
      defaultValue: 'pending',
    },
    shippingAddress: { type: DataTypes.TEXT, allowNull: false },
    shippingCity: { type: DataTypes.STRING(100), allowNull: true },
    shippingPincode: { type: DataTypes.STRING(20), allowNull: true },
    customerPhone: { type: DataTypes.STRING(30), allowNull: true },
    subtotal: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    deliveryFee: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    handlingFee: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
    discountAmount: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
    couponCode: { type: DataTypes.STRING(40), allowNull: true },
    deliverySlot: { type: DataTypes.STRING(80), allowNull: false, defaultValue: 'Express (10–20 mins)' },
    estimatedEtaMinutes: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 15 },
    total: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    notes: { type: DataTypes.TEXT, allowNull: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: 'orders' }
);

export class OrderItem extends Model<InferAttributes<OrderItem>, InferCreationAttributes<OrderItem>> {
  declare id: CreationOptional<number>;
  declare orderId: number;
  declare productId: number;
  declare partnerId: CreationOptional<number | null>;
  declare productName: string;
  declare unit: CreationOptional<string | null>;
  declare unitPrice: number;
  declare quantity: number;
  declare lineTotal: number;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;

  declare order?: NonAttribute<Order>;
  declare product?: NonAttribute<Product>;
  declare partner?: NonAttribute<User | null>;
}

OrderItem.init(
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    orderId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    productId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    partnerId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    productName: { type: DataTypes.STRING(180), allowNull: false },
    unit: { type: DataTypes.STRING(60), allowNull: true },
    unitPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    quantity: { type: DataTypes.INTEGER, allowNull: false },
    lineTotal: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: 'order_items' }
);

export class Referral extends Model<InferAttributes<Referral>, InferCreationAttributes<Referral>> {
  declare id: CreationOptional<number>;
  declare referrerId: number;
  declare referredUserId: number;
  declare rewarded: CreationOptional<boolean>;
  declare referrerPoints: CreationOptional<number>;
  declare referredPoints: CreationOptional<number>;
  declare rewardedAt: CreationOptional<Date | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;

  declare referredUser?: NonAttribute<User>;
}

Referral.init(
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    referrerId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    referredUserId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, unique: true },
    rewarded: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    referrerPoints: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 100 },
    referredPoints: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 50 },
    rewardedAt: { type: DataTypes.DATE, allowNull: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: 'referrals' }
);

export class PartnerTicket extends Model<
  InferAttributes<PartnerTicket>,
  InferCreationAttributes<PartnerTicket>
> {
  declare id: CreationOptional<number>;
  declare partnerId: number;
  declare subject: string;
  declare category: CreationOptional<TicketCategory>;
  declare priority: CreationOptional<TicketPriority>;
  declare description: string;
  declare status: CreationOptional<TicketStatus>;
  declare adminReply: CreationOptional<string | null>;
  declare resolvedAt: CreationOptional<Date | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;

  declare partner?: NonAttribute<User>;
}

PartnerTicket.init(
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    partnerId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    subject: { type: DataTypes.STRING(200), allowNull: false },
    category: {
      type: DataTypes.ENUM('product', 'payout', 'order', 'technical', 'other'),
      allowNull: false,
      defaultValue: 'other',
    },
    priority: {
      type: DataTypes.ENUM('low', 'medium', 'high'),
      allowNull: false,
      defaultValue: 'medium',
    },
    description: { type: DataTypes.TEXT, allowNull: false },
    status: {
      type: DataTypes.ENUM('open', 'in_progress', 'resolved', 'closed'),
      allowNull: false,
      defaultValue: 'open',
    },
    adminReply: { type: DataTypes.TEXT, allowNull: true },
    resolvedAt: { type: DataTypes.DATE, allowNull: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: 'partner_tickets' }
);

export class ContactMessage extends Model<
  InferAttributes<ContactMessage>,
  InferCreationAttributes<ContactMessage>
> {
  declare id: CreationOptional<number>;
  declare name: string;
  declare email: string;
  declare message: string;
  declare isRead: CreationOptional<boolean>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

ContactMessage.init(
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    name: { type: DataTypes.STRING(120), allowNull: false },
    email: { type: DataTypes.STRING(180), allowNull: false },
    message: { type: DataTypes.TEXT, allowNull: false },
    isRead: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: 'contact_messages' }
);

export class SiteSetting extends Model<
  InferAttributes<SiteSetting>,
  InferCreationAttributes<SiteSetting>
> {
  declare id: CreationOptional<number>;
  declare key: string;
  declare value: string;
  declare type: CreationOptional<'string' | 'number' | 'boolean' | 'json'>;
  declare description: CreationOptional<string | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

SiteSetting.init(
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    key: { type: DataTypes.STRING(80), allowNull: false, unique: true },
    value: { type: DataTypes.TEXT, allowNull: false },
    type: {
      type: DataTypes.ENUM('string', 'number', 'boolean', 'json'),
      allowNull: false,
      defaultValue: 'string',
    },
    description: { type: DataTypes.STRING(255), allowNull: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: 'site_settings' }
);


export class ProductReview extends Model<
  InferAttributes<ProductReview>,
  InferCreationAttributes<ProductReview>
> {
  declare id: CreationOptional<number>;
  declare productId: number;
  declare userId: CreationOptional<number | null>;
  declare author: string;
  declare rating: number;
  declare comment: string;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

ProductReview.init(
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    productId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    userId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    author: { type: DataTypes.STRING(120), allowNull: false },
    rating: { type: DataTypes.TINYINT.UNSIGNED, allowNull: false, defaultValue: 5 },
    comment: { type: DataTypes.TEXT, allowNull: false },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: 'product_reviews' }
);


export class Address extends Model<InferAttributes<Address>, InferCreationAttributes<Address>> {
  declare id: CreationOptional<number>;
  declare userId: number;
  declare label: CreationOptional<string>;
  declare line1: string;
  declare landmark: CreationOptional<string | null>;
  declare city: string;
  declare pincode: string;
  declare phone: CreationOptional<string | null>;
  declare isDefault: CreationOptional<boolean>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

Address.init(
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    userId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    label: { type: DataTypes.STRING(40), allowNull: false, defaultValue: 'Home' },
    line1: { type: DataTypes.STRING(255), allowNull: false },
    landmark: { type: DataTypes.STRING(180), allowNull: true },
    city: { type: DataTypes.STRING(100), allowNull: false },
    pincode: { type: DataTypes.STRING(12), allowNull: false },
    phone: { type: DataTypes.STRING(30), allowNull: true },
    isDefault: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: 'addresses' }
);

export class Coupon extends Model<InferAttributes<Coupon>, InferCreationAttributes<Coupon>> {
  declare id: CreationOptional<number>;
  declare code: string;
  declare description: CreationOptional<string | null>;
  declare discountType: 'percent' | 'flat';
  declare discountValue: number;
  declare minOrderAmount: CreationOptional<number>;
  declare maxDiscount: CreationOptional<number | null>;
  declare usageLimit: CreationOptional<number | null>;
  declare usedCount: CreationOptional<number>;
  declare isActive: CreationOptional<boolean>;
  declare expiresAt: CreationOptional<Date | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

Coupon.init(
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    code: { type: DataTypes.STRING(40), allowNull: false, unique: true },
    description: { type: DataTypes.STRING(255), allowNull: true },
    discountType: { type: DataTypes.ENUM('percent', 'flat'), allowNull: false, defaultValue: 'flat' },
    discountValue: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    minOrderAmount: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
    maxDiscount: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
    usageLimit: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    usedCount: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
    isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    expiresAt: { type: DataTypes.DATE, allowNull: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: 'coupons' }
);

export class ServiceZone extends Model<
  InferAttributes<ServiceZone>,
  InferCreationAttributes<ServiceZone>
> {
  declare id: CreationOptional<number>;
  declare pincode: string;
  declare areaName: string;
  declare city: string;
  declare etaMinutes: CreationOptional<number>;
  declare isServiceable: CreationOptional<boolean>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

ServiceZone.init(
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    pincode: { type: DataTypes.STRING(12), allowNull: false, unique: true },
    areaName: { type: DataTypes.STRING(120), allowNull: false },
    city: { type: DataTypes.STRING(100), allowNull: false },
    etaMinutes: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 15 },
    isServiceable: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: 'service_zones' }
);

// Associations
User.hasOne(PartnerProfile, { foreignKey: 'userId', as: 'partnerProfile', onDelete: 'CASCADE' });
PartnerProfile.belongsTo(User, { foreignKey: 'userId', as: 'user' });

Category.hasMany(Product, { foreignKey: 'categoryId', as: 'products', onDelete: 'SET NULL' });
Product.belongsTo(Category, { foreignKey: 'categoryId', as: 'category' });

User.hasMany(Product, { foreignKey: 'partnerId', as: 'products', onDelete: 'SET NULL' });
Product.belongsTo(User, { foreignKey: 'partnerId', as: 'partner' });

User.hasMany(Order, { foreignKey: 'customerId', as: 'orders', onDelete: 'RESTRICT' });
Order.belongsTo(User, { foreignKey: 'customerId', as: 'customer' });

Order.hasMany(OrderItem, { foreignKey: 'orderId', as: 'items', onDelete: 'CASCADE' });
OrderItem.belongsTo(Order, { foreignKey: 'orderId', as: 'order' });

Product.hasMany(OrderItem, { foreignKey: 'productId', as: 'orderItems', onDelete: 'RESTRICT' });
OrderItem.belongsTo(Product, { foreignKey: 'productId', as: 'product' });

User.hasMany(OrderItem, { foreignKey: 'partnerId', as: 'partnerOrderItems', onDelete: 'SET NULL' });
OrderItem.belongsTo(User, { foreignKey: 'partnerId', as: 'partner' });

User.hasMany(Referral, { foreignKey: 'referrerId', as: 'sentReferrals', onDelete: 'CASCADE' });
Referral.belongsTo(User, { foreignKey: 'referrerId', as: 'referrer' });
Referral.belongsTo(User, { foreignKey: 'referredUserId', as: 'referredUser' });

User.hasMany(PartnerTicket, { foreignKey: 'partnerId', as: 'tickets', onDelete: 'CASCADE' });
PartnerTicket.belongsTo(User, { foreignKey: 'partnerId', as: 'partner' });

Product.hasMany(ProductReview, { foreignKey: 'productId', as: 'reviews', onDelete: 'CASCADE' });
ProductReview.belongsTo(Product, { foreignKey: 'productId', as: 'product' });

User.hasMany(Address, { foreignKey: 'userId', as: 'addresses', onDelete: 'CASCADE' });
Address.belongsTo(User, { foreignKey: 'userId', as: 'user' });

export { sequelize };
