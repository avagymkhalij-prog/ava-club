import type { Metadata } from "next";
import "./globals.css";
import { vazirmatn } from "@/lib/fonts";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import Providers from "@/components/providers";
import { Toaster } from "sonner";

// Site metadata — SEO baseline + crisp Telegram/WhatsApp share preview
const SITE_URL = "https://avagymkhalij.ir";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "باشگاه آوا | باشگاه ورزشی بانوان",
    template: "%s | باشگاه آوا",
  },
  description:
    "باشگاه ورزشی بانوان آوا — کلاس‌های ایروبیک، کراس‌فیت، یوگا، پیلاتس، زومبا، TRX، فیتنس رقص و حرکات کششی در محیطی آرام و حرفه‌ای.",
  keywords: [
    "باشگاه بانوان",
    "باشگاه ورزشی بانوان آوا",
    "ایروبیک",
    "یوگا",
    "پیلاتس",
    "زومبا",
    "کراس‌فیت",
    "TRX",
    "تکواندو",
    "ژیمناستیک",
    "کاراته",
    "رزرو آنلاین کلاس",
    "avagymkhalij",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    title: "باشگاه ورزشی بانوان آوا",
    description:
      "کلاس‌های تخصصی ورزشی بانوان با مربیان مجرب — رزرو آنلاین سانس‌ها در avagymkhalij.ir",
    url: SITE_URL,
    siteName: "باشگاه آوا",
    locale: "fa_IR",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "باشگاه ورزشی بانوان آوا",
    description: "کلاس‌های تخصصی ورزشی بانوان — رزرو آنلاین سانس‌ها",
  },
};

// Root layout: RTL Persian, Vazirmatn font, shared header/footer
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fa" dir="rtl">
      <body className={`${vazirmatn.variable} font-sans antialiased`}>
        <Providers>
          <Toaster position="top-center" richColors dir="rtl" />
          <Header />
          <main className="min-h-screen">{children}</main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
