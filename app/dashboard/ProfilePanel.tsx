"use client";

// «اطلاعات شخصی» tab — shows all 14 saved profile fields in an RTL card grid
// with a clean ویرایش اطلاعات mode backed by the updateProfile server action.
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Pencil, Loader2, UserRound } from "lucide-react";
import { updateProfile } from "./actions";

export type AthleteProfile = {
  name: string;
  nationalId: string;
  fatherName: string;
  birthDate: string;
  issuePlace: string;
  job: string;
  phone: string;
  emergencyPhone: string;
  address: string;
  height: string;
  weight: string;
  howFound: string;
  sportsHistory: string;
  medicalHistory: string;
};

const FIELDS: { key: keyof AthleteProfile; label: string; ltr?: boolean }[] = [
  { key: "name", label: "نام و نام خانوادگی" },
  { key: "nationalId", label: "کد ملی", ltr: true },
  { key: "fatherName", label: "نام پدر" },
  { key: "birthDate", label: "تاریخ تولد" },
  { key: "issuePlace", label: "صادره" },
  { key: "job", label: "شغل" },
  { key: "phone", label: "شماره تماس", ltr: true },
  { key: "emergencyPhone", label: "شماره تماس اضطراری", ltr: true },
  { key: "address", label: "آدرس" },
  { key: "height", label: "قد", ltr: true },
  { key: "weight", label: "وزن", ltr: true },
  { key: "howFound", label: "نحوه آشنایی با باشگاه" },
  { key: "sportsHistory", label: "سابقه ورزشی" },
  { key: "medicalHistory", label: "سابقه بیماری" },
];

const inputClass =
  "w-full min-h-11 rounded-xl border border-navy bg-navy-900 px-3 py-2 text-sm text-cream placeholder:text-plum/50 outline-none transition focus:border-turquoise";

function ProfileForm({
  profile,
  onDone,
}: {
  profile: AthleteProfile;
  onDone: () => void;
}) {
  const [pending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      const result = await updateProfile(formData);
      if (result?.success) {
        toast.success(result.message ?? "اطلاعات با موفقیت به‌روزرسانی شد.");
        onDone();
      } else {
        toast.error(result?.error ?? "خطا در به‌روزرسانی اطلاعات.");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="block sm:col-span-2">
          <span className="mb-1 block text-xs text-plum">نام و نام خانوادگی *</span>
          <input name="name" required defaultValue={profile.name} className={inputClass} />
        </label>
        {FIELDS.filter((f) => f.key !== "name").map(({ key, label, ltr }) => (
          <label key={key} className={key === "address" || key === "sportsHistory" || key === "medicalHistory" || key === "howFound" ? "block sm:col-span-2" : "block"}>
            <span className="mb-1 block text-xs text-plum">{label}</span>
            {key === "address" || key === "sportsHistory" || key === "medicalHistory" ? (
              <textarea name={key} rows={2} defaultValue={profile[key]} className={`${inputClass} resize-y`} />
            ) : (
              <input
                name={key}
                defaultValue={profile[key]}
                dir={ltr ? "ltr" : undefined}
                inputMode={key === "nationalId" || key === "phone" || key === "emergencyPhone" || key === "height" || key === "weight" ? "numeric" : undefined}
                className={`${inputClass} ${ltr ? "text-right" : ""}`}
              />
            )}
          </label>
        ))}
      </div>
      <div className="flex flex-wrap gap-2 pt-2">
        <button
          type="submit"
          disabled={pending}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-turquoise px-8 text-sm font-bold text-navy-900 transition hover:bg-turquoise-light disabled:opacity-60"
        >
          {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          {pending ? "در حال ذخیره..." : "ذخیره تغییرات"}
        </button>
        <button
          type="button"
          onClick={onDone}
          disabled={pending}
          className="inline-flex min-h-11 items-center justify-center rounded-full border border-navy px-6 text-sm font-bold text-plum transition hover:text-cream disabled:opacity-60"
        >
          انصراف
        </button>
      </div>
    </form>
  );
}

export default function ProfilePanel({ profile }: { profile: AthleteProfile }) {
  const [editing, setEditing] = useState(false);

  if (editing) {
    return (
      <div className="rounded-2xl bg-navy-900/60 p-4 sm:p-5">
        <h3 className="mb-4 flex items-center gap-2 text-base font-bold text-cream">
          <Pencil className="h-4 w-4 text-turquoise" aria-hidden />
          ویرایش اطلاعات شخصی
        </h3>
        <ProfileForm profile={profile} onDone={() => setEditing(false)} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-base font-bold text-cream">
          <UserRound className="h-5 w-5 text-turquoise" aria-hidden />
          اطلاعات شخصی
        </h3>
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-turquoise/40 px-5 text-sm font-bold text-turquoise-light transition hover:bg-turquoise/10"
        >
          <Pencil className="h-4 w-4" aria-hidden />
          ویرایش اطلاعات
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {FIELDS.map(({ key, label, ltr }) => (
          <div key={key} className="rounded-2xl border border-navy bg-navy-900/60 p-3.5">
            <p className="text-xs text-plum/70">{label}</p>
            <p
              className={`mt-1 break-anywhere text-sm font-semibold text-cream ${ltr ? "text-left" : ""}`}
              dir={ltr ? "ltr" : undefined}
            >
              {profile[key] || <span className="text-plum/50">-</span>}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
