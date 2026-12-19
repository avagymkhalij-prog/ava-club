// Slim club announcement banner, rendered on / and /dashboard when active.
// Data comes from D1 (getActiveAnnouncement) with a safe empty fallback —
// if the table is missing or unreachable, this renders nothing.
import { Megaphone, X } from "lucide-react";

export default function AnnouncementBanner({
  text,
}: {
  text: string | null | undefined;
}) {
  if (!text?.trim()) return null;

  return (
    <div
      className="border-b border-turquoise/25 bg-turquoise/10"
      role="status"
      aria-label="اعلان باشگاه"
    >
      <div className="container-site flex items-start justify-between gap-3 py-2.5">
        <p className="flex min-w-0 items-start gap-2 text-sm font-medium leading-6 text-turquoise-light">
          <Megaphone className="mt-1 h-4 w-4 shrink-0" aria-hidden />
          <span className="break-anywhere">{text}</span>
        </p>
        <span className="mt-1 shrink-0 text-plum/40" aria-hidden>
          <X className="h-4 w-4" />
        </span>
      </div>
    </div>
  );
}
