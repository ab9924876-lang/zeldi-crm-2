import type { Metadata, Viewport } from "next";
import "@fontsource/assistant/300.css";
import "@fontsource/assistant/400.css";
import "@fontsource/assistant/600.css";
import "@fontsource/assistant/700.css";
import "@fontsource/rubik/700.css";
import "@fontsource/rubik/800.css";
import "./globals.css";
import { ThinHandFilter } from "@/components/brand";

export const metadata: Metadata = {
  title: { default: "זלדי CRM", template: "%s · זלדי" },
  description: "זלדי – ככה עושים שמח",
  appleWebApp: { capable: true, title: "זלדי", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#4D2A7C",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="he" dir="rtl">
      <body>
        <ThinHandFilter />
        {children}
      </body>
    </html>
  );
}
