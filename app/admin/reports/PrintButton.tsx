"use client";

import { Printer } from "lucide-react";

export default function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-turquoise px-5 text-sm font-bold text-navy-900 transition hover:bg-turquoise-light print:hidden"
    >
      <Printer className="h-4 w-4" aria-hidden />
      چاپ گزارش
    </button>
  );
}
