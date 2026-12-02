"use client";

import { useEffect, useRef, useState } from "react";

// 카카오 우편번호 서비스 — 무료, 키 없음. https://postcode.map.kakao.com/guide
// 2026-12: t1.daumcdn.net 종료 → t1.kakaocdn.net 으로 변경 (kakao-postcode-QnA #1562, 경로·API 동일)
// 홈 화면 앱(standalone)에서는 새 창이 막힐 수 있어 팝업 대신 화면 위 레이어에 '끼워 넣기(embed)' 방식으로 띄운다.
// 검색어는 카카오 서버로 전송된다(개인정보처리방침 제2조에 안내).

const SCRIPT_SRC = "https://t1.kakaocdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js";

export interface PickedAddress {
  /** 도로명 주소 (예: 인천 중구 하늘중앙로 123) */
  road: string;
  /** 지번 주소 (참고용) */
  jibun: string;
  /** 법정동 이름 (예: 중산동) */
  dong: string;
  /** 건물 이름 (있으면) */
  building: string;
}

interface DaumPostcodeData {
  roadAddress: string;
  jibunAddress: string;
  autoJibunAddress: string;
  bname: string;
  buildingName: string;
}
type PostcodeCtor = new (o: { oncomplete: (d: DaumPostcodeData) => void; width: string; height: string }) => { embed: (el: HTMLElement) => void };
declare global {
  interface Window {
    daum?: { Postcode?: PostcodeCtor };
    kakao?: { Postcode?: PostcodeCtor };
  }
}
/** 지금은 daum.Postcode. 앞으로 kakao.Postcode 로 바뀌어도 동작하게 둘 다 본다 */
const getPostcode = (): PostcodeCtor | undefined => (typeof window === "undefined" ? undefined : (window.daum?.Postcode ?? window.kakao?.Postcode));

let loading: Promise<void> | null = null;
function loadScript(): Promise<void> {
  if (getPostcode()) return Promise.resolve();
  loading ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = SCRIPT_SRC;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      loading = null;
      reject(new Error("주소 검색을 불러오지 못했어요"));
    };
    document.head.appendChild(s);
  });
  return loading;
}

export default function AddressSearch({ onPick, onClose }: { onPick: (a: PickedAddress) => void; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    loadScript()
      .then(() => {
        const Postcode = getPostcode();
        if (!alive || !box.current) return;
        if (!Postcode) throw new Error("주소 검색을 불러오지 못했어요");
        new Postcode({
          width: "100%",
          height: "100%",
          oncomplete: (d) =>
            onPick({
              road: d.roadAddress || d.autoJibunAddress || d.jibunAddress,
              jibun: d.jibunAddress || d.autoJibunAddress,
              dong: d.bname,
              building: d.buildingName,
            }),
        }).embed(box.current);
      })
      .catch((e) => alive && setError(e instanceof Error ? e.message : String(e)));
    return () => {
      alive = false;
    };
  }, [onPick]);

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-paper" role="dialog" aria-modal="true" aria-label="주소 검색">
      <div className="flex items-center justify-between border-b border-line px-4 py-3 pt-[calc(env(safe-area-inset-top)+12px)]">
        <p className="text-[16px] font-bold">주소 검색</p>
        <button type="button" onClick={onClose} className="rounded-lg border border-line bg-card px-3 py-1.5 text-[13px]">
          닫기
        </button>
      </div>
      <p className="px-4 py-2 text-[12px] text-muted">도로명·건물 이름·동 이름으로 찾을 수 있어요. 예) 하늘중앙로, 운서동 2848</p>
      {error ? (
        <div className="m-4 rounded-2xl border border-line bg-card p-4 text-[14px]">
          <p className="font-semibold">{error}</p>
          <p className="mt-1 text-[13px] text-muted">인터넷 연결을 확인하거나, 닫고 주소를 직접 입력해 주세요.</p>
        </div>
      ) : (
        <div ref={box} className="min-h-0 flex-1" />
      )}
    </div>
  );
}
