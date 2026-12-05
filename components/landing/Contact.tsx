// Contact section: info card + working message form (Server Action).
"use client";

import { useRef, useTransition } from "react";
import { toast } from "sonner";
import { submitContactForm } from "@/app/actions";
import { Phone, MapPin, Clock, AtSign, Send, MessageCircle } from "lucide-react";
import { CONTACT } from "@/lib/content";
import SectionHeading from "./SectionHeading";

const SOCIALS = [
  { href: CONTACT.instagram, label: "اینستاگرام", icon: AtSign },
  { href: CONTACT.telegram, label: "تلگرام", icon: Send },
  { href: CONTACT.whatsapp, label: "واتس‌اپ", icon: MessageCircle },
];

export default function Contact() {
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const result = await submitContactForm(formData);
      if (result?.success) {
        toast.success(result.message);
        formRef.current?.reset();
      } else {
        toast.error(result?.error ?? "خطا در ارسال پیام");
      }
    });
  }

  return (
    <section
      id="contact"
      className="bg-navy-900/50 py-20"
      aria-labelledby="contact-title"
    >
      <div className="container-site">
        <SectionHeading
          badge="تماس با ما"
          title="منتظر شما هستیم"
          subtitle="برای مشاوره رایگان و بازدید از باشگاه، با ما در تماس باشید."
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Info card */}
          <div className="rounded-3xl border border-navy-800 bg-navy-800 p-8 shadow-soft">
            <ul className="space-y-6">
              <li className="flex items-start gap-4">
                <span className="rounded-2xl bg-turquoise/15 p-3 text-turquoise-light">
                  <Phone className="h-5 w-5" aria-hidden />
                </span>
                <div>
                  <p className="text-sm font-bold text-cream">تلفن تماس</p>
                  <p className="mt-1 text-sm text-plum" dir="ltr" style={{ textAlign: "right" }}>
                    {CONTACT.phone} | {CONTACT.mobile}
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-4">
                <span className="rounded-2xl bg-turquoise/15 p-3 text-turquoise-light">
                  <MapPin className="h-5 w-5" aria-hidden />
                </span>
                <div>
                  <p className="text-sm font-bold text-cream">آدرس</p>
                  <p className="mt-1 text-sm text-plum">{CONTACT.address}</p>
                </div>
              </li>
              <li className="flex items-start gap-4">
                <span className="rounded-2xl bg-turquoise/15 p-3 text-turquoise-light">
                  <Clock className="h-5 w-5" aria-hidden />
                </span>
                <div>
                  <p className="text-sm font-bold text-cream">ساعات کاری</p>
                  <p className="mt-1 text-sm text-plum">{CONTACT.hours}</p>
                </div>
              </li>
            </ul>

            {/* Social links */}
            <div className="mt-8 flex gap-3 border-t border-navy pt-6">
              {SOCIALS.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.label}
                  className="rounded-full bg-turquoise/15 p-3 text-turquoise-light transition hover:bg-turquoise hover:text-navy-900"
                >
                  <s.icon className="h-5 w-5" />
                </a>
              ))}
            </div>
          </div>

          {/* Message form */}
          <form
            ref={formRef}
            onSubmit={handleSubmit}
            className="flex min-h-[320px] flex-col justify-between rounded-3xl border border-navy-800 bg-navy-800 p-8 shadow-soft"
          >
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-cream">ارسال پیام</h3>

              <label className="block text-sm">
                <span className="mb-1 block text-plum">نام شما *</span>
                <input
                  name="name"
                  required
                  className="w-full rounded-xl border border-navy bg-navy-900 px-3 py-2 text-cream outline-none transition focus:border-turquoise"
                  placeholder="نام و نام خانوادگی"
                />
              </label>

              <label className="block text-sm">
                <span className="mb-1 block text-plum">شماره موبایل *</span>
                <input
                  name="phone"
                  dir="ltr"
                  inputMode="tel"
                  required
                  className="w-full rounded-xl border border-navy bg-navy-900 px-3 py-2 text-right text-cream outline-none transition focus:border-turquoise"
                  placeholder="09121234567"
                />
              </label>

              <label className="block text-sm">
                <span className="mb-1 block text-plum">پیام شما *</span>
                <textarea
                  name="message"
                  required
                  rows={4}
                  className="w-full resize-none rounded-xl border border-navy bg-navy-900 px-3 py-2 text-cream outline-none transition focus:border-turquoise"
                  placeholder="سوال یا درخواست خود را بنویسید..."
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={pending}
              className="mt-6 w-full rounded-full bg-turquoise py-3 text-sm font-bold text-navy-900 transition hover:bg-turquoise-light disabled:opacity-50"
            >
              {pending ? "در حال ارسال..." : "ارسال پیام"}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
