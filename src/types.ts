export interface Category {
  id: number;
  name: string;
}

export interface Product {
  id: number;
  name: string;
  price: number;
  regularPrice?: number | null;
  salePrice?: number | null;
  description?: string;
  imageUrl?: string | null;
  categoryId?: number | null;
  category?: Category | null;
}

export interface OrderItemInput {
  productId?: number;
  product?: { id?: number };
  quantity: number;
}

export interface OrderItem {
  productId: number;
  name: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface Order {
  id: number;
  status: string;
  customer: Record<string, unknown> | null;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  createdAt: string;
}

export interface ContactMessage {
  id: number;
  name: string;
  email: string;
  message: string;
  createdAt: string;
}
