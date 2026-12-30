import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/server-session";
import { isAdminUser } from "@/lib/admin-auth";
import { saveClass, deleteClass } from "../content-actions";
import AdminFormDialog, { DeleteButton, ItemCard } from "../manage/AdminFormDialog";

export const dynamic = "force-dynamic";

export default async function AdminClassesPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!(await isAdminUser(session))) redirect("/dashboard?admin=0");

  const [classes, trainers] = await Promise.all([
    prisma.class.findMany({ include: { _count: { select: { bookings: true } } }, orderBy: { title: "asc" } }).catch(() => []),
    prisma.trainer.findMany({ orderBy: { name: "asc" } }).catch(() => []),
  ]);

  const trainerOptions = trainers.map((t) => ({ value: t.id, label: t.name }));
  const dayTypeOptions = [
    { value: "روزهای فرد", label: "روزهای فرد" },
    { value: "روزهای زوج", label: "روزهای زوج" },
    { value: "پنجشنبه و جمعه", label: "پنجشنبه و جمعه" },
  ];
  const formFields = (cls?: {
    id: string; title: string; description: string | null; trainerId: string | null; trainerName: string; sessionCount: number; dayType: string; startTime: string; endTime: string; capacity: number; price: number;
  }) => [
    ...(cls ? [{ name: "id", type: "hidden" as const, defaultValue: cls.id }] : []),
    {
      name: "title",
      label: "نام کلاس",
      required: true,
      defaultValue: cls?.title ?? "",
      placeholder: "مثلاً یوگا",
    },
    {
      name: "description",
      label: "توضیح کوتاه",
      type: "textarea" as const,
      defaultValue: cls?.description ?? "",
      placeholder: "یک یا دو جمله درباره این کلاس",
    },
    {
      name: "sessionCount",
      label: "تعداد سانس در هفته",
      type: "number" as const,
      required: true,
      defaultValue: cls?.sessionCount ?? 1,
    },
    {
      name: "trainerId",
      label: "مربی",
      type: "select" as const,
      defaultValue: cls?.trainerId ?? "",
      options: trainerOptions,
      hint: "اگر مربی در لیست نیست، ابتدا از تب «مربیان» اضافه کنید.",
    },
    {
      name: "dayType",
      label: "روزهای برگزاری",
      type: "select" as const,
      defaultValue: cls?.dayType ?? "روزهای زوج",
      options: dayTypeOptions,
    },
    {
      name: "startTime",
      label: "ساعت شروع",
      type: "time" as const,
      defaultValue: /^\d{2}:\d{2}$/.test(cls?.startTime ?? "") ? cls!.startTime : "18:00",
    },
    {
      name: "endTime",
      label: "ساعت پایان",
      type: "time" as const,
      defaultValue: /^\d{2}:\d{2}$/.test(cls?.endTime ?? "") ? cls!.endTime : "19:00",
    },
    {
      name: "capacity",
      label: "ظرفیت کلاس (نفر)",
      type: "number" as const,
      defaultValue: cls?.capacity ?? 15,
    },
    {
      name: "price",
      label: "شهریه (تومان)",
      type: "number" as const,
      defaultValue: cls?.price ?? 0,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-cream">کلاس‌ها</h1>
          <p className="mt-1 text-sm text-plum">
            {classes.length.toLocaleString("fa-IR")} کلاس ثبت شده است.
          </p>
        </div>
        <AdminFormDialog
          title="افزودن کلاس جدید"
          triggerLabel="+ افزودن کلاس جدید"
          fields={formFields()}
          onSubmit={saveClass}
          confirmText="ایجاد کلاس"
        />
      </div>

      {classes.length === 0 ? (
        <p className="rounded-3xl bg-navy-800 p-8 text-center text-plum">
          هنوز کلاسی ثبت نشده است. با دکمه بالا اولین کلاس را اضافه کنید.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {classes.map((cls) => (
            <div key={cls.id} className="space-y-3">
              <ItemCard
                title={cls.title}
                subtitle={trainers.find((t) => t.id === cls.trainerId)?.name ?? cls.trainerName ?? ""}
              >
                {cls.description && <p className="line-clamp-2">{cls.description}</p>}
                <p className="mt-1 text-xs text-plum/70">
                  {cls.sessionCount.toLocaleString("fa-IR")} سانس در هفته ·{" "}
                  {cls._count ? "" : ""}
                  ظرفیت {cls.capacity.toLocaleString("fa-IR")} نفر
                </p>
              </ItemCard>
              <div className="flex flex-col gap-2 sm:flex-row">
                <AdminFormDialog
                  title={`ویرایش کلاس: ${cls.title}`}
                  triggerLabel="ویرایش"
                  triggerStyle="edit"
                  fields={formFields(cls)}
                  onSubmit={saveClass}
                  confirmText="ذخیره تغییرات"
                />
                <DeleteButton
                  id={cls.id}
                  label="حذف"
                  confirmMessage={`آیا از حذف کلاس «${cls.title}» مطمئن هستید؟ این عمل قابل بازگشت نیست.`}
                  onDelete={deleteClass}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
