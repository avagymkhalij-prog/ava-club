"use client";

// Reusable large-button modal form for the no-code admin panel.
// All fields are Persian, big and mobile-friendly.
import { useState, useTransition, type ReactNode } from "react";
import { toast } from "sonner";

export type FieldDef = {
  name: string;
  label?: string;
  type?: "text" | "number" | "select" | "textarea" | "time" | "hidden";
  required?: boolean;
  defaultValue?: string | number;
  options?: { value: string; label: string }[];
  placeholder?: string;
  hint?: string;
};

export default function AdminFormDialog({
  title,
  fields,
  onSubmit,
  triggerLabel,
  triggerStyle = "primary",
  confirmText = "ذخیره",
}: {
  title: string;
  fields: FieldDef[];
  /** Returns {success, message?, error?} — must be a server action taking FormData. */
  onSubmit: (formData: FormData) => Promise<{
    success: boolean;
    message?: string;
    error?: string;
  }>;
  triggerLabel: string;
  triggerStyle?: "primary" | "edit" | "danger";
  confirmText?: string;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);

    startTransition(async () => {
      const result = await onSubmit(formData);
      if (result?.success) {
        toast.success(result.message ?? "با موفقیت ذخیره شد.");
        setOpen(false);
        form.reset();
      } else {
        toast.error(result?.error ?? "خطای نامشخص — دوباره تلاش کنید.");
      }
    });
  }

  const triggerClass =
    triggerStyle === "danger"
      ? "min-h-12 w-full rounded-2xl bg-crimson px-6 py-3 text-base font-bold text-cream transition hover:bg-crimson-light disabled:opacity-50 sm:w-auto"
      : triggerStyle === "edit"
        ? "min-h-12 w-full rounded-2xl border-2 border-turquoise/50 px-6 py-3 text-base font-bold text-turquoise-light transition hover:bg-turquoise/10 sm:w-auto"
        : "min-h-12 w-full rounded-2xl bg-turquoise px-6 py-3 text-base font-bold text-navy-900 shadow-soft transition hover:bg-turquoise-light sm:w-auto";

  const inputClass =
    "min-h-12 w-full rounded-2xl border-2 border-navy bg-navy-900 px-4 py-3 text-base text-cream outline-none transition focus:border-turquoise";

  function renderField(f: FieldDef) {
    return (
      <label className="block text-base">
        <span className="mb-1.5 block font-bold text-plum">
          {f.label}
          {f.required && <span className="text-crimson-light"> *</span>}
        </span>
        {f.type === "select" ? (
          <select
            name={f.name}
            required={f.required}
            defaultValue={f.defaultValue ?? ""}
            className={`${inputClass} bg-navy-900`}
          >
            <option value="">— انتخاب کنید —</option>
            {f.options?.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        ) : f.type === "textarea" ? (
          <textarea
            name={f.name}
            required={f.required}
            defaultValue={f.defaultValue ?? ""}
            rows={3}
            placeholder={f.placeholder}
            className={inputClass}
          />
        ) : (
          <input
            name={f.name}
            type={f.type === "number" ? "number" : "text"}
            required={f.required}
            defaultValue={f.defaultValue ?? ""}
            placeholder={f.placeholder}
            dir={f.type === "time" || f.type === "number" ? "ltr" : undefined}
            className={`${inputClass} ${f.type === "time" || f.type === "number" ? "text-center" : "text-right"}`}
          />
        )}
        {f.hint && <span className="mt-1 block text-xs text-plum/70">{f.hint}</span>}
      </label>
    );
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={triggerClass}>
        {triggerLabel}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-900/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <form
            onSubmit={handleSubmit}
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border-2 border-navy-800 bg-navy-800 p-6 shadow-soft"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold text-cream">{title}</h3>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="بستن"
                className="min-h-11 min-w-11 rounded-full p-2 text-plum transition hover:bg-navy-900"
              >
                ✕
              </button>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4">
              {fields.map((f) =>
                f.type === "hidden" ? (
                  <input key={f.name} type="hidden" name={f.name} defaultValue={f.defaultValue} />
                ) : (
                  renderField(f)
                )
              )}
            </div>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <button
                type="submit"
                disabled={pending}
                className="min-h-12 flex-1 rounded-2xl bg-turquoise px-8 py-3 text-base font-bold text-navy-900 transition hover:bg-turquoise-light disabled:opacity-50"
              >
                {pending ? "در حال ذخیره..." : confirmText}
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="min-h-12 rounded-2xl border-2 border-navy px-8 py-3 text-base font-bold text-plum transition hover:bg-navy-900"
              >
                انصراف
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}

export function DeleteButton({
  id,
  label,
  confirmMessage,
  onDelete,
}: {
  id: string;
  label: string;
  confirmMessage: string;
  onDelete: (id: string) => Promise<{ success: boolean; message?: string; error?: string }>;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        if (!window.confirm(confirmMessage)) return;
        startTransition(async () => {
          const result = await onDelete(id);
          if (result?.success) {
            toast.success(result.message ?? "حذف شد.");
          } else {
            toast.error(result?.error ?? "خطا در حذف.");
          }
        });
      }}
      className="min-h-12 w-full rounded-2xl bg-crimson px-6 py-3 text-base font-bold text-cream transition hover:bg-crimson-light disabled:opacity-50 sm:w-auto"
    >
      {pending ? "..." : label}
    </button>
  );
}

export function ItemCard({
  title,
  subtitle,
  children,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <article className="rounded-3xl border border-navy-800 bg-navy-800 p-5 shadow-soft">
      <h3 className="text-lg font-bold text-cream">{title}</h3>
      {subtitle && <p className="mt-1 text-sm text-turquoise">{subtitle}</p>}
      {children && <div className="mt-2 text-sm leading-6 text-plum">{children}</div>}
    </article>
  );
}
