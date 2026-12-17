// Site navigation model — single source of truth for header & footer.
// Anchor links point at the homepage sections; homepage renders them all.
// گالری & تماس sections don't exist as anchors — they live in the footer, so
// they link there directly to avoid dead in-page jumps.
export const NAV_LINKS = [
  { href: "/#classes", label: "کلاس‌ها" },
  { href: "/#trainers", label: "مربیان" },
  { href: "/#schedule", label: "برنامه هفتگی" },
  { href: "/#pricing", label: "تعرفه‌ها" },
  { href: "/#testimonials", label: "نظرات" },
] as const;
