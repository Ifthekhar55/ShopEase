import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { ImagePlus, Loader2, Star, X } from "lucide-react";
import { apiFetch, errorMessage } from "../lib/api";
import { formatPrice } from "../lib/format";
import type { Category, Product } from "../lib/types";
import { useToast } from "../context/ToastContext";
import { Drawer } from "./Drawer";
import { Field, Switch } from "./ui";

const MAX_IMAGES = 8;
const MAX_NEW_PER_SAVE = 5;
const ACCEPT = ["image/jpeg", "image/png", "image/webp"];

interface NewImage {
  file: File;
  url: string;
}

interface FormState {
  name: string;
  sku: string;
  categoryId: string;
  description: string;
  price: string;
  discountPrice: string;
  stock: string;
  model3DUrl: string;
  isActive: boolean;
  isFeatured: boolean;
}

type Errors = Partial<Record<keyof FormState | "images", string>>;

const initial = (p: Product | null, categories: Category[]): FormState => ({
  name: p?.name ?? "",
  sku: p?.sku ?? "",
  categoryId: p?.categoryId ?? (categories.length === 1 ? categories[0].id : ""),
  description: p?.description ?? "",
  price: p ? String(Number(p.price)) : "",
  discountPrice: p?.discountPrice != null ? String(Number(p.discountPrice)) : "",
  stock: p ? String(p.stock) : "0",
  model3DUrl: p?.model3DUrl ?? "",
  isActive: p?.isActive ?? true,
  isFeatured: p?.isFeatured ?? false,
});

interface Props {
  product: Product | null; // null = create
  categories: Category[];
  onClose: () => void;
  onSaved: () => void;
}

export function ProductDrawer({ product, categories, onClose, onSaved }: Props) {
  const toast = useToast();
  const fileInput = useRef<HTMLInputElement>(null);
  const isEdit = product !== null;

  const [form, setForm] = useState<FormState>(() => initial(product, categories));
  const [existing, setExisting] = useState<string[]>(product?.images ?? []);
  const [added, setAdded] = useState<NewImage[]>([]);
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);

  // Release preview URLs when the drawer closes.
  const addedRef = useRef(added);
  addedRef.current = added;
  useEffect(() => () => addedRef.current.forEach((i) => URL.revokeObjectURL(i.url)), []);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const total = existing.length + added.length;
  const price = Number(form.price);
  const discount = Number(form.discountPrice);
  const showDiscount = form.discountPrice !== "" && price > 0 && discount > 0 && discount < price;

  const activeCategories = useMemo(() => categories.filter((c) => c.isActive || c.id === product?.categoryId), [categories, product]);

  const addFiles = (files: FileList | null) => {
    if (!files) return;
    const problems: string[] = [];
    const accepted: NewImage[] = [];
    for (const file of Array.from(files)) {
      if (!ACCEPT.includes(file.type)) problems.push(`${file.name} isn't a JPEG, PNG or WebP image`);
      else if (file.size > 5 * 1024 * 1024) problems.push(`${file.name} is over 5 MB`);
      else accepted.push({ file, url: URL.createObjectURL(file) });
    }
    const room = Math.min(MAX_IMAGES - total, MAX_NEW_PER_SAVE - added.length);
    if (accepted.length > room) {
      accepted.slice(Math.max(room, 0)).forEach((i) => URL.revokeObjectURL(i.url));
      problems.push(room <= 0 ? `You can add up to ${MAX_NEW_PER_SAVE} new images per save (${MAX_IMAGES} total)` : `Only ${room} more image${room === 1 ? "" : "s"} could be added`);
    }
    setAdded((a) => [...a, ...accepted.slice(0, Math.max(room, 0))]);
    if (problems.length) setErrors((e) => ({ ...e, images: problems.join(". ") + "." }));
    else setErrors((e) => ({ ...e, images: undefined }));
    if (fileInput.current) fileInput.current.value = "";
  };

  const removeNew = (i: number) =>
    setAdded((a) => {
      URL.revokeObjectURL(a[i].url);
      return a.filter((_, idx) => idx !== i);
    });

  const makeCover = (url: string) => setExisting((list) => [url, ...list.filter((u) => u !== url)]);

  const validate = (): Errors => {
    const e: Errors = {};
    if (form.name.trim().length < 2) e.name = "Enter a product name (at least 2 characters).";
    if (!form.sku.trim()) e.sku = "Enter a unique SKU.";
    if (!form.categoryId) e.categoryId = "Choose a category.";
    if (!form.description.trim()) e.description = "Add a short description.";
    if (!(price > 0)) e.price = "Enter a price above 0.";
    if (form.discountPrice !== "") {
      if (!(discount > 0)) e.discountPrice = "Enter a valid sale price, or leave it blank.";
      else if (price > 0 && discount >= price) e.discountPrice = "The sale price must be lower than the regular price.";
    }
    if (!/^\d+$/.test(form.stock.trim())) e.stock = "Enter a whole number, 0 or more.";
    if (form.model3DUrl.trim()) {
      try {
        new URL(form.model3DUrl.trim());
      } catch {
        e.model3DUrl = "Enter a full URL to a .glb or .gltf file.";
      }
    }
    if (total === 0) e.images = "Add at least one product image.";
    return e;
  };

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) {
      // Bring the first problem into view (the errors are shown inline next to each field).
      requestAnimationFrame(() => document.querySelector(".input-error, .field-error")?.scrollIntoView({ behavior: "smooth", block: "center" }));
      return;
    }

    const body = new FormData();
    body.append("name", form.name.trim());
    body.append("sku", form.sku.trim());
    body.append("categoryId", form.categoryId);
    body.append("description", form.description.trim());
    body.append("price", String(price));
    body.append("stock", form.stock.trim());
    body.append("isActive", String(form.isActive));
    body.append("isFeatured", String(form.isFeatured));
    // When editing, a blank value explicitly clears the field; when creating, blanks are simply omitted.
    if (isEdit || form.discountPrice !== "") body.append("discountPrice", form.discountPrice);
    if (isEdit || form.model3DUrl.trim()) body.append("model3DUrl", form.model3DUrl.trim());
    if (isEdit) body.append("existingImages", JSON.stringify(existing));
    added.forEach((i) => body.append("images", i.file));

    setSaving(true);
    try {
      await apiFetch(isEdit ? `/products/${product.id}` : "/products", { method: isEdit ? "PATCH" : "POST", body });
      toast.success(isEdit ? "Product updated" : "Product created");
      onSaved();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const cls = (k: keyof Errors) => `input ${errors[k] ? "input-error" : ""}`;

  return (
    <Drawer
      open
      onClose={saving ? () => undefined : onClose}
      width="max-w-2xl"
      title={isEdit ? "Edit product" : "Add product"}
      subtitle={isEdit ? product.name : "Fill in the details, then publish it to your store."}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" form="product-form" className="btn btn-primary min-w-36" disabled={saving}>
            {saving ? <><Loader2 size={16} className="animate-spin" /> Saving…</> : isEdit ? "Save changes" : "Create product"}
          </button>
        </>
      }
    >
      <form id="product-form" onSubmit={submit} noValidate className="space-y-8">
        <section className="space-y-4" aria-labelledby="pf-basic">
          <h3 id="pf-basic" className="text-sm font-bold">Basic details</h3>
          <Field label="Product name" error={errors.name} htmlFor="pf-name">
            <input id="pf-name" className={cls("name")} value={form.name} onChange={(e) => set("name", e.target.value)} maxLength={100} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="SKU" error={errors.sku} hint="A unique code, like ELEC-APP-001" htmlFor="pf-sku">
              <input id="pf-sku" className={`${cls("sku")} font-mono`} value={form.sku} onChange={(e) => set("sku", e.target.value)} maxLength={100} />
            </Field>
            <Field label="Category" error={errors.categoryId} htmlFor="pf-cat">
              <select id="pf-cat" className={cls("categoryId")} value={form.categoryId} onChange={(e) => set("categoryId", e.target.value)}>
                <option value="">Select a category</option>
                {activeCategories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Description" error={errors.description} htmlFor="pf-desc">
            <textarea id="pf-desc" rows={4} className={cls("description")} value={form.description} onChange={(e) => set("description", e.target.value)} />
          </Field>
        </section>

        <section className="space-y-4" aria-labelledby="pf-price">
          <h3 id="pf-price" className="text-sm font-bold">Pricing and stock</h3>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Price (৳)" error={errors.price} htmlFor="pf-price-in">
              <input id="pf-price-in" type="number" min="0" step="0.01" inputMode="decimal" className={cls("price")} value={form.price} onChange={(e) => set("price", e.target.value)} />
            </Field>
            <Field label="Sale price (৳)" error={errors.discountPrice} hint="Optional" htmlFor="pf-disc">
              <input id="pf-disc" type="number" min="0" step="0.01" inputMode="decimal" className={cls("discountPrice")} value={form.discountPrice} onChange={(e) => set("discountPrice", e.target.value)} />
            </Field>
            <Field label="Stock" error={errors.stock} htmlFor="pf-stock">
              <input id="pf-stock" type="number" min="0" step="1" inputMode="numeric" className={cls("stock")} value={form.stock} onChange={(e) => set("stock", e.target.value)} />
            </Field>
          </div>
          {showDiscount && (
            <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              Customers pay <b>{formatPrice(discount)}</b> instead of <s>{formatPrice(price)}</s>, a <b>{Math.round((1 - discount / price) * 100)}% discount</b>.
            </p>
          )}
        </section>

        <section className="space-y-3" aria-labelledby="pf-img">
          <div className="flex items-baseline justify-between">
            <h3 id="pf-img" className="text-sm font-bold">Images</h3>
            <span className="text-xs text-ink-500">{total} of {MAX_IMAGES} · the first image is the cover</span>
          </div>
          <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
            {existing.map((url, i) => (
              <li key={url} className="group relative aspect-square overflow-hidden rounded-xl border border-ink-200 bg-ink-100">
                <img src={url} alt={`Product image ${i + 1}`} className="h-full w-full object-cover" />
                {i === 0 && <span className="absolute left-1.5 top-1.5 rounded-md bg-ink-900/80 px-1.5 py-0.5 text-[10px] font-bold text-white">Cover</span>}
                <button type="button" aria-label="Remove image" onClick={() => setExisting((l) => l.filter((u) => u !== url))} className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-white/95 text-ink-700 shadow hover:text-red-600"><X size={14} /></button>
                {i > 0 && (
                  <button type="button" onClick={() => makeCover(url)} className="absolute inset-x-1.5 bottom-1.5 flex items-center justify-center gap-1 rounded-md bg-white/95 py-1 text-[11px] font-bold text-ink-800 opacity-0 shadow transition group-hover:opacity-100 focus-visible:opacity-100">
                    <Star size={11} /> Make cover
                  </button>
                )}
              </li>
            ))}
            {added.map((img, i) => (
              <li key={img.url} className="relative aspect-square overflow-hidden rounded-xl border-2 border-brand-300 bg-ink-100">
                <img src={img.url} alt={`New image ${i + 1}`} className="h-full w-full object-cover" />
                <span className="absolute left-1.5 top-1.5 rounded-md bg-brand-600 px-1.5 py-0.5 text-[10px] font-bold text-white">New</span>
                <button type="button" aria-label="Remove new image" onClick={() => removeNew(i)} className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-white/95 text-ink-700 shadow hover:text-red-600"><X size={14} /></button>
              </li>
            ))}
            {total < MAX_IMAGES && (
              <li>
                <button type="button" onClick={() => fileInput.current?.click()} className="grid aspect-square w-full place-items-center rounded-xl border-2 border-dashed border-ink-300 text-ink-500 transition hover:border-brand-400 hover:bg-brand-50 hover:text-brand-700">
                  <span className="flex flex-col items-center gap-1 text-xs font-semibold"><ImagePlus size={22} /> Add image</span>
                </button>
              </li>
            )}
          </ul>
          <input ref={fileInput} type="file" accept={ACCEPT.join(",")} multiple hidden onChange={(e) => addFiles(e.target.files)} />
          {errors.images ? <p className="field-error">{errors.images}</p> : <p className="hint">JPEG, PNG or WebP, up to 5 MB each.</p>}
        </section>

        <section className="space-y-4" aria-labelledby="pf-vis">
          <h3 id="pf-vis" className="text-sm font-bold">Visibility</h3>
          <div className="divide-y divide-ink-100 rounded-xl border border-ink-200">
            <div className="flex items-center justify-between gap-4 p-4">
              <div><p className="text-sm font-semibold">Visible in store</p><p className="text-xs text-ink-500">Turn off to hide it without deleting anything.</p></div>
              <Switch checked={form.isActive} onChange={(v) => set("isActive", v)} label="Visible in store" />
            </div>
            <div className="flex items-center justify-between gap-4 p-4">
              <div><p className="text-sm font-semibold">Featured</p><p className="text-xs text-ink-500">Shown in "Featured picks" on the home page.</p></div>
              <Switch checked={form.isFeatured} onChange={(v) => set("isFeatured", v)} label="Featured" />
            </div>
          </div>
          <Field label="3D model URL" error={errors.model3DUrl} hint="Optional. A .glb or .gltf link adds an interactive 3D view to the product page." htmlFor="pf-3d">
            <input id="pf-3d" type="url" className={cls("model3DUrl")} value={form.model3DUrl} onChange={(e) => set("model3DUrl", e.target.value)} placeholder="https://…/model.glb" />
          </Field>
        </section>
      </form>
    </Drawer>
  );
}
