import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "جوائز شغوف | صوّتوا لشغفنا",
  description: "12 يوماً من النشر والاستمرارية. اختاروا منشورات شغوف المفضلة.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ar" dir="rtl"><body>{children}</body></html>;
}
