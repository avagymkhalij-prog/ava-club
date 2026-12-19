import type { MetadataRoute } from "next";

// Lightweight PWA manifest — lets athletes add avagymkhalij.ir to their phone
// home screen like an app (RTL Persian names, dark navy / turquoise theme).
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "باشگاه آوا",
    short_name: "آوا",
    description:
      "باشگاه بانوان آوا — رزرو کلاس، برنامه هفتگی و مدیریت شهریه آنلاین",
    lang: "fa",
    dir: "rtl",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#061020",
    theme_color: "#061020",
    icons: [
      {
        src: "/icons/icon-512.jpg",
        sizes: "512x512",
        type: "image/jpeg",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.jpg",
        sizes: "192x192",
        type: "image/jpeg",
        purpose: "maskable",
      },
    ],
  };
}
