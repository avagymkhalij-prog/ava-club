import AuthForm from "./AuthForm";

export const metadata = {
  title: "ورود | باشگاه آوا",
};

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-navy-900 px-4 py-12">
      <AuthForm initialTab="login" />
    </main>
  );
}
