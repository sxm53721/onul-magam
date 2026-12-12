import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "마감할인 — 영종도 동네 가게",
    short_name: "마감할인",
    description: "동네 가게의 오늘 마감할인을 알림으로 받아보세요.",
    start_url: "/",
    display: "standalone",
    background_color: "#faf6ef",
    theme_color: "#faf6ef",
    lang: "ko",
    // 아이콘 원본: 정훈 님 디자인 (확성기 + D/C, 2026-11-30). 파일명을 바꿔 예전 아이콘 캐시를 피한다
    icons: [
      { src: "/icons/magam-v2-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/magam-v2-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      // 안드로이드가 동그라미·물방울 모양으로 잘라도 그림이 안 잘리게 80% 크기로 줄인 판
      { src: "/icons/magam-v2-maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icons/magam-v2-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
