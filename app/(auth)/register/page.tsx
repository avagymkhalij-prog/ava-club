import type { Metadata } from "next";
import AuthForm from "../login/AuthForm";

export const metadata: Metadata = {
  title: "ثبت‌نام",
};

// /register reuses the tabbed AuthForm with the register tab preselected
// via the shared component's internal state defaulting to register when
// the ?tab=register param is present — simplest is to render the same form;
// the tab UI lets athletes switch instantly.
export default function RegisterPage() {
  return (
    <div className="flex min-h-[calc(100vh-8rem)] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <AuthForm initialTab="register" />
      </div>
    </div>
  );
}
