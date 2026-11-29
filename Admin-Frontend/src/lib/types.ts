export type OrderStatus = "PENDING" | "CONFIRMED" | "PROCESSING" | "SHIPPED" | "DELIVERED" | "CANCELLED";
export type PaymentStatus = "PENDING" | "PAID" | "FAILED" | "REFUNDED";

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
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

export interface Stats {
  revenue: number;
  orders: number;
  products: number;
  users: number;
  last30Days: {
    revenue: number;
    orders: number;
    customers: number;
    revenueTrend: number | null;
    ordersTrend: number | null;
    customersTrend: number | null;
  };
  toFulfil: number;
  lowStock: number;
  outOfStock: number;
  lowStockThreshold: number;
  revenueByDay: { date: string; revenue: number; orders: number }[];
  ordersByStatus: Record<OrderStatus, number>;
  topProducts: { id: string; name: string; image: string | null; price: number; unitsSold: number }[];
  recentOrders: {
    id: string;
    orderNumber: string;
    status: OrderStatus;
    paymentStatus: PaymentStatus;
    totalAmount: number;
    createdAt: string;
    shippingName: string;
    user: { name: string; email: string } | null;
  }[];
  lowStockProducts: { id: string; name: string; sku: string; stock: number; images: string[] }[];
}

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
  transactionId: string | null;
  paidAt: string | null;
  createdAt: string;
  items: OrderItem[];
  user: { id: string; name: string; email: string; phone?: string | null } | null;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image: string | null;
  parentId: string | null;
  isActive: boolean;
  parent?: { id: string; name: string } | null;
  _count: { products: number; children: number };
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: string | number;
  discountPrice: string | number | null;
  stock: number;
  sku: string;
  images: string[];
  isActive: boolean;
  isFeatured: boolean;
  model3DUrl: string | null;
  model3DPoster: string | null;
  rating: number;
  numReviews: number;
  categoryId: string;
  category: { id: string; name: string; slug: string } | null;
  createdAt: string;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  avatar: string | null;
  role: "USER" | "ADMIN";
  isActive: boolean;
  createdAt: string;
  orderCount: number;
  totalSpent: number;
}
