import Link from "next/link";
import { CheckCircle2, XCircle } from "lucide-react";

export const dynamic = "force-dynamic";

function toFa(n: string | number): string {
  const num = Number(n);
  return Number.isFinite(num) ? num.toLocaleString("fa-IR") : String(n);
}

/**
 * Mobile-friendly Zarinpal payment result page. The verify callback redirects
 * here with query params — everything is rendered server-side from them.
 */
export default async function PaymentResultPage({
  searchParams,
}: {
  searchParams?: Record<string, string | string[] | undefined>;
}) {
  const get = (k: string) => {
    const v = searchParams?.[k];
    return typeof v === "string" ? v : Array.isArray(v) ? v[0] : undefined;
  };

  const ok = get("ok") === "1";
  const refId = get("refId") ?? "";
  const amount = get("amount") ?? "";
  const month = get("month") ?? "";
  const message = get("message") ?? "";

  return (
    <main className="flex min-h-screen items-center justify-center bg-navy p-4">
      <div className="w-full max-w-md rounded-3xl border border-navy-800 bg-navy-800 p-8 text-center shadow-soft">
        <span
          className={`mx-auto flex h-20 w-20 items-center justify-center rounded-full ${
            ok ? "bg-turquoise/15 text-turquoise" : "bg-crimson/20 text-crimson-light"
          }`}
          aria-hidden
        >
          {ok ? (
            <CheckCircle2 className="h-12 w-12" />
          ) : (
            <XCircle className="h-12 w-12" />
          )}
        </span>

        <h1 className="mt-5 text-2xl font-bold text-cream">
          {ok ? "پرداخت با موفقیت انجام شد" : "پرداخت ناموفق بود"}
        </h1>

        {ok ? (
          <div className="mt-5 space-y-2 text-sm text-plum">
            {month && (
              <p>
                شهریه <span className="font-bold text-cream">{month}</span> پرداخت شد.
              </p>
            )}
            {amount && (
              <p dir="ltr">
                مبلغ: <span className="font-bold text-cream">{toFa(amount)}</span> تومان
              </p>
            )}
            {refId && (
              <p dir="ltr">
                کد رهگیری:{" "}
                <span className="rounded-lg bg-navy-900 px-2 py-1 font-bold text-turquoise-light">
                  {refId}
                </span>
              </p>
            )}
          </div>
        ) : (
          <p className="mt-4 text-sm leading-7 text-plum">
            {message || "در صورت کسر مبلغ از حساب، حداکثر تا ۷۲ ساعت به کارت شما بازمی‌گردد."}
          </p>
        )}

        <Link
          href="/dashboard?tab=tuition"
          prefetch
          className="mt-7 flex min-h-12 w-full items-center justify-center rounded-2xl bg-turquoise px-6 text-base font-bold text-navy-900 transition hover:bg-turquoise-light"
        >
          بازگشت به پنل ورزشکار
        </Link>
      </div>
    </main>
  );
}
