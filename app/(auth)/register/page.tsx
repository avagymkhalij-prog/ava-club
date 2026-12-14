import AuthForm from "../login/AuthForm";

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
