export interface CategoryRef {
  id: string;
  name: string;
  slug: string;
}

export interface Category extends CategoryRef {
  description?: string | null;
  image?: string | null;
  _count?: { products: number };
}

/** A product normalised for the UI (prices are numbers, discount precomputed). */
export interface Product {
  id: string;
  slug: string;
  name: string;
  description: string;
  /** Price the customer pays. */
  price: number;
  /** List price before discount (equals price when not discounted). */
  originalPrice: number;
  discountPercent: number;
  stock: number;
  images: string[];
  category: CategoryRef | null;
  rating: number;
  numReviews: number;
  isFeatured: boolean;
  model3DUrl: string | null;
  model3DPoster: string | null;
}

export interface Address {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
}

export interface CartItem {
  id: string;
  productId: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  product: {
    id: string;
    name: string;
    slug: string;
    images: string[];
    stock: number;
    isActive: boolean;
  };
}

export interface Cart {
  id: string;
  items: CartItem[];
  subtotal: number;
  itemCount: number;
}

export type OrderStatus = "PENDING" | "CONFIRMED" | "PROCESSING" | "SHIPPED" | "DELIVERED" | "CANCELLED";
export type PaymentStatus = "PENDING" | "PAID" | "FAILED" | "REFUNDED";

export interface OrderItem {
  id: string;
  productId: string;
  name: string;
  price: string | number;
  quantity: number;
  image: string | null;
}

export interface Order {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  shippingName: string;
  shippingPhone: string;
  shippingStreet: string;
  shippingCity: string;
  shippingState: string;
  shippingPostal: string;
  shippingCountry: string;
  subtotal: string | number;
  shippingFee: string | number;
  totalAmount: string | number;
  paymentMethod: string | null;
  paidAt: string | null;
  createdAt: string;
  items: OrderItem[];
}

export interface Review {
  id: string;
  userId: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  user: { id: string; name: string; avatar: string | null };
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: "USER" | "ADMIN" | string;
  phone?: string | null;
  avatar?: string | null;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}
