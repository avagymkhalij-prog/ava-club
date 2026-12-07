"use client";

// App Router error boundary: catches any unhandled render error in a Server
// Component (failed DB call, missing binding, …) and shows a friendly Persian
// screen instead of an opaque production 500. Reset lets the user retry.
import { useEffect } from "react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Surface the real error in the browser console / server logs; production
    // builds hide the message from the UI on purpose.
    console.error("[app/error] render error:", error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4">
      <div className="w-full max-w-md rounded-2xl border border-crimson/40 bg-navy-800 p-8 text-center shadow-soft">
        <h2 className="text-lg font-bold text-crimson-light">
          مشکلی پیش آمد
        </h2>
        <p className="mt-3 text-sm leading-6 text-plum">
          در بارگذاری این بخش خطایی رخ داد. لطفاً دوباره تلاش کنید؛ اگر مشکل
          ادامه داشت با پشتیبانی باشگاه تماس بگیرید.
        </p>
        {error.digest && (
          <p className="mt-2 text-xs text-plum/60" dir="ltr">
            کد خطا: {error.digest}
          </p>
        )}
        <div className="mt-6 flex justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="rounded-full bg-turquoise px-5 py-2 text-sm font-semibold text-navy-900 transition hover:bg-turquoise-light"
          >
            تلاش مجدد
          </button>
          <a
            href="/"
            className="rounded-full border border-turquoise/40 px-5 py-2 text-sm font-medium text-turquoise transition hover:bg-turquoise/10"
          >
            بازگشت به خانه
          </a>
        </div>
      </div>
    </div>
  );
}
