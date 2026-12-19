import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/server-session";
import { isAdminUser } from "@/lib/admin-auth";
import { saveTrainer, deleteTrainer } from "../content-actions";
import AdminFormDialog, { DeleteButton, ItemCard } from "../manage/AdminFormDialog";

export const dynamic = "force-dynamic";

export default async function AdminCoachesPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!(await isAdminUser(session))) redirect("/dashboard?admin=0");

  const trainers = await prisma.trainer
    .findMany({ orderBy: { name: "asc" } })
    .catch(() => []);

  const formFields = (t?: (typeof trainers)[number]) => [
    ...(t ? [{ name: "id", type: "hidden" as const, defaultValue: t.id }] : []),
    {
      name: "name",
      label: "نام مربی",
      required: true,
      defaultValue: t?.name ?? "",
      placeholder: "مثلاً خانم زهرا قاسمی",
    },
    {
      name: "specialty",
      label: "تخصص",
      defaultValue: t?.specialty ?? "",
      placeholder: "مثلاً ایروبیک و یوگا",
    },
    {
      name: "bio",
      label: "معرفی کوتاه",
      type: "textarea" as const,
      defaultValue: t?.bio ?? "",
      placeholder: "یک یا دو جمله درباره مربی",
    },
    {
      name: "photoUrl",
      label: "آدرس عکس (اختیاری)",
      defaultValue: t?.photoUrl ?? "",
      placeholder: "/images/trainers/trainer-1.svg",
      hint: "اگر خالی بگذارید، عکس پیش‌فرض نمایش داده می‌شود.",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-cream">مربیان</h1>
          <p className="mt-1 text-sm text-plum">
            {trainers.length.toLocaleString("fa-IR")} مربی ثبت شده است.
          </p>
        </div>
        <AdminFormDialog
          title="افزودن مربی جدید"
          triggerLabel="+ افزودن مربی جدید"
          fields={formFields()}
          onSubmit={saveTrainer}
          confirmText="ایجاد مربی"
        />
      </div>

      {trainers.length === 0 ? (
        <p className="rounded-3xl bg-navy-800 p-8 text-center text-plum">
          هنوز مربی‌ای ثبت نشده است. با دکمه بالا اولین مربی را اضافه کنید.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {trainers.map((t) => (
            <div key={t.id} className="space-y-3">
              <ItemCard title={t.name} subtitle={t.specialty ?? ""}>
                {t.bio && <p className="line-clamp-2">{t.bio}</p>}
              </ItemCard>
              <div className="flex flex-col gap-2 sm:flex-row">
                <AdminFormDialog
                  title={`ویرایش مربی: ${t.name}`}
                  triggerLabel="ویرایش"
                  triggerStyle="edit"
                  fields={formFields(t)}
                  onSubmit={saveTrainer}
                  confirmText="ذخیره تغییرات"
                />
                <DeleteButton
                  id={t.id}
                  label="حذف"
                  confirmMessage={`آیا از حذف مربی «${t.name}» مطمئن هستید؟`}
                  onDelete={deleteTrainer}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
