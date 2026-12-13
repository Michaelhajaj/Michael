import type { Metadata, Viewport } from "next";
import { Frank_Ruhl_Libre, Heebo } from "next/font/google";
import Analytics from "@/components/Analytics";
import { SITE_NAME, SITE_URL } from "@/lib/config";
import "./globals.css";

const heebo = Heebo({ subsets: ["hebrew", "latin"], variable: "--font-heebo", display: "swap" });
const frank = Frank_Ruhl_Libre({ subsets: ["hebrew", "latin"], variable: "--font-frank", weight: ["500", "700", "900"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${SITE_NAME} — עוזרים למשפחה צעירה להגיע לבית משלה`, template: `%s | ${SITE_NAME}` },
  description: "גיוס המונים למשפחה צעירה בישראל להשלמת ההון העצמי לרכישת דירה. שקוף, מאובטח ואנונימי.",
  openGraph: { type: "website", locale: "he_IL", siteName: SITE_NAME, url: SITE_URL },
  alternates: { canonical: "/" },
};
export const viewport: Viewport = { themeColor: "#0e2447", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="he" dir="rtl" className={`${heebo.variable} ${frank.variable}`}>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
