"use client";

import PrintSheet from "@/components/PrintSheet";
import QrPoster from "@/components/QrPoster";
import { LEGAL } from "@/lib/legal";

// 공용 QR 포스터 — 아파트 게시판·동네 카페 등에 붙인다. 찍으면 앱 첫 화면(오늘 마감 피드)이 열린다.
export default function PublicPosterPage() {
  return (
    <PrintSheet title="QR 포스터 · 공용">
      <QrPoster url={LEGAL.siteUrl} />
    </PrintSheet>
  );
}
