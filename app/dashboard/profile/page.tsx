import { prisma } from "@/lib/prisma";
import { updateProfile } from "@/app/dashboard/actions";
import ProfileForm from "./ProfileForm";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  // The layout/middleware guarantee an authenticated user on /dashboard/*
  const bookings = await prisma.booking.findFirst({
    where: { status: { not: "CANCELLED" } },
    select: { user: { select: { id: true, name: true, email: true, phone: true, role: true } } },
  });

  const userId = bookings?.user.id;
  const user = userId
    ? await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true, phone: true, role: true },
    })
    : null;

  if (!user) {
    return (
      <div className="rounded-3xl border border-navy-800 bg-navy-800 p-8 text-center shadow-soft">
        <p className="text-plum">برای مشاهده پروفایل ابتدا وارد شوید.</p>
      </div>
    );
  }

  const roleLabel = user.role === "ADMIN" ? "مدیر" : "عضو";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-cream">پروفایل من</h1>
        <p className="mt-1 text-sm text-plum">
          اطلاعات حساب خود را مشاهده و ویرایش کنید.
        </p>
      </div>

      {/* Read-only account info */}
      <section className="rounded-3xl border border-navy-800 bg-navy-800 p-6 shadow-soft">
        <h2 className="text-lg font-bold text-cream">اطلاعات ثابت حساب</h2>
        <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-2xl bg-navy-900 p-4">
            <dt className="text-xs text-plum/70">ایمیل (غیرقابل تغییر)</dt>
            <dd dir="ltr" className="mt-1 text-right font-semibold text-cream">
              {user.email}
            </dd>
          </div>
          <div className="rounded-2xl bg-navy-900 p-4">
            <dt className="text-xs text-plum/70">نقش</dt>
            <dd className="mt-1">
              <span className="rounded-full bg-crimson/20 px-3 py-1 text-xs font-bold text-crimson-light">
                {roleLabel}
              </span>
            </dd>
          </div>
        </dl>
      </section>

      {/* Editable form */}
      <section className="rounded-3xl border border-navy-800 bg-navy-800 p-6 shadow-soft">
        <h2 className="text-lg font-bold text-cream">ویرایش اطلاعات</h2>
        <ProfileForm
          initialName={user.name ?? ""}
          initialPhone={user.phone ?? ""}
          action={updateProfile}
        />
      </section>
    </div>
  );
}
