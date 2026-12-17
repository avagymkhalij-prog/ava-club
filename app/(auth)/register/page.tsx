import AuthForm from "../login/AuthForm";

// Fully static — renders instantly, CDN-cached, zero blocking server work.
export const dynamic = "force-static";

export const metadata = {
  title: "ثبت‌نام | باشگاه آوا",
};

export default function RegisterPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-navy-900 px-4 py-12">
      <AuthForm initialTab="register" />
    </main>
  );
}
