import { ReactNode } from "react";
import { X } from "lucide-react";
import { useOverlay } from "../hooks/useOverlay";

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  width?: string;
}

export function Drawer({ open, onClose, title, subtitle, children, footer, width = "max-w-xl" }: DrawerProps) {
  useOverlay(open, onClose);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[110] animate-fade bg-ink-900/50 backdrop-blur-[2px]" onMouseDown={onClose}>
      <aside
        role="dialog"
        aria-modal="true"
        onMouseDown={(e) => e.stopPropagation()}
        className={`absolute inset-y-0 right-0 flex w-full ${width} animate-slide-in flex-col bg-white shadow-pop`}
      >
        <header className="flex items-start justify-between gap-4 border-b border-ink-100 px-6 py-5">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-bold">{title}</h2>
            {subtitle && <div className="mt-1 text-sm text-ink-500">{subtitle}</div>}
          </div>
          <button type="button" className="icon-btn -mr-2 -mt-1 shrink-0" onClick={onClose} aria-label="Close panel">
            <X size={20} />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {footer && <footer className="flex flex-wrap items-center justify-end gap-3 border-t border-ink-100 bg-ink-50/60 px-6 py-4">{footer}</footer>}
      </aside>
    </div>
  );
}
