import type { Category, Product, User } from '../models';
import type { AuthUser } from '../types';

function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function serializeUser(user: User): AuthUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone ?? null,
    profileImageUrl: user.profileImageUrl ?? null,
    referralCode: user.referralCode ?? null,
    rewardPoints: user.rewardPoints ?? 0,
    partnerProfile: user.partnerProfile
      ? {
          id: user.partnerProfile.id,
          businessName: user.partnerProfile.businessName,
          approvalStatus: user.partnerProfile.approvalStatus,
        }
      : null,
  };
}

export function serializeCategory(category: Category) {
  return {
    id: category.id,
    name: category.name,
    slug: category.slug,
    imageUrl: category.imageUrl ?? null,
    isVisible: category.isVisible,
    sortOrder: category.sortOrder,
  };
}

export function serializeProduct(
  product: Product & { reviews?: Array<{ rating: number }> }
) {
  const reviews = Array.isArray(product.reviews) ? product.reviews : [];
  const reviewCount = reviews.length;
  const rating =
    reviewCount > 0
      ? Number((reviews.reduce((sum, r) => sum + Number(r.rating), 0) / reviewCount).toFixed(1))
      : 4.5;

  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    unit: product.unit ?? null,
    price: Number(product.price),
    regularPrice:
      product.regularPrice !== null && product.regularPrice !== undefined
        ? Number(product.regularPrice)
        : null,
    salePrice:
      product.salePrice !== null && product.salePrice !== undefined
        ? Number(product.salePrice)
        : null,
    stock: Number(product.stock ?? 0),
    inStock: Number(product.stock ?? 0) > 0,
    description: product.description || '',
    imageUrl: product.imageUrl ?? null,
    isActive: product.isActive,
    isFeatured: product.isFeatured,
    brand: product.brand ?? undefined,
    highlights: safeJsonParse<string[]>(product.highlights, []),
    specifications: safeJsonParse<Record<string, string>>(product.specifications, {}),
    rating,
    reviewCount,
    categoryId: product.categoryId ?? null,
    category: product.category ? serializeCategory(product.category) : null,
    partnerId: product.partnerId ?? null,
    partner: product.partner
      ? {
          id: product.partner.id,
          name: product.partner.name,
          email: product.partner.email,
          businessName: product.partner.partnerProfile?.businessName ?? product.partner.name,
        }
      : null,
    createdAt: product.createdAt,
    updatedAt: product.updatedAt,
  };
}
