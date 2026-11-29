import { Minus, Plus } from "lucide-react";

interface Props {
  value: number;
  min?: number;
  max: number;
  onChange: (next: number) => void;
  disabled?: boolean;
  size?: "sm" | "md";
}

export function QuantityStepper({ value, min = 1, max, onChange, disabled, size = "md" }: Props) {
  return (
    <div className={`stepper stepper-${size}`}>
      <button type="button" onClick={() => onChange(value - 1)} disabled={disabled || value <= min} aria-label="Decrease quantity">
        <Minus size={size === "sm" ? 14 : 16} />
      </button>
      <span aria-live="polite" aria-label={`Quantity ${value}`}>
        {value}
      </span>
      <button type="button" onClick={() => onChange(value + 1)} disabled={disabled || value >= max} aria-label="Increase quantity">
        <Plus size={size === "sm" ? 14 : 16} />
      </button>
    </div>
  );
}
