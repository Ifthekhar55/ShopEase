import { createContext, useCallback, useContext, useRef, useState, ReactNode } from "react";
import { AlertTriangle } from "lucide-react";
import { Modal } from "../components/Modal";

interface ConfirmOptions {
  title: string;
  message: ReactNode;
  confirmLabel?: string;
  /** "danger" styles the confirm button red. */
  tone?: "danger" | "primary";
}

type ConfirmFn = (options: ConfirmOptions) => Promise<boolean>;
const ConfirmContext = createContext<ConfirmFn | undefined>(undefined);

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [opts, setOpts] = useState<ConfirmOptions | null>(null);
  const resolver = useRef<((v: boolean) => void) | null>(null);

  const confirm = useCallback<ConfirmFn>((options) => {
    setOpts(options);
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve;
    });
  }, []);

  const close = (result: boolean) => {
    resolver.current?.(result);
    resolver.current = null;
    setOpts(null);
  };

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <Modal
        open={opts !== null}
        onClose={() => close(false)}
        title={opts?.title ?? ""}
        width="max-w-md"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => close(false)}>
              Cancel
            </button>
            <button type="button" data-autofocus className={`btn ${opts?.tone === "danger" ? "btn-danger" : "btn-primary"}`} onClick={() => close(true)}>
              {opts?.confirmLabel ?? "Confirm"}
            </button>
          </>
        }
      >
        <div className="flex gap-4">
          {opts?.tone === "danger" && (
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-red-50 text-red-600">
              <AlertTriangle size={20} />
            </span>
          )}
          <div className="text-sm leading-relaxed text-ink-600">{opts?.message}</div>
        </div>
      </Modal>
    </ConfirmContext.Provider>
  );
}

export const useConfirm = () => {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error("useConfirm must be used within ConfirmProvider");
  return ctx;
};
