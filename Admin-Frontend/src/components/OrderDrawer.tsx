import { useState } from "react";
import { Check, CreditCard, Mail, MapPin, Phone, Truck, PackageCheck, Cog, XCircle, Info } from "lucide-react";
import { apiFetch, errorMessage } from "../lib/api";
import { formatDateTime, formatPrice } from "../lib/format";
import { FULFILMENT_STEPS, NEXT_STATUSES, ORDER_LABEL } from "../lib/status";
import type { Order, OrderStatus } from "../lib/types";
import { useConfirm } from "../context/ConfirmContext";
import { useToast } from "../context/ToastContext";
import { Drawer } from "./Drawer";
import { Avatar, OrderBadge, PaymentBadge, Thumb } from "./ui";

const ACTIONS: Partial<Record<OrderStatus, { label: string; icon: typeof Truck }>> = {
  PROCESSING: { label: "Start processing", icon: Cog },
  SHIPPED: { label: "Mark as shipped", icon: Truck },
  DELIVERED: { label: "Mark as delivered", icon: PackageCheck },
};

interface Props {
  order: Order | null;
  onClose: () => void;
  onUpdated: (order: Order) => void;
}

export function OrderDrawer({ order, onClose, onUpdated }: Props) {
  const toast = useToast();
  const confirm = useConfirm();
  const [busy, setBusy] = useState<OrderStatus | null>(null);

  const move = async (o: Order, status: OrderStatus) => {
    setBusy(status);
    try {
      const updated = await apiFetch<Order>(`/admin/orders/${o.id}/status`, { method: "PATCH", body: JSON.stringify({ status }) });
      toast.success(`Order ${o.orderNumber} is now ${ORDER_LABEL[status].toLowerCase()}`);
      onUpdated(updated);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  const cancel = async (o: Order) => {
    const paid = o.paymentStatus === "PAID";
    const ok = await confirm({
      title: `Cancel order ${o.orderNumber}?`,
      tone: "danger",
      confirmLabel: "Cancel order",
      message: paid ? (
        <>
          <p>The items go back into stock and the customer is emailed.</p>
          <p className="mt-2 font-semibold text-ink-800">This order was paid, so remember to refund {formatPrice(o.totalAmount)} from your SSLCommerz dashboard. That isn't done automatically.</p>
        </>
      ) : (
        <p>This order hasn't been paid. Cancelling closes it and the customer is emailed.</p>
      ),
    });
    if (ok) await move(o, "CANCELLED");
  };

  const next = order ? NEXT_STATUSES[order.status] : [];
  // Offer the next step, plus one "skip ahead" option, so the footer stays uncluttered.
  const forward = next.filter((s) => s !== "CANCELLED").slice(0, 2);
  const canCancel = next.includes("CANCELLED");
  const stepIndex = order ? FULFILMENT_STEPS.indexOf(order.status) : -1;
  const showTracker = order && order.status !== "CANCELLED" && order.status !== "PENDING";

  return (
    <Drawer
      open={order !== null}
      onClose={onClose}
      width="max-w-2xl"
      title={order ? <span className="font-mono text-base">{order.orderNumber}</span> : ""}
      subtitle={order ? <span className="flex flex-wrap items-center gap-2">{formatDateTime(order.createdAt)} <OrderBadge status={order.status} /> <PaymentBadge status={order.paymentStatus} /></span> : undefined}
      footer={
        order && (forward.length > 0 || canCancel) ? (
          <>
            {canCancel && (
              <button type="button" className="btn btn-danger-soft mr-auto" disabled={busy !== null} onClick={() => cancel(order)}>
                <XCircle size={16} /> Cancel order
              </button>
            )}
            {forward.map((s, i) => {
              const a = ACTIONS[s];
              if (!a) return null;
              const Icon = a.icon;
              return (
                <button key={s} type="button" disabled={busy !== null} onClick={() => move(order, s)} className={`btn ${i === 0 ? "btn-primary" : "btn-secondary"}`}>
                  <Icon size={16} /> {busy === s ? "Updating…" : i === 0 ? a.label : `Skip to ${ORDER_LABEL[s].toLowerCase()}`}
                </button>
              );
            })}
          </>
        ) : undefined
      }
    >
      {order && (
        <div className="space-y-6">
          {order.status === "PENDING" && (
            <p className="flex gap-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
              <Info size={18} className="mt-0.5 shrink-0" />
              <span>This customer started checkout but hasn't completed payment. It can't be fulfilled until it's paid, and it may simply be abandoned.</span>
            </p>
          )}
          {order.status === "CANCELLED" && (
            <p className="flex gap-3 rounded-xl bg-red-50 p-4 text-sm text-red-800">
              <XCircle size={18} className="mt-0.5 shrink-0" /> <span>This order was cancelled.</span>
            </p>
          )}

          {showTracker && (
            <ol className="grid grid-cols-4 rounded-xl border border-ink-200 p-4" aria-label="Order progress">
              {FULFILMENT_STEPS.map((s, i) => {
                const done = i < stepIndex;
                const current = i === stepIndex;
                return (
                  <li key={s} aria-current={current ? "step" : undefined} className="relative flex flex-col items-center gap-2 text-center text-xs font-semibold">
                    {i > 0 && <span className={`absolute right-1/2 top-3 h-0.5 w-full ${done || current ? "bg-brand-600" : "bg-ink-200"}`} />}
                    <span className={`relative z-10 grid h-6 w-6 place-items-center rounded-full ${done ? "bg-brand-600 text-white" : current ? "border-[3px] border-brand-600 bg-white" : "bg-ink-200"}`}>
                      {done && <Check size={13} />}
                    </span>
                    <span className={done || current ? "text-ink-900" : "text-ink-400"}>{ORDER_LABEL[s]}</span>
                  </li>
                );
              })}
            </ol>
          )}

          <section aria-labelledby="od-items">
            <h3 id="od-items" className="mb-3 text-sm font-bold">Items ({order.items.reduce((n, i) => n + i.quantity, 0)})</h3>
            <ul className="divide-y divide-ink-100 rounded-xl border border-ink-200">
              {order.items.map((i) => (
                <li key={i.id} className="flex items-center gap-3 p-3">
                  <Thumb src={i.image} size={48} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{i.name}</p>
                    <p className="text-xs text-ink-500">{formatPrice(i.price)} × {i.quantity}</p>
                  </div>
                  <b className="text-sm tabular-nums">{formatPrice(Number(i.price) * i.quantity)}</b>
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between text-ink-600"><dt>Subtotal</dt><dd className="tabular-nums">{formatPrice(order.subtotal)}</dd></div>
              <div className="flex justify-between text-ink-600"><dt>Shipping</dt><dd>{Number(order.shippingFee) === 0 ? "Free" : formatPrice(order.shippingFee)}</dd></div>
              <div className="flex justify-between border-t border-ink-200 pt-3 text-base font-extrabold"><dt>Total</dt><dd className="tabular-nums">{formatPrice(order.totalAmount)}</dd></div>
            </dl>
          </section>

          <div className="grid gap-4 sm:grid-cols-2">
            <section className="rounded-xl border border-ink-200 p-4" aria-labelledby="od-cust">
              <h3 id="od-cust" className="mb-3 text-sm font-bold">Customer</h3>
              <div className="flex items-center gap-3">
                <Avatar name={order.user?.name ?? order.shippingName} size={38} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{order.user?.name ?? order.shippingName}</p>
                  {order.user?.email && <a href={`mailto:${order.user.email}`} className="flex items-center gap-1.5 truncate text-xs text-brand-700 hover:underline"><Mail size={12} /> {order.user.email}</a>}
                </div>
              </div>
            </section>
            <section className="rounded-xl border border-ink-200 p-4" aria-labelledby="od-pay">
              <h3 id="od-pay" className="mb-3 text-sm font-bold">Payment</h3>
              <p className="flex items-center gap-2 text-sm"><CreditCard size={15} className="text-ink-400" /> {order.paymentMethod ?? "Not paid yet"}</p>
              {order.paidAt && <p className="mt-1 text-xs text-ink-500">Paid {formatDateTime(order.paidAt)}</p>}
              {order.transactionId && <p className="mt-1 break-all font-mono text-[11px] text-ink-500">{order.transactionId}</p>}
            </section>
          </div>

          <section className="rounded-xl border border-ink-200 p-4" aria-labelledby="od-ship">
            <h3 id="od-ship" className="mb-3 text-sm font-bold">Delivery address</h3>
            <address className="flex gap-3 text-sm not-italic">
              <MapPin size={16} className="mt-0.5 shrink-0 text-ink-400" />
              <span>
                <b>{order.shippingName}</b><br />
                {order.shippingStreet}<br />
                {order.shippingCity}, {order.shippingState} {order.shippingPostal}<br />
                {order.shippingCountry}<br />
                <a href={`tel:${order.shippingPhone}`} className="mt-1 inline-flex items-center gap-1.5 text-brand-700 hover:underline"><Phone size={13} /> {order.shippingPhone}</a>
              </span>
            </address>
          </section>
        </div>
      )}
    </Drawer>
  );
}
