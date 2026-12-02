"use client";

import { useEffect, useRef, useState } from "react";

// A4 한 장짜리 인쇄물(포스터·안내문)을 휴대폰 화면에서는 폭에 맞게 줄여 보여 주고,
// 인쇄할 때는 실제 A4 크기로 나오게 한다. 인쇄 시 아래 탭·푸터는 globals.css 의 @media print 가 숨긴다.

export default function PrintSheet({ children, title }: { children: React.ReactNode; title: string }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.45);

  useEffect(() => {
    const fit = () => {
      const w = wrap.current?.clientWidth ?? 360;
      setScale(Math.min(1, w / 794)); // 210mm ≈ 794px
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  return (
    <main className="px-4 pt-6 pb-6 print:p-0">
      <div className="print-hide mb-4 flex items-center justify-between gap-2">
        <h1 className="text-[20px] font-extrabold">{title}</h1>
        <button onClick={() => window.print()} className="h-10 shrink-0 rounded-xl bg-ink px-4 text-[14px] font-semibold text-paper">
          인쇄 · PDF 저장
        </button>
      </div>
      <p className="print-hide mb-3 text-[12px] text-muted">
        PC에서 인쇄하면 가장 깔끔해요. 인쇄 창에서 용지 <b>A4</b>, 배율 <b>100%(기본)</b>, &lsquo;배경 그래픽&rsquo; <b>켜기</b>를 확인하세요.
      </p>
      <div ref={wrap} className="print:!h-auto" style={{ height: 1123 * scale }}>
        <div className="sheet-scale" style={{ transform: `scale(${scale})`, transformOrigin: "top left" }}>
          <div className="a4-sheet">{children}</div>
        </div>
      </div>
    </main>
  );
}
