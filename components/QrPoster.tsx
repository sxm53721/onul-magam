"use client";

import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { LEGAL } from "@/lib/legal";

// A4(794×1123px) QR 포스터. 가게 포스터는 손님이 찍으면 그 가게 화면이 열려 바로 찜할 수 있다.
// 공용 포스터(store 없음)는 앱 첫 화면으로 간다.

const RED = "#E34B2E";
const INK = "#1f2a24";

export default function QrPoster({ url, store }: { url: string; store?: { name: string; sub: string } }) {
  const [svg, setSvg] = useState("");
  useEffect(() => {
    QRCode.toString(url, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: INK, light: "#ffffff" } }).then(setSvg);
  }, [url]);
  const host = LEGAL.siteUrl.replace(/^https?:\/\//, "");

  return (
    <div style={{ width: 794, height: 1123, display: "flex", flexDirection: "column", fontFamily: "var(--font-sans)", color: INK }}>
      {/* 머리 띠 */}
      <div style={{ background: RED, color: "#fff", padding: "36px 56px 32px", display: "flex", alignItems: "center", gap: 28 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icons/magam-v2-apple-180.png" alt="" width={112} height={112} style={{ borderRadius: 26, border: "4px solid #fff" }} />
        <div>
          <div style={{ fontSize: 64, fontWeight: 900, letterSpacing: -2, lineHeight: 1 }}>마감할인</div>
          <div style={{ fontSize: 26, fontWeight: 600, marginTop: 12, opacity: 0.95 }}>동네 가게 마감 할인, 알림으로 먼저 받으세요</div>
        </div>
      </div>

      {/* 가게 이름 / 공용 문구 */}
      <div style={{ padding: "34px 56px 0", textAlign: "center" }}>
        {store ? (
          <>
            <div style={{ fontSize: 24, color: "#6b6f69", fontWeight: 600 }}>{store.sub}</div>
            <div style={{ fontSize: store.name.length > 10 ? 58 : 72, fontWeight: 900, letterSpacing: -2, lineHeight: 1.15, marginTop: 6 }}>{store.name}</div>
            <div style={{ fontSize: 30, fontWeight: 700, marginTop: 22, lineHeight: 1.45 }}>
              이 가게를 <span style={{ color: RED }}>찜</span>하면
              <br />
              마감 할인이 올라올 때 <span style={{ color: RED }}>알림</span>이 와요
            </div>
          </>
        ) : (
          <div style={{ fontSize: 40, fontWeight: 800, lineHeight: 1.4, letterSpacing: -1 }}>
            영종도 동네 가게의
            <br />
            <span style={{ color: RED }}>오늘 마감 할인</span>을 한눈에
          </div>
        )}
      </div>

      {/* QR */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <div style={{ padding: 20, border: `6px solid ${INK}`, borderRadius: 28, background: "#fff" }}>
          <div style={{ width: 270, height: 270 }} dangerouslySetInnerHTML={{ __html: svg }} />
        </div>
        <div style={{ fontSize: 26, fontWeight: 700, marginTop: 18 }}>📷 휴대폰 카메라로 찍어 보세요</div>
      </div>

      {/* 3단계 */}
      <div style={{ display: "flex", gap: 16, padding: "0 56px" }}>
        {[
          ["1", "QR 찍기", "앱 설치 없이 바로 열려요"],
          store ? ["2", "♡ 찜하기", "이 가게를 찜해 두세요"] : ["2", "♡ 가게 찜하기", "자주 가는 가게를 찜"],
          ["3", "🔔 알림 켜기", "아이폰은 '홈 화면에 추가' 후"],
        ].map(([n, t, d]) => (
          <div key={n} style={{ flex: 1, background: "#faf6ef", borderRadius: 20, padding: "16px 16px", textAlign: "center" }}>
            <div style={{ width: 40, height: 40, borderRadius: 20, background: RED, color: "#fff", fontWeight: 900, fontSize: 22, lineHeight: "40px", margin: "0 auto" }}>{n}</div>
            <div style={{ fontSize: 24, fontWeight: 800, marginTop: 10 }}>{t}</div>
            <div style={{ fontSize: 16, color: "#6b6f69", marginTop: 4 }}>{d}</div>
          </div>
        ))}
      </div>

      {/* 바닥 */}
      <div style={{ padding: "22px 56px 34px", display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
        <div style={{ fontSize: 17, color: "#6b6f69", lineHeight: 1.5 }}>
          예약·결제 없이 매장에서 바로 구매하세요.
          <br />할인 상품은 수량이 적어 일찍 마감될 수 있어요.
        </div>
        <div style={{ fontSize: 26, fontWeight: 900, color: RED }}>{host}</div>
      </div>
    </div>
  );
}
