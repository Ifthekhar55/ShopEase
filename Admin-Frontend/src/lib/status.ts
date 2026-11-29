import type { OrderStatus, PaymentStatus } from "./types";

export const ORDER_LABEL: Record<OrderStatus, string> = {
  PENDING: "Awaiting payment",
  CONFIRMED: "Confirmed",
  PROCESSING: "Processing",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

export const ORDER_TONE: Record<OrderStatus, string> = {
  PENDING: "badge-amber",
  CONFIRMED: "badge-blue",
  PROCESSING: "badge-violet",
  SHIPPED: "badge-violet",
  DELIVERED: "badge-green",
  CANCELLED: "badge-red",
};

export const ORDER_COLOR: Record<OrderStatus, string> = {
  PENDING: "#f5a524",
  CONFIRMED: "#3b82f6",
  PROCESSING: "#8b5cf6",
  SHIPPED: "#6525ef",
  DELIVERED: "#10b981",
  CANCELLED: "#ef4444",
};

export const PAYMENT_LABEL: Record<PaymentStatus, string> = { PENDING: "Unpaid", PAID: "Paid", FAILED: "Failed", REFUNDED: "Refunded" };
export const PAYMENT_TONE: Record<PaymentStatus, string> = { PENDING: "badge-amber", PAID: "badge-green", FAILED: "badge-red", REFUNDED: "badge-gray" };

/** Mirrors the API's rules so the UI only offers moves the server will accept. */
export const NEXT_STATUSES: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ["CANCELLED"],
  CONFIRMED: ["PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"],
  PROCESSING: ["SHIPPED", "DELIVERED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
};

export const FULFILMENT_STEPS: OrderStatus[] = ["CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"];

export const STORE_URL = ((import.meta.env.VITE_STORE_URL as string | undefined) || "http://localhost:5173").replace(/\/+$/, "");
