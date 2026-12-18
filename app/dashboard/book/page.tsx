"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useSession } from "@/components/providers";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

type BookableClass = {
  id: string;
  slug: string | null;
  title: string;
  description: string | null;
  dayOfWeek: number;
  dayType: string;
  startTime: string;
  endTime: string;
  capacity: number;
  price: number;
  trainer: { name: string } | null;
  trainerName?: string;
  _count?: { bookings: number };
};

const DAYS = [
  "شنبه",
  "یکشنبه",
  "دوشنبه",
  "سه‌شنبه",
  "چهارشنبه",
  "پنجشنبه",
  "جمعه",
];

function BookPageContent() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  // Deep-link support: /dashboard/book?classId=xxx (from a class detail page)
  // or ?slug=yoga (from the "مشاهده همه سانس‌ها" CTA).
  const preselectedId = searchParams.get("classId");
  const slugParam = searchParams.get("slug");

  const [classes, setClasses] = useState<BookableClass[]>([]);
  const [loading, setLoading] = useState(true);
  const [bookingId, setBookingId] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/classes")
      .then((res) => (res.ok ? res.json() : { classes: [] }))
      .then((data) => setClasses(data.classes ?? []))
      .catch(() => toast.error("خطا در دریافت کلاس‌ها"))
      .finally(() => setLoading(false));
  }, []);

  async function handleBook(classId: string) {
    setBookingId(classId);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ classId }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        toast.error(data?.error ?? "خطا در رزرو کلاس");
        return;
      }

      toast.success(data?.message ?? "رزرو با موفقیت ثبت شد.");
      if (preselectedId) {
        // Arrived via "رزرو این سانس" on a class detail page → dashboard
        router.push("/dashboard");
        router.refresh();
      }
    } catch {
      toast.error("خطای شبکه. لطفاً دوباره تلاش کنید.");
    } finally {
      setBookingId(null);
    }
  }

  // Auto-book the preselected session once the class list has loaded, then
  // send the athlete to their dashboard so the new booking is visible there.
  useEffect(() => {
    if (loading || !session?.user || !preselectedId) return;
    if (classes.some((c) => c.id === preselectedId)) {
      handleBook(preselectedId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, session?.user, preselectedId, classes]);

  if (status === "loading" || loading) {
    return (
      <div className="container-site py-20 text-center text-plum">
        در حال بارگذاری...
      </div>
    );
  }

  if (!session?.user) {
    return (
      <div className="container-site py-20 text-center">
        <h1 className="text-2xl font-bold text-cream">ورود لازم است</h1>
        <p className="mt-3 text-plum">
          برای رزرو کلاس ابتدا وارد حساب کاربری خود شوید.
        </p>
        <Link
          href="/login"
          prefetch
          className="mt-6 inline-block rounded-full bg-turquoise px-6 py-2 text-sm font-medium text-navy-900 transition hover:bg-turquoise-light"
        >
          ورود به حساب
        </Link>
      </div>
    );
  }

  const visibleClasses = slugParam
    ? classes.filter((c) => c.slug === slugParam)
    : classes;

  return (
    <div className="container-site py-12">
      <h1 className="text-3xl font-bold text-cream">رزرو کلاس</h1>
      <p className="mt-2 text-plum">
        کلاس مورد نظر خود را انتخاب کنید و رزرو کنید.
      </p>

      {preselectedId && (
        <p className="mt-4 flex items-center gap-2 rounded-2xl bg-turquoise/10 p-4 text-sm text-turquoise-light">
          <Loader2 className="h-4 w-4 animate-spin" />
          سانس انتخاب‌شده شما در حال رزرو خودکار است…
        </p>
      )}

      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {visibleClasses.length === 0 && (
          <p className="col-span-full text-center text-plum">
            در حال حاضر کلاسی برای رزرو وجود ندارد.
          </p>
        )}

        {visibleClasses.map((cls) => {
          const booked = cls._count?.bookings ?? 0;
          const isFull = booked >= cls.capacity;
          const trainer = cls.trainer?.name || cls.trainerName;
          return (
            <div
              key={cls.id}
              className="flex flex-col justify-between rounded-3xl border border-navy-800 bg-navy-800 p-6 shadow-soft"
            >
              <div>
                <h2 className="text-lg font-bold text-cream">{cls.title}</h2>
                {cls.description && (
                  <p className="mt-1 text-sm text-plum">{cls.description}</p>
                )}
                <div className="mt-3 space-y-1 text-sm text-plum">
                  <p>
                    روز: {cls.dayType || (DAYS[cls.dayOfWeek] ?? "نامشخص")} — ساعت{" "}
                    {cls.startTime} تا {cls.endTime}
                  </p>
                  <p>مربی: {trainer || "تعیین نشده"}</p>
                  <p>
                    ظرفیت: {booked} از {cls.capacity}
                  </p>
                  <p className="font-semibold text-turquoise-light">
                    {cls.price.toLocaleString("fa-IR")} تومان
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={isFull || (bookingId !== null && bookingId === cls.id)}
                onClick={() => handleBook(cls.id)}
                className={`mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-full text-sm font-bold transition disabled:opacity-60 ${isFull
                  ? "border border-crimson/40 text-crimson-light"
                  : "bg-turquoise text-navy-900 hover:bg-turquoise-light"
                  }`}
              >
                {bookingId === cls.id && (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                )}
                {bookingId === cls.id
                  ? "در حال رزرو..."
                  : isFull
                    ? "ظرفیت تکمیل"
                    : "رزرو کلاس و ثبت‌نام"}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function BookPage() {
  return (
    <Suspense
      fallback={
        <div className="container-site py-20 text-center text-plum">
          در حال بارگذاری...
        </div>
      }
    >
      <BookPageContent />
    </Suspense>
  );
}
