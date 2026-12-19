"use client";

// "دانلود اکسل (CSV)" button — calls the server export action and downloads
// the returned UTF-8 (BOM) CSV without reloading the page.
import { useTransition } from "react";
import { toast } from "sonner";
import { Download, Loader2 } from "lucide-react";

export default function CsvExportButton({
  exportAction,
}: {
  exportAction: () => Promise<Response>;
}) {
  const [pending, startTransition] = useTransition();

  function download() {
    startTransition(async () => {
      try {
        const res = await exportAction();
        if (!res.ok) {
          let msg = "خطا در تولید فایل اکسل.";
          try {
            const data = (await res.json()) as { error?: string };
            if (data?.error) msg = data.error;
          } catch {
            // non-JSON — keep default message
          }
          toast.error(msg);
          return;
        }
        const blob = await res.blob();
        const disposition = res.headers.get("Content-Disposition") ?? "";
        const match = disposition.match(/filename="([^"]+)"/);
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = match?.[1] ?? "export.csv";
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        toast.success("فایل اکسل دانلود شد.");
      } catch {
        toast.error("خطا در دانلود فایل. دوباره تلاش کنید.");
      }
    });
  }

  return (
    <button
      type="button"
      onClick={download}
      disabled={pending}
      className="flex min-h-11 items-center justify-center gap-2 rounded-2xl border-2 border-turquoise/50 px-5 text-sm font-bold text-turquoise-light transition hover:bg-turquoise/10 disabled:opacity-60"
    >
      {pending ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
      ) : (
        <Download className="h-4 w-4" aria-hidden />
      )}
      دانلود اکسل (CSV)
    </button>
  );
}
