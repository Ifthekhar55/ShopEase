import { DIVISIONS, BD_PHONE } from "../lib/site";
import type { User } from "../types";

export interface AddressValues {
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

export type AddressErrors = Partial<Record<keyof AddressValues, string>>;

export const emptyAddress = (user?: Pick<User, "name" | "phone"> | null): AddressValues => ({
  label: "Home",
  fullName: user?.name ?? "",
  phone: user?.phone ?? "",
  street: "",
  city: "",
  state: "",
  postalCode: "",
  country: "Bangladesh",
  isDefault: false,
});

export const normalizePhone = (p: string) => p.replace(/[\s-]/g, "");

export function validateAddress(v: AddressValues): AddressErrors {
  const e: AddressErrors = {};
  if (v.fullName.trim().length < 2) e.fullName = "Enter the recipient's full name.";
  if (!BD_PHONE.test(normalizePhone(v.phone))) e.phone = "Enter a valid mobile number, like 01712345678.";
  if (v.street.trim().length < 5) e.street = "Enter the house, road and area (at least 5 characters).";
  if (v.city.trim().length < 2) e.city = "Enter a city or town.";
  if (!v.state) e.state = "Choose a division.";
  if (!/^\d{4}$/.test(v.postalCode.trim())) e.postalCode = "Enter a 4-digit postal code.";
  return e;
}

interface Props {
  values: AddressValues;
  errors: AddressErrors;
  onChange: (next: AddressValues) => void;
  showLabel?: boolean;
  showDefault?: boolean;
  idPrefix?: string;
}

export function AddressForm({ values, errors, onChange, showLabel, showDefault, idPrefix = "addr" }: Props) {
  const set = <K extends keyof AddressValues>(key: K, value: AddressValues[K]) => onChange({ ...values, [key]: value });
  const id = (k: string) => `${idPrefix}-${k}`;

  const field = (key: keyof AddressValues, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className={`field ${errors[key] ? "has-error" : ""}`} htmlFor={id(key)}>
      <span>{label}</span>
      <input
        id={id(key)}
        value={String(values[key])}
        onChange={(e) => set(key, e.target.value as never)}
        aria-invalid={Boolean(errors[key])}
        aria-describedby={errors[key] ? `${id(key)}-err` : undefined}
        {...props}
      />
      {errors[key] && (
        <small id={`${id(key)}-err`} className="field-error">
          {errors[key]}
        </small>
      )}
    </label>
  );

  return (
    <div className="address-form">
      {showLabel && (
        <label className="field" htmlFor={id("label")}>
          <span>Label</span>
          <select id={id("label")} value={values.label} onChange={(e) => set("label", e.target.value)}>
            <option>Home</option>
            <option>Office</option>
            <option>Other</option>
          </select>
        </label>
      )}
      <div className="field-row">
        {field("fullName", "Full name", { autoComplete: "name" })}
        {field("phone", "Mobile number", { type: "tel", inputMode: "tel", autoComplete: "tel", placeholder: "01712345678" })}
      </div>
      {field("street", "Street address", { autoComplete: "street-address", placeholder: "House, road, area" })}
      <div className="field-row three">
        {field("city", "City or town", { autoComplete: "address-level2" })}
        <label className={`field ${errors.state ? "has-error" : ""}`} htmlFor={id("state")}>
          <span>Division</span>
          <select id={id("state")} value={values.state} onChange={(e) => set("state", e.target.value)} aria-invalid={Boolean(errors.state)}>
            <option value="">Select…</option>
            {DIVISIONS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          {errors.state && <small className="field-error">{errors.state}</small>}
        </label>
        {field("postalCode", "Postal code", { inputMode: "numeric", maxLength: 4, autoComplete: "postal-code" })}
      </div>
      {showDefault && (
        <label className="check">
          <input type="checkbox" checked={values.isDefault} onChange={(e) => set("isDefault", e.target.checked)} />
          <span>Use as my default address</span>
        </label>
      )}
    </div>
  );
}
