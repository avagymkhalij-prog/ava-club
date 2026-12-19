"use client";

// Non-technical payment tracker list: search + status filter pills + mobile
// friendly cards with approve/reject for pending receipts.
// All data is server-loaded and passed in; filtering is client-side instant.
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { Check, Loader2, Search, X } from "lucide-react";

export type TrackerRow = {
  id: string;
  athleteName: string;
  nationalId: string;
  phone: string | null;
  monthLabel: string | null;
  amount: number;
  method: string; // ZARINPAL | RECEIPT
  status: string; // PAID | PENDING | FAILED | REJECTED | UNPAID | REFUNDED
  refId: string | null;
  receiptCode: string | null;
  createdAt: string;
  paidAt: string | null;
};

const FILTERS = [
  { key: "all", label: "همه" },
  { key: "PAID", label: "پرداخت شده" },
  { key: "PENDING", label: "در انتظار تأیید" },
  { key: "FAILED", label: "ناموفق" },
] as const;

const STATUS_FA: Record<string, { label: string; className: string }> = {
  PAID: { label: "پرداخت شده", className: "bg-turquoise/20 text-turquoise-light border border-turquoise/40" },
  PENDING: { label: "در انتظار تأیید", className: "bg-amber-400/10 text-turquoise-light border border-turquoise/50" },
  FAILED: { label: "ناموفق", className: "bg-crimson/25 text-crimson-light" },
  REJECTED: { label: "رد شده", className: "bg-crimson text-cream" },
  UNPAID: { label: "پرداخت نشده", className: "bg-plum/10 text-plum" },
  REFUNDED: { label: "برگشتی", className: "bg-plum/10 text-plum" },
};

const METHOD_FA: Record<string, string> = {
  ZARINPAL: "زرین‌پال",
  RECEIPT: "رسید دستی",
};

export default function PaymentTracker({
  rows,
  onVerify,
}: {
  rows: TrackerRow[];
  onVerify: (paymentId: string, approve: boolean) => Promise<{ success: boolean; error?: string }>;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["key"]>("all");
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const filtered = useMemo(() => {
    const q = query.trim().replace(/\s+/g, "");
    return rows.filter((r) => {
      if (filter !== "all" && r.status !== filter) return false;
      if (!q) return true;
      return (
        (r.athleteName ?? "").includes(q) ||
        (r.nationalId ?? "").includes(q) ||
        (r.phone ?? "").includes(q)
      );
    });
  }, [rows, query, filter]);

  function runVerify(id: string, approve: boolean) {
    if (pendingId) return;
    setPendingId(id);
    startTransition(async () => {
      const res = await onVerify(id, approve);
      if (res.success) {
        toast.success(approve ? "پرداخت تأیید شد." : "رسید رد شد.");
      } else {
        toast.error(res.error ?? "خطا در به‌روزرسانی پرداخت.");
      }
      setPendingId(null);
    });
  }

  return (
    <div className="space-y-4">
      {/* Search + filter pills */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute inset-y-0 start-4 my-auto h-4 w-4 text-plum/60"
            aria-hidden
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جستجو با نام ورزشکار یا کد ملی..."
            className="min-h-12 w-full rounded-2xl border-2 border-navy bg-navy-900 ps-11 pe-4 text-sm text-cream placeholder:text-plum/50 outline-none transition focus:border-turquoise"
          />
        </div>
        <div
          role="tablist"
          aria-label="فیلتر وضعیت پرداخت"
          className="flex items-center gap-1 rounded-full border border-navy bg-navy-900/60 p-1"
        >
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              role="tab"
              aria-selected={filter === f.key}
              onClick={() => setFilter(f.key)}
              className={`min-h-10 rounded-full px-4 text-xs font-bold transition ${
                filter === f.key
                  ? "bg-turquoise text-navy-900"
                  : "text-plum hover:text-cream"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Cards */}
      {filtered.length === 0 ? (
        <p className="rounded-3xl bg-navy-800 p-8 text-center text-sm text-plum/70">
          {rows.length === 0
            ? "هنوز هیچ پرداختی ثبت نشده است."
            : "پرداختی مطابق این جستجو/فیلتر پیدا نشد."}
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {filtered.map((r) => {
            const st = STATUS_FA[r.status] ?? { label: r.status, className: "bg-plum/10 text-plum" };
            const code = r.refId || r.receiptCode || "";
            return (
              <article
                key={r.id}
                className="rounded-3xl border border-navy-800 bg-navy-800 p-5 shadow-soft"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="break-anywhere text-base font-bold text-cream">
                      {r.athleteName || "بدون نام"}
                    </h3>
                    <p className="mt-0.5 text-xs text-plum/70" dir="ltr">
                      {r.nationalId}
                    </p>
                  </div>
                  <span className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold ${st.className}`}>
                    {st.label}
                  </span>
                </div>

                <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 text-sm">
                  <div className="min-w-0">
                    <dt className="text-xs text-plum/70">ماه</dt>
                    <dd className="break-anywhere font-semibold text-cream">
                      {r.monthLabel || "—"}
                    </dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-xs text-plum/70">مبلغ</dt>
                    <dd className="font-semibold text-cream" dir="ltr">
                      {r.amount.toLocaleString("fa-IR")} تومان
                    </dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-xs text-plum/70">روش</dt>
                    <dd className="font-semibold text-cream">
                      {METHOD_FA[r.method] ?? r.method}
                    </dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-xs text-plum/70">کد پیگیری</dt>
                    <dd className="break-anywhere font-semibold text-turquoise-light" dir="ltr">
                      {code || "—"}
                    </dd>
                  </div>
                </dl>

                <p className="mt-2 text-[11px] text-plum/60">
                  ثبت: {new Date(r.createdAt).toLocaleDateString("fa-IR")}
                  {r.paidAt
                    ? ` · پرداخت: ${new Date(r.paidAt).toLocaleDateString("fa-IR")}`
                    : ""}
                </p>

                {r.status === "PENDING" && (
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      disabled={pendingId !== null}
                      onClick={() => runVerify(r.id, true)}
                      className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-2xl bg-turquoise px-4 text-sm font-bold text-navy-900 transition hover:bg-turquoise-light disabled:opacity-60"
                    >
                      {pendingId === r.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                      ) : (
                        <Check className="h-4 w-4" aria-hidden />
                      )}
                      تأیید پرداخت
                    </button>
                    <button
                      type="button"
                      disabled={pendingId !== null}
                      onClick={() => runVerify(r.id, false)}
                      className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-2xl border border-crimson/50 px-4 text-sm font-bold text-crimson-light transition hover:bg-crimson/15 disabled:opacity-60"
                    >
                      <X className="h-4 w-4" aria-hidden />
                      رد
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
