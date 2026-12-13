import type { Metadata, Viewport } from "next";
import BottomNav from "@/components/BottomNav";
import LegalFooter from "@/components/LegalFooter";
import RegisterSW from "@/components/RegisterSW";
import "./globals.css";

export const metadata: Metadata = {
  title: "마감할인 — 영종도 동네 가게",
  description: "영종도 동네 회·초밥, 과일, 채소, 빵, 떡, 밥집의 오늘 마감할인을 알림으로 받아보세요.",
  appleWebApp: { capable: true, title: "마감할인", statusBarStyle: "default" },
  icons: {
    icon: [
      { url: "/icons/magam-v2-48.png", sizes: "48x48", type: "image/png" },
      { url: "/icons/magam-v2-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: "/icons/magam-v2-apple-180.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#faf6ef",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <head>
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body className="min-h-dvh">
        <div className="app-shell mx-auto max-w-md min-h-dvh safe-bottom">
          {children}
          <LegalFooter />
        </div>
        <BottomNav />
        <RegisterSW />
      </body>
    </html>
  );
}
