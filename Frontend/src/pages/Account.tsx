import { FormEvent, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Camera, Plus, Trash2, Pencil, Star } from "lucide-react";
import { apiFetch, errorMessage } from "../lib/api";
import { useApi } from "../hooks/useApi";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { initials } from "../lib/format";
import { BD_PHONE } from "../lib/site";
import type { Address, User } from "../types";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { AddressErrors, AddressForm, AddressValues, emptyAddress, normalizePhone, validateAddress } from "../components/AddressForm";
import { EmptyState, ErrorState } from "../components/EmptyState";

const TABS = [
  { id: "profile", label: "Profile" },
  { id: "addresses", label: "Addresses" },
  { id: "security", label: "Password" },
] as const;
type TabId = (typeof TABS)[number]["id"];

export default function Account() {
  useDocumentTitle("Account settings");
  const [params, setParams] = useSearchParams();
  const tab = (TABS.find((t) => t.id === params.get("tab"))?.id ?? "profile") as TabId;

  return (
    <div className="page narrow">
      <header className="page-head">
        <h1>Account settings</h1>
        <p>Manage your details, delivery addresses and password.</p>
      </header>

      <div className="tabs" role="tablist" aria-label="Account sections">
        {TABS.map((t) => (
          <button key={t.id} role="tab" type="button" aria-selected={tab === t.id} className={tab === t.id ? "active" : ""} onClick={() => setParams(t.id === "profile" ? {} : { tab: t.id })}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === "profile" && <ProfileTab />}
      {tab === "addresses" && <AddressesTab />}
      {tab === "security" && <PasswordTab />}
    </div>
  );
}

function ProfileTab() {
  const { user, updateUser } = useAuth();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(user?.name ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => () => (preview ? URL.revokeObjectURL(preview) : undefined), [preview]);

  const pick = (f: File | undefined) => {
    if (!f) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(f.type)) return toast.error("Choose a JPEG, PNG or WebP image.");
    if (f.size > 5 * 1024 * 1024) return toast.error("That image is over 5 MB. Choose a smaller one.");
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const found: Record<string, string> = {};
    if (name.trim().length < 2) found.name = "Enter your full name.";
    if (phone.trim() && !BD_PHONE.test(normalizePhone(phone))) found.phone = "Enter a valid mobile number, like 01712345678.";
    setErrors(found);
    if (Object.keys(found).length) return;

    setBusy(true);
    try {
      let body: BodyInit;
      if (file) {
        const fd = new FormData();
        fd.append("name", name.trim());
        fd.append("phone", phone.trim());
        fd.append("avatar", file);
        body = fd;
      } else {
        body = JSON.stringify({ name: name.trim(), phone: phone.trim() });
      }
      const updated = await apiFetch<Partial<User>>("/profile", { method: "PATCH", body });
      updateUser(updated);
      setFile(null);
      setPreview(null);
      toast.success("Profile updated");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (!user) return null;
  const avatar = preview ?? user.avatar;

  return (
    <form className="panel" onSubmit={submit} noValidate>
      <div className="avatar-edit">
        {avatar ? <img className="avatar xl" src={avatar} alt="Your profile" /> : <span className="avatar xl avatar-initials">{initials(user.name)}</span>}
        <div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => fileRef.current?.click()}>
            <Camera size={16} /> Change photo
          </button>
          <small className="muted">JPEG, PNG or WebP, up to 5 MB</small>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => pick(e.target.files?.[0])} />
        </div>
      </div>

      <label className={`field ${errors.name ? "has-error" : ""}`}>
        <span>Full name</span>
        <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
        {errors.name && <small className="field-error">{errors.name}</small>}
      </label>
      <label className="field">
        <span>Email</span>
        <input value={user.email} disabled />
        <small className="muted">Your email can't be changed.</small>
      </label>
      <label className={`field ${errors.phone ? "has-error" : ""}`}>
        <span>Mobile number</span>
        <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" placeholder="01712345678" />
        {errors.phone && <small className="field-error">{errors.phone}</small>}
      </label>
      <button type="submit" className="btn btn-primary" disabled={busy}>
        {busy ? "Saving…" : "Save changes"}
      </button>
    </form>
  );
}

function AddressesTab() {
  const { user } = useAuth();
  const toast = useToast();
  const { data, error, loading, reload } = useApi<Address[]>("/profile/addresses");

  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [form, setForm] = useState<AddressValues>(() => emptyAddress(user));
  const [errors, setErrors] = useState<AddressErrors>({});
  const [busy, setBusy] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const startNew = () => {
    setForm({ ...emptyAddress(user), isDefault: (data?.length ?? 0) === 0 });
    setErrors({});
    setEditing("new");
  };
  const startEdit = (a: Address) => {
    setForm({ ...a });
    setErrors({});
    setEditing(a.id);
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    const found = validateAddress(form);
    setErrors(found);
    if (Object.keys(found).length) return;

    setBusy(true);
    try {
      const body = JSON.stringify({
        label: form.label,
        fullName: form.fullName.trim(),
        phone: normalizePhone(form.phone),
        street: form.street.trim(),
        city: form.city.trim(),
        state: form.state,
        postalCode: form.postalCode.trim(),
        country: form.country || "Bangladesh",
        isDefault: form.isDefault,
      });
      await apiFetch(editing === "new" ? "/profile/addresses" : `/profile/addresses/${editing}`, { method: editing === "new" ? "POST" : "PATCH", body });
      toast.success(editing === "new" ? "Address added" : "Address updated");
      setEditing(null);
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const makeDefault = async (id: string) => {
    try {
      await apiFetch(`/profile/addresses/${id}`, { method: "PATCH", body: JSON.stringify({ isDefault: true }) });
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const remove = async (id: string) => {
    try {
      await apiFetch(`/profile/addresses/${id}`, { method: "DELETE" });
      toast.success("Address deleted");
      setConfirmId(null);
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  if (error) return <ErrorState message={error} onRetry={reload} />;

  return (
    <div>
      {editing ? (
        <form className="panel" onSubmit={save} noValidate>
          <h2>{editing === "new" ? "Add an address" : "Edit address"}</h2>
          <AddressForm values={form} errors={errors} onChange={setForm} showLabel showDefault idPrefix="acc" />
          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? "Saving…" : "Save address"}
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setEditing(null)}>
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <>
          <div className="panel-bar">
            <p className="muted">{loading ? "Loading…" : `${data?.length ?? 0} saved ${data?.length === 1 ? "address" : "addresses"}`}</p>
            <button type="button" className="btn btn-primary btn-sm" onClick={startNew}>
              <Plus size={16} /> Add address
            </button>
          </div>

          {!loading && data?.length === 0 ? (
            <EmptyState title="No saved addresses">Add one now and checkout will be faster next time.</EmptyState>
          ) : (
            <ul className="address-list">
              {data?.map((a) => (
                <li key={a.id} className="panel address-card">
                  <div className="address-card-head">
                    <b>{a.label}</b>
                    {a.isDefault && (
                      <span className="pill pill-good">
                        <Star size={12} /> Default
                      </span>
                    )}
                  </div>
                  <address>
                    {a.fullName}
                    <br />
                    {a.street}, {a.city}, {a.state} {a.postalCode}
                    <br />
                    <span className="muted">{a.phone}</span>
                  </address>
                  <div className="address-card-actions">
                    <button type="button" className="link-btn" onClick={() => startEdit(a)}>
                      <Pencil size={14} /> Edit
                    </button>
                    {!a.isDefault && (
                      <button type="button" className="link-btn" onClick={() => makeDefault(a.id)}>
                        Make default
                      </button>
                    )}
                    {confirmId === a.id ? (
                      <>
                        <button type="button" className="link-btn danger" onClick={() => remove(a.id)}>
                          Confirm delete
                        </button>
                        <button type="button" className="link-btn" onClick={() => setConfirmId(null)}>
                          Keep
                        </button>
                      </>
                    ) : (
                      <button type="button" className="link-btn danger" onClick={() => setConfirmId(a.id)}>
                        <Trash2 size={14} /> Delete
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

function PasswordTab() {
  const toast = useToast();
  const [form, setForm] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const found: Record<string, string> = {};
    if (!form.currentPassword) found.currentPassword = "Enter your current password.";
    if (form.newPassword.length < 6) found.newPassword = "Use at least 6 characters.";
    else if (form.newPassword === form.currentPassword) found.newPassword = "Choose a password you haven't used here.";
    if (form.confirm !== form.newPassword) found.confirm = "The passwords don't match.";
    setErrors(found);
    if (Object.keys(found).length) return;

    setBusy(true);
    try {
      await apiFetch("/profile/change-password", {
        method: "POST",
        body: JSON.stringify({ currentPassword: form.currentPassword, newPassword: form.newPassword }),
      });
      toast.success("Password changed");
      setForm({ currentPassword: "", newPassword: "", confirm: "" });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const field = (k: keyof typeof form, label: string, auto: string) => (
    <label className={`field ${errors[k] ? "has-error" : ""}`}>
      <span>{label}</span>
      <input type="password" value={form[k]} onChange={set(k)} autoComplete={auto} />
      {errors[k] && <small className="field-error">{errors[k]}</small>}
    </label>
  );

  return (
    <form className="panel" onSubmit={submit} noValidate>
      {field("currentPassword", "Current password", "current-password")}
      {field("newPassword", "New password", "new-password")}
      {field("confirm", "Confirm new password", "new-password")}
      <button type="submit" className="btn btn-primary" disabled={busy}>
        {busy ? "Saving…" : "Change password"}
      </button>
    </form>
  );
}
