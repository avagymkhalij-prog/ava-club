"use client";

// Global error boundary — the last line of defence. Renders a minimal,
// self-contained Persian error page (no layout dependency) when even the root
// layout or the per-route error boundary fails, so visitors never see a raw
// 500 / blank page.
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="fa" dir="rtl">
      <body
        style={{
          minHeight: "100vh",
          margin: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "system-ui, Tahoma, sans-serif",
          background: "#0d1b2a",
          color: "#f1f5f9",
        }}
      >
        <div style={{ maxWidth: 420, padding: 32, textAlign: "center" }}>
          <h2 style={{ fontSize: 18, marginBottom: 12 }}>
            خطای غیرمنتظره در سایت
          </h2>
          <p style={{ fontSize: 14, lineHeight: 1.8, color: "#cbd5e1" }}>
            متأسفیم — در نمایش این صفحه خطایی رخ داد. لطفاً دوباره تلاش کنید.
          </p>
          {error.digest && (
            <p style={{ fontSize: 12, color: "#94a3b8" }} dir="ltr">
              کد خطا: {error.digest}
            </p>
          )}
          <button
            type="button"
            onClick={reset}
            style={{
              marginTop: 20,
              padding: "10px 24px",
              borderRadius: 999,
              border: "none",
              cursor: "pointer",
              fontSize: 14,
              fontWeight: 600,
            }}
          >
            تلاش مجدد
          </button>
        </div>
      </body>
    </html>
  );
}
