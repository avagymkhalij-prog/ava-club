import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/server-session";
import { isAdminUser } from "@/lib/admin-auth";
import { saveSlot, deleteSlot } from "../content-actions";
import AdminFormDialog, { DeleteButton, ItemCard } from "../manage/AdminFormDialog";

export const dynamic = "force-dynamic";

const DAY_OPTIONS = [
  { value: "0", label: "شنبه" },
  { value: "1", label: "یکشنبه" },
  { value: "2", label: "دوشنبه" },
  { value: "3", label: "سه‌شنبه" },
  { value: "4", label: "چهارشنبه" },
  { value: "5", label: "پنجشنبه" },
  { value: "6", label: "جمعه" },
];

export default async function AdminSchedulePage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!(await isAdminUser(session))) redirect("/dashboard?admin=0");

  const [slots, classes, trainers] = await Promise.all([
    prisma.scheduleSlot
      .findMany({ orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }] })
      .catch(() => []),
    prisma.class.findMany({ select: { id: true, title: true }, orderBy: { title: "asc" } }).catch(() => []),
    prisma.trainer.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }).catch(() => []),
  ]);

  const formFields = (slot?: (typeof slots)[number]) => [
    ...(slot ? [{ name: "id", type: "hidden" as const, defaultValue: slot.id }] : []),
    {
      name: "classId",
      label: "کلاس",
      type: "select" as const,
      required: true,
      defaultValue: slot?.classId ?? "",
      options: classes.map((c) => ({ value: c.id, label: c.title })),
    },
    {
      name: "dayOfWeek",
      label: "روز هفته",
      type: "select" as const,
      required: true,
      defaultValue: String(slot?.dayOfWeek ?? 0),
      options: DAY_OPTIONS,
    },
    {
      name: "startTime",
      label: "ساعت شروع",
      type: "time" as const,
      required: true,
      defaultValue: slot?.startTime ?? "",
      placeholder: "18:00",
    },
    {
      name: "endTime",
      label: "ساعت پایان",
      type: "time" as const,
      defaultValue: slot?.endTime ?? "",
      placeholder: "19:00",
    },
    {
      name: "capacity",
      label: "ظرفیت",
      type: "number" as const,
      defaultValue: slot?.capacity ?? 15,
      placeholder: "15",
      hint: "حداکثر تعداد رزرو برای این تایم (خالی = نامحدود)",
    },
    {
      name: "trainerId",
      label: "مربی",
      type: "select" as const,
      defaultValue: slot?.trainerId ?? "",
      options: trainers.map((t) => ({ value: t.id, label: t.name })),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-cream">برنامه هفتگی (تایم‌ها)</h1>
          <p className="mt-1 text-sm text-plum">
            {slots.length.toLocaleString("fa-IR")} تایم ثبت شده است.
          </p>
        </div>
        <AdminFormDialog
          title="افزودن تایم جدید"
          triggerLabel="+ افزودن تایم جدید"
          fields={formFields()}
          onSubmit={saveSlot}
          confirmText="ایجاد تایم"
        />
      </div>

      {slots.length === 0 ? (
        <p className="rounded-3xl bg-navy-800 p-8 text-center text-plum">
          هنوز تایمی ثبت نشده است. با دکمه بالا اولین تایم را اضافه کنید.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {slots.map((slot) => (
            <div key={slot.id} className="space-y-3">
              <ItemCard
                title={`${slot.classTitle} — ${slot.dayLabel}`}
                subtitle={`${slot.startTime} تا ${slot.endTime} — ظرفیت: ${slot.capacity.toLocaleString("fa-IR")}`}
              >
                <p>مربی: {slot.trainerName || "—"}</p>
              </ItemCard>
              <div className="flex flex-col gap-2 sm:flex-row">
                <AdminFormDialog
                  title="ویرایش تایم"
                  triggerLabel="ویرایش"
                  triggerStyle="edit"
                  fields={formFields(slot)}
                  onSubmit={saveSlot}
                  confirmText="ذخیره تغییرات"
                />
                <DeleteButton
                  id={slot.id}
                  label="حذف"
                  confirmMessage={`آیا از حذف تایم «${slot.classTitle} — ${slot.dayLabel} ${slot.startTime}» مطمئن هستید؟`}
                  onDelete={deleteSlot}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
