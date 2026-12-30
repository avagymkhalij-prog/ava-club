"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";

type RosterRow = {
  bookingId: string;
  userId: string;
  name: string;
  phone: string;
  attendance: string | null;
  paidThisMonth: boolean;
};

type MarkFn = (
  userId: string,
  classId: string,
  present: boolean,
  slotId?: string | null
) => Promise<{ success: boolean; message?: string; error?: string }>;
type MoveFn = (
  bookingId: string,
  newClassId: string
) => Promise<{ success: boolean; message?: string; error?: string }>;
type RemoveFn = (bookingId: string) => Promise<{ success: boolean; message?: string; error?: string }>;

export default function LiveClassCard({
  classId,
  classTitle,
  roster,
  allClasses,
  onMark,
  onMove,
  onRemove,
}: {
  classId: string;
  classTitle: string;
  roster: RosterRow[];
  allClasses: { id: string; title: string }[];
  onMark: MarkFn;
  onMove: MoveFn;
  onRemove: RemoveFn;
}) {
  const [pending, startTransition] = useTransition();
  const [movingId, setMovingId] = useState<string | null>(null);
  const [targetClass, setTargetClass] = useState("");

  function mark(userId: string, present: boolean) {
    startTransition(async () => {
      const r = await onMark(userId, classId, present);
      if (r?.success) toast.success(r.message ?? "ثبت شد.");
      else toast.error(r?.error ?? "خطا در ثبت حضور.");
    });
  }

  function move() {
    if (!movingId || !targetClass) return;
    startTransition(async () => {
      const r = await onMove(movingId, targetClass);
      if (r?.success) {
        toast.success(r.message ?? "شاگرد منتقل شد.");
        setMovingId(null);
        setTargetClass("");
      } else toast.error(r?.error ?? "خطا در جابه‌جایی.");
    });
  }

  function remove(bookingId: string, name: string) {
    if (!window.confirm(`حذف «${name}» از این کلاس مطمئن هستید؟`)) return;
    startTransition(async () => {
      const r = await onRemove(bookingId);
      if (r?.success) toast.success(r.message ?? "حذف شد.");
      else toast.error(r?.error ?? "خطا در حذف.");
    });
  }

  return (
    <section className="card-surface p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-cream">حضور و غیاب: {classTitle}</h2>
        <span className="rounded-full bg-turquoise/15 px-3 py-1 text-xs font-bold text-turquoise-light">
          {roster.length.toLocaleString("fa-IR")} شاگرد
        </span>
      </div>

      {roster.length === 0 ? (
        <p className="py-6 text-center text-sm text-plum/70">
          هیچ شاگردی در این کلاس ثبت نشده است.
        </p>
      ) : (
        <div className="space-y-3">
          {roster.map((r) => {
            const isMoving = movingId === r.bookingId;
            return (
              <div
                key={r.bookingId}
                className="rounded-2xl border border-navy bg-navy-900/50 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-bold text-cream">
                      {r.name}
                      {r.paidThisMonth ? (
                        <span className="mr-2 rounded-full bg-turquoise/15 px-2 py-0.5 text-[10px] font-bold text-turquoise-light">
                          شهریه پرداخت شده
                        </span>
                      ) : (
                        <span className="mr-2 rounded-full bg-crimson/20 px-2 py-0.5 text-[10px] font-bold text-crimson-light">
                          شهریه پرداخت نشده
                        </span>
                      )}
                    </p>
                    {r.phone && (
                      <p dir="ltr" className="mt-0.5 text-xs text-plum/70">
                        {r.phone}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => mark(r.userId, true)}
                      className={`min-h-10 rounded-xl px-4 text-xs font-bold transition disabled:opacity-50 ${
                        r.attendance === "PRESENT"
                          ? "bg-turquoise text-navy-900"
                          : "bg-turquoise/15 text-turquoise-light hover:bg-turquoise/25"
                      }`}
                    >
                      حاضر
                    </button>
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => mark(r.userId, false)}
                      className={`min-h-10 rounded-xl px-4 text-xs font-bold transition disabled:opacity-50 ${
                        r.attendance === "ABSENT"
                          ? "bg-crimson text-cream"
                          : "bg-crimson/15 text-crimson-light hover:bg-crimson/25"
                      }`}
                    >
                      غایب
                    </button>
                    <button
                      type="button"
                      onClick={() => setMovingId(isMoving ? null : r.bookingId)}
                      className="min-h-10 rounded-xl border border-turquoise/40 px-4 text-xs font-bold text-turquoise-light transition hover:bg-turquoise/10"
                    >
                      {isMoving ? "بستن" : "انتقال به کلاس دیگر"}
                    </button>
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => remove(r.bookingId, r.name)}
                      className="min-h-10 rounded-xl bg-crimson/15 px-4 text-xs font-bold text-crimson-light transition hover:bg-crimson/30 disabled:opacity-50"
                    >
                      حذف از کلاس
                    </button>
                  </div>
                </div>

                {isMoving && (
                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-navy pt-3">
                    <select
                      value={targetClass}
                      onChange={(e) => setTargetClass(e.target.value)}
                      className="min-h-10 flex-1 rounded-xl border border-navy bg-navy-900 px-3 text-sm text-cream"
                    >
                      <option value="">— کلاس مقصد —</option>
                      {allClasses
                        .filter((c) => c.id !== classId)
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.title}
                          </option>
                        ))}
                    </select>
                    <button
                      type="button"
                      disabled={pending || !targetClass}
                      onClick={move}
                      className="min-h-10 rounded-xl bg-turquoise px-5 text-xs font-bold text-navy-900 transition hover:bg-turquoise-light disabled:opacity-50"
                    >
                      {pending ? "..." : "انتقال"}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
