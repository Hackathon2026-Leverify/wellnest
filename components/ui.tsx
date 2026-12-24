"use client";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

export function PageHead({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="mb-7 max-w-2xl">
      <h1>{title}</h1>
      {children && <p className="mt-2.5 text-lg text-soft">{children}</p>}
    </header>
  );
}

export const Sample = ({ children = "Sample data" }: { children?: ReactNode }) => <span className="sample">{children}</span>;

/** Native dialog: focus trapping, Escape and focus return come from the browser. */
export function Modal({ title, onClose, children, wide = false }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    return () => d?.close();
  }, []);
  return (
    <dialog ref={ref} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => e.target === ref.current && onClose()} className={`${wide ? "w-[min(40rem,calc(100vw-1rem))]" : "w-[min(34rem,calc(100vw-2rem))]"} max-h-[94dvh] overflow-y-auto rounded-[26px] bg-white p-0`}>
      <div className={wide ? "p-4 sm:p-6" : "p-6 sm:p-7"}>
        <div className="flex items-start justify-between gap-4">
          <h2 id={id}>{title}</h2>
          <button className="btn btn-text -mr-2 -mt-2 w-11 !px-0" onClick={onClose} aria-label="Close"><X size={20} /></button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export function Toggle({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-5 py-3">
      <div>
        <span id={id} className="font-semibold">{label}</span>
        {hint && <p id={`${id}h`} className="text-soft">{hint}</p>}
      </div>
      <button role="switch" aria-checked={checked} aria-labelledby={id} aria-describedby={hint ? `${id}h` : undefined} onClick={() => onChange(!checked)} className="relative mt-0.5 flex h-11 w-14 shrink-0 items-center">
        <span className={`h-8 w-14 rounded-full transition-colors ${checked ? "bg-moss" : "bg-[#8d8a78]"}`} />
        <span className={`absolute left-1 h-6 w-6 rounded-full bg-white transition-transform ${checked ? "translate-x-6" : ""}`} />
      </button>
    </div>
  );
}

export function Choice<T extends string | number>({ label, options, value, onChange }: { label: string; options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button key={o.value} type="button" className="chip" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>{o.label}</button>
      ))}
    </div>
  );
}

export function Bar({ value, max, label, color = "var(--color-moss)" }: { value: number; max: number; label: string; color?: string }) {
  const pct = Math.min(100, max ? (value / max) * 100 : 0);
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={Math.min(value, max)} aria-valuemin={0} aria-valuemax={max} className="h-2.5 overflow-hidden rounded-full bg-oat">
      <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${pct}%`, background: color }} />
    </div>
  );
}

export const FieldError = ({ id, children }: { id: string; children?: ReactNode }) =>
  children ? <p id={id} role="alert" className="mt-1.5 font-semibold text-[#a33a16]">{children}</p> : null;
