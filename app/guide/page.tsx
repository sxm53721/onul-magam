"use client";

import Link from "next/link";
import { LEGAL } from "@/lib/legal";

// 점주 안내문 — 화면에서는 읽기 좋은 글로, 인쇄하면 A4 한 장으로 나온다.
// 운영자가 가게 방문 때 출력해 드리거나, 사장님이 휴대폰으로 열어 본다(내 가게 탭에도 링크).
// 앱 동작이 바뀌면 이 문서도 함께 고친다.

const host = LEGAL.siteUrl.replace(/^https?:\/\//, "");

export default function OwnerGuidePage() {
  return (
    <main className="px-4 pt-6 pb-6 print:mx-auto print:w-[210mm] print:px-[16mm] print:pt-[12mm] print:pb-0 print:text-[13px]">
      <div className="print-hide mb-3 flex justify-end">
        <button onClick={() => window.print()} className="h-10 rounded-xl bg-ink px-4 text-[14px] font-semibold text-paper">
          인쇄 · PDF 저장
        </button>
      </div>

      <header className="flex items-center gap-3 border-b-4 border-deal pb-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icons/magam-v2-apple-180.png" alt="" width={52} height={52} className="rounded-xl print:h-[44px] print:w-[44px]" />
        <div>
          <p className="text-[12px] font-semibold text-deal">사장님용 안내</p>
          <h1 className="text-[24px] leading-tight font-extrabold print:text-[26px]">마감할인 시작하기</h1>
        </div>
        <p className="ml-auto self-end text-[13px] font-bold text-deal">{host}</p>
      </header>

      <p className="mt-3 leading-relaxed">
        <b>마감할인</b>은 마감 전에 남은 상품을 할인 가격으로 올리면, <b>사장님 가게를 찜한 동네 손님에게 바로 알림</b>이 가는 앱입니다. 손님은
        알림을 보고 <b>매장에 와서 직접 구매</b>합니다. 앱에서 예약이나 결제는 하지 않습니다.
      </p>

      <G n="1" title="처음 한 번: 가게 등록">
        <ol className="list-decimal space-y-0.5 pl-5">
          <li>
            휴대폰에서 <b>{host}</b> 를 열고 <b>홈 화면에 추가</b>합니다. (아이폰: 사파리 공유 버튼 → 홈 화면에 추가 · 안드로이드: 크롬 ⋮ → 앱 설치)
          </li>
          <li>
            아래 <b>내 가게</b> 탭 → <b>카카오로 계속하기</b>
          </li>
          <li>상호·업종·동네를 고르고, 주소는 <b>주소 검색</b>으로 찾습니다. 전화번호는 숫자만, 영업시간은 칸을 눌러 <b>돌리는 다이얼</b>로 고릅니다.</li>
          <li>
            <b>가게 등록 신청</b> → 운영자가 확인 후 승인하면 알림이 옵니다. (&lsquo;승인되면 알림 받기&rsquo;를 켜 두세요)
          </li>
        </ol>
      </G>

      <G n="2" title="매일: 마감할인 올리기 (30초)">
        <ol className="list-decimal space-y-0.5 pl-5">
          <li>
            내 가게 탭 → <b>여기를 눌러서 남은 상품 사진 찍기</b>
          </li>
          <li>상품명, 정가, 할인가, 수량, 마감 시각을 적습니다.</li>
          <li>
            &lsquo;소비기한이 남은 상품이며 판매 책임은 가게에 있음&rsquo;을 확인하고 <b>마감할인 올리기</b>
          </li>
        </ol>
        <p className="mt-1.5 text-muted">→ 올리는 순간 가게를 찜한 손님에게 알림이 갑니다. 판매 마감은 가게 문 닫는 시각을 넘길 수 없어요(손님이 문 닫은 뒤 도착하지 않도록).</p>
      </G>

      <G n="3" title="다 팔리면 · 정보가 바뀌면">
        <p>
          내 가게 탭의 오늘 올린 할인에서 <b>품절 처리</b>를 눌러 주세요. 손님 화면에서 바로 사라집니다. 마감 시각이 지나면 따로 누르지 않아도
          자동으로 사라집니다.
        </p>
        <p className="mt-1.5">
          상호·업종·동네·영업시간·주소·전화번호가 바뀌면 내 가게 탭의 <b>가게 정보 수정</b>에서 직접 고쳐 주세요. 상호·업종·동네를 바꾸면 운영자에게 알림이 가요. 손님 화면에 &lsquo;OO시에 문 닫음&rsquo;으로 보입니다.
        </p>
      </G>

      <G n="4" title="꼭 지켜 주세요">
        <ul className="list-disc space-y-0.5 pl-5">
          <li>
            <b>소비기한이 남은 상품</b>만 올려 주세요. 판매 책임은 가게에 있습니다.
          </li>
          <li>
            할인가는 <b>정가보다 낮게</b> (앱이 확인합니다). 사진은 <b>실제 상품</b>으로 찍어 주세요.
          </li>
          <li>손님이 왔을 때 상품이 없으면 실망합니다. 다 팔렸으면 바로 품절 처리해 주세요.</li>
        </ul>
      </G>

      <G n="5" title="손님을 늘리는 방법">
        <ul className="list-disc space-y-0.5 pl-5">
          <li>
            계산대에 <b>가게 QR 포스터</b>를 붙여 두세요. 손님이 찍으면 사장님 가게 화면이 열려 바로 찜할 수 있습니다.
          </li>
          <li>
            <b>매일 비슷한 시각</b>에 올리면 손님이 그 시간을 기다립니다.
          </li>
          <li>찜한 손님이 많을수록 알림이 많이 갑니다. 단골에게 &ldquo;찜해 두시면 마감 할인 알려 드려요&rdquo;라고 권해 주세요.</li>
        </ul>
      </G>

      <div className="mt-4 rounded-xl bg-card p-3 print:border print:border-line">
        <p className="font-bold">문의</p>
        <p className="mt-0.5">
          운영 {LEGAL.operator} · <a href={`mailto:${LEGAL.email}`} className="underline">{LEGAL.email}</a>
          {LEGAL.phone && <> · {LEGAL.phone}</>}
        </p>
      </div>

      <p className="print-hide mt-4 text-center text-[13px]">
        <Link href="/owner" className="font-semibold text-leaf underline">
          내 가게 탭으로 가기
        </Link>
      </p>
    </main>
  );
}

function G({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <section className="mt-4 print:mt-4 print:break-inside-avoid">
      <h2 className="mb-1.5 flex items-center gap-2 text-[16px] font-extrabold print:text-[16px]">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-deal text-[13px] text-white">{n}</span>
        {title}
      </h2>
      <div className="leading-relaxed">{children}</div>
    </section>
  );
}
