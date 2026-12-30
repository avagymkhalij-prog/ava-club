import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import AdminSubNav from "./AdminSubNav";
import { getSession } from "@/lib/server-session";
import { isAdminUser, isCodeAdminUser } from "@/lib/admin-auth";
import {
  LayoutDashboard,
  Dumbbell,
  CalendarCheck,
  Users,
  Home,
  ShieldCheck,
  MessageSquare,
  Activity,
  Radio,
  Printer,
} from "lucide-react";

export const dynamic = "force-dynamic";

const SIDEBAR_LINKS = (
  showCodeOnly: boolean
) => [
  { href: "/admin", label: "داشبورد", icon: LayoutDashboard },
  { href: "/admin/classes", label: "کلاس‌ها", icon: Dumbbell },
  { href: "/admin/schedule", label: "برنامه هفتگی", icon: CalendarCheck },
  { href: "/admin/coaches", label: "مربیان", icon: ShieldCheck },
  { href: "/admin/athletes", label: "ورزشکاران و شهریه‌ها", icon: Users },
  { href: "/admin/live", label: "کلاس در حال برگزاری", icon: Radio, codeOnly: true },
  { href: "/admin/attendance", label: "حضور و غیاب", icon: Activity },
  { href: "/admin/reports", label: "چاپ گزارش شهریه", icon: Printer, codeOnly: true },
  { href: "/admin/messages", label: "پیام‌ها", icon: MessageSquare },
].filter((l) => showCodeOnly || !(l as { codeOnly?: boolean }).codeOnly) as {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
}[];

export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const session = await getSession();

  if (!session) {
    redirect("/login");
  }
  if (!(await isAdminUser(session))) {
    redirect("/dashboard?admin=0");
  }

  // Exclusive features (live attendance, tuition report) are only linked for
  // the secret admin-access-code session; other admins never see the links
  // and the pages themselves redirect them away.
  const showCodeOnlyLinks = await isCodeAdminUser(session);

  return (
    <div className="min-h-screen bg-navy">
      <div className="flex min-h-screen flex-col lg:flex-row">
        {/* Sidebar — dark turquoise */}
        <aside className="shrink-0 bg-navy-900 text-plum lg:w-64">
          <div className="sticky top-0 flex flex-row items-center gap-2 p-4 lg:h-screen lg:flex-col lg:items-stretch lg:gap-0 lg:p-6">
            {/* Brand */}
            <Link
              href="/admin"
              className="flex items-center gap-2 text-turquoise"
            >
              <ShieldCheck className="h-6 w-6" aria-hidden />
              <span className="text-lg font-bold">پنل مدیریت آوا</span>
            </Link>

            {/* Desktop nav */}
            <nav
              className="mt-8 hidden flex-1 flex-col gap-1 lg:flex"
              aria-label="ناوبری پنل مدیریت"
            >
              {SIDEBAR_LINKS(showCodeOnlyLinks).map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium text-plum/90 transition hover:bg-navy-800 hover:text-turquoise"
                >
                  <link.icon className="h-5 w-5" aria-hidden />
                  {link.label}
                </Link>
              ))}
            </nav>

            {/* Back to site */}
            <Link
              href="/"
              className="mt-auto hidden items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium text-plum/70 transition hover:bg-navy-800 hover:text-turquoise lg:flex"
            >
              <Home className="h-5 w-5" aria-hidden />
              بازگشت به سایت
            </Link>

            {/* Mobile quick nav */}
            <nav
              className="ms-auto flex items-center gap-1 lg:hidden"
              aria-label="ناوبری موبایل پنل"
            >
              {SIDEBAR_LINKS(showCodeOnlyLinks).map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-label={link.label}
                  className="rounded-xl p-2.5 text-plum/90 transition hover:bg-navy-800 hover:text-turquoise"
                >
                  <link.icon className="h-5 w-5" aria-hidden />
                </Link>
              ))}
              <Link
                href="/"
                aria-label="بازگشت به سایت"
                className="rounded-xl p-2.5 text-plum/90 transition hover:bg-navy-800 hover:text-turquoise"
              >
                <Home className="h-5 w-5" aria-hidden />
              </Link>
            </nav>
          </div>
        </aside>

        {/* Content */}
        <main className="min-w-0 flex-1 p-4 sm:p-8">
          <AdminSubNav />
          <div className="mt-4">{children}</div>
        </main>
      </div>
    </div>
  );
}
