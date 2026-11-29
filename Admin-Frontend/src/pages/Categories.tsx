import { FormEvent, useEffect, useRef, useState } from "react";
import { FolderTree, ImagePlus, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { useApi } from "../hooks/useApi";
import { apiFetch, errorMessage } from "../lib/api";
import { pluralize } from "../lib/format";
import type { Category } from "../lib/types";
import { useConfirm } from "../context/ConfirmContext";
import { useToast } from "../context/ToastContext";
import { Modal } from "../components/Modal";
import { EmptyState, ErrorState, Field, PageHeader, Skeleton, Switch, Thumb } from "../components/ui";

const categoryImageFallbacks: Record<string, string> = {
  "beauty-care": "photo-1596462502278-27bfdc403348",
  books: "photo-1495446815901-a7297e633e8d",
  electronics: "photo-1606220945770-b5b6c2c55bf5",
  fashion: "photo-1542291026-7eec264c27ff",
  gaming: "photo-1606813907291-d86efa9b94db",
  "home-living": "photo-1567538096630-e0c55bd6374c",
  sports: "photo-1461896836934-ffe607ba8211",
  "toys-games": "photo-1558060370-d644479cb6f7",
};

function categoryImage(category: Pick<Category, "slug" | "image">) {
  return category.image || (categoryImageFallbacks[category.slug]
    ? `https://images.unsplash.com/${categoryImageFallbacks[category.slug]}?auto=format&fit=crop&w=320&q=80`
    : null);
}

function CategoryModal({ category, all, onClose, onSaved }: { category: Category | null; all: Category[]; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const isEdit = category !== null;
  const fileInput = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(category?.name ?? "");
  const [description, setDescription] = useState(category?.description ?? "");
  const [parentId, setParentId] = useState(category?.parentId ?? "");
  const [isActive, setIsActive] = useState(category?.isActive ?? true);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [fileError, setFileError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => () => (preview ? URL.revokeObjectURL(preview) : undefined), [preview]);

  // A category can't be its own parent, or sit under one of its own children.
  const parents = all.filter((c) => c.id !== category?.id && c.parentId !== category?.id);

  const pick = (f: File | undefined) => {
    if (!f) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(f.type)) return setFileError("Choose a JPEG, PNG or WebP image.");
    if (f.size > 5 * 1024 * 1024) return setFileError("That image is over 5 MB.");
    setFileError("");
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) return setError("Enter a name (at least 2 characters).");
    setError("");

    const body = new FormData();
    body.append("name", name.trim());
    body.append("description", description.trim());
    body.append("isActive", String(isActive));
    if (isEdit || parentId) body.append("parentId", parentId);
    if (file) body.append("image", file);

    setSaving(true);
    try {
      await apiFetch(isEdit ? `/categories/${category.id}` : "/categories", { method: isEdit ? "PATCH" : "POST", body });
      toast.success(isEdit ? "Category updated" : "Category created");
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const image = preview ?? (category ? categoryImage(category) : null);

  return (
    <Modal
      open
      onClose={saving ? () => undefined : onClose}
      title={isEdit ? "Edit category" : "New category"}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" form="category-form" className="btn btn-primary min-w-32" disabled={saving}>
            {saving ? <><Loader2 size={16} className="animate-spin" /> Saving…</> : isEdit ? "Save changes" : "Create category"}
          </button>
        </>
      }
    >
      <form id="category-form" onSubmit={submit} noValidate className="space-y-4">
        {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</p>}
        <Field label="Name" htmlFor="cat-name">
          <input id="cat-name" className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={50} />
        </Field>
        <Field label="Description" hint="Optional. Shown on the storefront." htmlFor="cat-desc">
          <textarea id="cat-desc" rows={3} className="input" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={300} />
        </Field>
        <Field label="Parent category" hint="Optional" htmlFor="cat-parent">
          <select id="cat-parent" className="input" value={parentId} onChange={(e) => setParentId(e.target.value)}>
            <option value="">None (top level)</option>
            {parents.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
        <div>
          <span className="label">Image</span>
          <div className="flex items-center gap-4">
            <Thumb src={image} size={72} rounded="rounded-xl" />
            <div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => fileInput.current?.click()}><ImagePlus size={15} /> {image ? "Replace image" : "Upload image"}</button>
              <p className={fileError ? "field-error" : "hint"}>{fileError || "JPEG, PNG or WebP, up to 5 MB."}</p>
            </div>
            <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
          </div>
        </div>
        <div className="flex items-center justify-between rounded-xl border border-ink-200 p-4">
          <div><p className="text-sm font-semibold">Visible in store</p><p className="text-xs text-ink-500">Hidden categories disappear from the storefront menus.</p></div>
          <Switch checked={isActive} onChange={setIsActive} label="Visible in store" />
        </div>
      </form>
    </Modal>
  );
}

export default function Categories() {
  useEffect(() => {
    document.title = "Categories | ShopEase Admin";
  }, []);

  const toast = useToast();
  const confirm = useConfirm();
  const { data, error, loading, reload } = useApi<Category[]>("/admin/categories");
  const [modal, setModal] = useState<{ category: Category | null } | null>(null);

  const remove = async (c: Category) => {
    const ok = await confirm({ title: `Delete "${c.name}"?`, tone: "danger", confirmLabel: "Delete category", message: "This permanently removes the category. It can't be undone." });
    if (!ok) return;
    try {
      await apiFetch(`/categories/${c.id}`, { method: "DELETE" });
      toast.success("Category deleted");
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <>
      <PageHeader title="Categories" description="Organise your catalogue so customers can find things." actions={<button type="button" className="btn btn-primary" onClick={() => setModal({ category: null })}><Plus size={18} /> New category</button>} />

      {error && !data ? (
        <div className="card"><ErrorState message={error} onRetry={reload} /></div>
      ) : loading && !data ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-44 !rounded-2xl" />)}</div>
      ) : data && data.length === 0 ? (
        <div className="card"><EmptyState icon={<FolderTree size={26} />} title="No categories yet" action={<button type="button" className="btn btn-primary" onClick={() => setModal({ category: null })}><Plus size={16} /> Create your first category</button>}>Categories group your products. You'll need one before you can add products.</EmptyState></div>
      ) : data ? (
        <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {data.map((c) => {
            const blocked = c._count.products > 0 ? "Move or remove its products first" : c._count.children > 0 ? "Remove its sub-categories first" : "";
            return (
              <li key={c.id} className="card flex flex-col p-5">
                <div className="flex items-start gap-4">
                  <Thumb src={categoryImage(c)} alt={c.name} size={64} rounded="rounded-xl" />
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-base font-bold">{c.name}</h3>
                    <p className="font-mono text-xs text-ink-500">/{c.slug}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <span className={`badge ${c.isActive ? "badge-green" : "badge-gray"}`}>{c.isActive ? "Visible" : "Hidden"}</span>
                      {c.parent && <span className="badge badge-violet">in {c.parent.name}</span>}
                    </div>
                  </div>
                </div>
                {c.description && <p className="mt-4 line-clamp-2 text-sm text-ink-500">{c.description}</p>}
                <div className="mt-auto flex items-center justify-between pt-5">
                  <span className="text-sm font-semibold text-ink-600">{pluralize(c._count.products, "product")}</span>
                  <div className="flex gap-1">
                    <button type="button" className="icon-btn" aria-label={`Edit ${c.name}`} title="Edit" onClick={() => setModal({ category: c })}><Pencil size={17} /></button>
                    <button type="button" className="icon-btn hover:!bg-red-50 hover:!text-red-600" aria-label={`Delete ${c.name}`} title={blocked || "Delete"} disabled={Boolean(blocked)} onClick={() => remove(c)}><Trash2 size={17} /></button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}

      {modal && <CategoryModal category={modal.category} all={data ?? []} onClose={() => setModal(null)} onSaved={() => { setModal(null); reload(); }} />}
    </>
  );
}
