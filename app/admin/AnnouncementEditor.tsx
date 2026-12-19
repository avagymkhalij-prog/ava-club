"use client";

// Announcement editor card on /admin: one textarea + big save/clear buttons.
// Persian toasts, loading spinner, non-technical manager friendly.
import { useTransition } from "react";
import { toast } from "sonner";
import { Loader2, Megaphone, Trash2 } from "lucide-react";

type SaveFn = (formData: FormData) => Promise<{
  success: boolean;
  message?: string;
  error?: string;
}>;

export default function AnnouncementEditor({
  currentText,
  onSave,
}: {
  currentText: string;
  onSave: SaveFn;
}) {
  const [pending, startTransition] = useTransition();

  function submit(value: string) {
    const formData = new FormData();
    formData.set("text", value);
    startTransition(async () => {
      const result = await onSave(formData);
      if (result?.success) toast.success(result.message ?? "ذخیره شد.");
      else toast.error(result?.error ?? "خطا در ذخیره اعلان.");
    });
  }

  return (
    <section className="card-surface p-6">
      <div className="flex items-center gap-3">
        <span className="rounded-2xl bg-turquoise/15 p-3 text-turquoise-light" aria-hidden>
          <Megaphone className="h-5 w-5" />
        </span>
        <div>
          <h2 className="text-lg font-bold text-cream">اعلان باشگاه</h2>
          <p className="text-xs text-plum/70">
            در بالای صفحه اصلی و پنل ورزشکاران نمایش داده می‌شود.
          </p>
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          const value = (
            (e.currentTarget.elements.namedItem("text") as HTMLInputElement) ?? { value: "" }
          ).value.trim();
          submit(value);
        }}
        className="mt-4 space-y-3"
      >
        <textarea
          name="text"
          rows={3}
          maxLength={500}
          defaultValue={currentText}
          placeholder="مثلاً: باشگاه روز جمعه تعطیل است؛ سانس‌ها شنبه برگزار می‌شود."
          className="min-h-24 w-full rounded-2xl border-2 border-navy bg-navy-900 px-4 py-3 text-base leading-7 text-cream outline-none transition focus:border-turquoise"
        />
        <div className="flex flex-col gap-2 sm:flex-row">
          <button
            type="submit"
            disabled={pending}
            className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-2xl bg-turquoise px-6 text-base font-bold text-navy-900 transition hover:bg-turquoise-light disabled:opacity-60"
          >
            {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
            ذخیره و نمایش اعلان
          </button>
          <button
            type="button"
            disabled={pending || !currentText}
            onClick={() => submit("")}
            className="flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-crimson/50 px-6 text-base font-bold text-crimson-light transition hover:bg-crimson/15 disabled:opacity-40"
          >
            <Trash2 className="h-4 w-4" aria-hidden />
            حذف اعلان
          </button>
        </div>
      </form>
    </section>
  );
}
