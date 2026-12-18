// Site footer: brand, quick links, contact info.
// Server component — no interactivity needed.
import Link from "next/link";
import { Dumbbell, AtSign, Phone, MapPin } from "lucide-react";
import { NAV_LINKS } from "@/lib/navigation";

// Links shown under "دسترسی سریع" — NAV_LINKS no longer contains گالری,
// so the list is used as-is.
const FOOTER_QUICK_LINKS = NAV_LINKS;

export default function Footer() {
  return (
    <footer className="bg-navy-900 text-plum">
      <div className="container-site grid grid-cols-1 gap-10 py-12 sm:grid-cols-2 lg:grid-cols-3">
        {/* Brand */}
        <div>
          <div className="flex items-center gap-2 text-turquoise">
            <Dumbbell className="h-6 w-6 rotate-90" aria-hidden />
            <span className="text-lg font-bold text-cream">باشگاه آوا</span>
          </div>
          <p className="mt-3 text-sm leading-6 text-plum/90">
            باشگاه ورزشی بانوان با کلاس‌های تخصصی، مربیان مجرب و محیطی آرام و
            امن برای ورزش و سلامتی شما.
          </p>
          <div className="mt-4 flex gap-3">
            <a
              href="https://instagram.com/avagymkhalij"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="اینستاگرام"
              className="rounded-full bg-turquoise p-2 text-navy hover:bg-turquoise-light transition"
            >
              <AtSign className="h-5 w-5" />
            </a>
          </div>
        </div>

        {/* Quick links */}
        <div>
          <h3 className="text-sm font-bold text-turquoise">دسترسی سریع</h3>
          <ul className="mt-3 space-y-2">
            {FOOTER_QUICK_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="text-sm text-plum/90 hover:text-turquoise"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Contact */}
        <div>
          <h3 className="text-sm font-bold text-turquoise">تماس با ما</h3>
          <ul className="mt-3 space-y-3 text-sm text-plum/90">
            <li className="flex items-center gap-2">
              <Phone className="h-4 w-4 shrink-0 text-turquoise" aria-hidden />
              <a
                href="tel:+989197350465"
                dir="ltr"
                className="inline-flex min-h-11 items-center py-1 transition hover:text-turquoise"
              >
                0919 735 0465
              </a>
            </li>
            <li className="flex items-center gap-2">
              <Phone className="h-4 w-4 shrink-0 text-turquoise" aria-hidden />
              <a
                href="tel:+989370704796"
                dir="ltr"
                className="inline-flex min-h-11 items-center py-1 transition hover:text-turquoise"
              >
                0937 070 4796
              </a>
            </li>
            <li className="flex items-start gap-2 leading-6">
              <MapPin className="h-4 w-4 shrink-0 text-turquoise" aria-hidden />
              <span>
                تهران، بزرگراه متوسلیان، شهرک سینا کوچه طالقانی، پلاک ۵۲ (سرای
                محله خلیج فارس شمالی)
              </span>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-navy-800/60 bg-navy py-4">
        <p className="container-site text-center text-xs text-plum/80">
          © {new Date().getFullYear()} باشگاه آوا — تمامی حقوق محفوظ است.
        </p>
        <p className="container-site mt-1 text-center text-xs text-plum/60">
          طراح سایت amirreza vafaie mehr
        </p>
      </div>
    </footer>
  );
}
