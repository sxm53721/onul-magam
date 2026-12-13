"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import DealCard from "@/components/DealCard";
import { LEGAL } from "@/lib/legal";
import TimeField from "@/components/WheelTimePicker";
import AddressSearch, { type PickedAddress } from "@/components/AddressSearch";
import KakaoButton from "@/components/KakaoButton";
import { ErrorBox, Loading } from "@/components/States";
import {
  countPendingStores,
  createDeal,
  isAdmin,
  fetchLastDeal,
  fetchMyStore,
  fetchStoreDealsToday,
  isLive,
  markSoldOut,
  notifyAdminsNewStore,
  notifyFavorites,
  registerStore,
  updateMyStore,
  notifyAdminsStoreChanged,
  PREV_NAME_DAYS,
  uploadPhoto,
  type StoreInput,
} from "@/lib/api";
import { signOut, useAuth } from "@/lib/auth";
import { discountRate, formatHours, formatPhone, hhmm, isValidPhone, minutesUntilClose, onlyDigits, won } from "@/lib/format";
import { enablePush, getPushState, type PushState } from "@/lib/push";
import { supabaseConfigured } from "@/lib/supabase";
import { AREAS, CATEGORIES, categoryOf, type Deal, type Store } from "@/lib/types";

// 내 가게 탭 (점주 화면, 화면 안 호칭은 "사장님")
//  카카오 로그인 → 가게 없음 → 가게 등록 / 승인 대기 → 안내 / 승인됨 → 30초 게시 폼 + 오늘 올린 할인

export default function OwnerPage() {
  const [store, setStore] = useState<Store | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const auth = useAuth();

  const load = useCallback(async () => {
    if (!supabaseConfigured) {
      setError("Supabase 환경변수가 설정되지 않았어요.");
      return;
    }
    setError(null);
    try {
      setStore(await fetchMyStore());
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, []);

  const [pending, setPending] = useState<number | null>(null); // 운영자일 때만 숫자

  useEffect(() => {
    load();
    // 운영자라면 승인 대기 수를 보여 준다
    isAdmin()
      .then((ok) => (ok ? countPendingStores().then(setPending) : null))
      .catch(() => {});
    // 앱으로 돌아오면 다시 확인 (승인 알림을 받고 들어온 경우 등)
    const onVisible = () => document.visibilityState === "visible" && load();
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [load]);

  return (
    <main className="px-4 pt-6">
      <div className="flex items-center justify-between">
        <p className="text-[13px] font-semibold text-leaf">
          사장님
          <Link href="/guide" className="ml-2 font-normal text-muted underline">
            사용 안내
          </Link>
        </p>
        {pending !== null && (
          <Link href="/admin" className="flex items-center gap-1.5 rounded-full border border-ink bg-card px-3 py-1 text-[12px] font-semibold">
            운영자 화면
            {pending > 0 && <span className="rounded-full bg-deal px-1.5 text-[11px] text-white">승인 대기 {pending}</span>}
          </Link>
        )}
      </div>
      {!error && store !== undefined && auth && <AccountBar anonymous={auth.isAnonymous} nickname={auth.nickname} hasStore={store !== null} />}
      {error ? (
        <>
          <h1 className="text-[24px] font-extrabold">사장님 화면</h1>
          <ErrorBox message={error} onRetry={load} />
        </>
      ) : store === undefined ? (
        <Loading />
      ) : store === null ? (
        auth === null ? (
          <Loading />
        ) : auth.isAnonymous ? (
          <KakaoGate />
        ) : (
          <RegisterStore onDone={setStore} />
        )
      ) : editing ? (
        <EditStore
          store={store}
          onDone={(s) => {
            setStore(s);
            setEditing(false);
          }}
          onCancel={() => setEditing(false)}
        />
      ) : store.status !== "approved" ? (
        <PendingStore store={store} onRefresh={load} onEdit={() => setEditing(true)} />
      ) : (
        <PostDeal store={store} onEdit={() => setEditing(true)} />
      )}
    </main>
  );
}

/* ───────── 0. 로그인 ───────── */

/** 가게가 없는 임시 계정: 카카오 로그인부터 */
function KakaoGate() {
  return (
    <>
      <h1 className="text-[24px] font-extrabold">가게 등록하기</h1>
      <div className="mt-4 rounded-2xl border border-line bg-card p-5">
        <p className="text-[15px] font-bold">먼저 카카오로 로그인해 주세요</p>
        <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
          카카오 계정에 가게를 연결해 두면, 휴대폰을 바꾸거나 앱을 다시 설치해도 가게와 올린 할인이 그대로 남아요. 이메일이나 전화번호는 받지 않아요.
        </p>
        <KakaoButton next="/owner" className="mt-4" />
      </div>
    </>
  );
}

/** 로그인 상태 표시줄 */
function AccountBar({ anonymous, nickname, hasStore }: { anonymous: boolean; nickname: string | null; hasStore: boolean }) {
  if (anonymous) {
    // 임시 계정인데 이미 가게가 있는 점주 (카카오 이전에 등록한 경우): 연결을 권한다
    if (!hasStore) return null;
    return (
      <div className="mt-3 mb-5 rounded-2xl border border-[#E8D27A] bg-[#FFF9D6] p-4">
        <p className="text-[14px] font-bold">가게를 카카오 계정에 연결해 주세요</p>
        <p className="mt-1 text-[12px] leading-relaxed text-muted">지금은 이 휴대폰에만 저장된 임시 계정이에요. 연결하면 휴대폰을 바꿔도 가게가 유지되고, 다른 기기에서도 같은 카카오로 들어올 수 있어요.</p>
        <KakaoButton next="/owner" label="카카오 계정 연결하기" className="mt-3" />
      </div>
    );
  }
  return (
    <p className="mt-2 flex items-center gap-2 text-[12px] text-muted">
      <span className="rounded bg-[#FEE500] px-1.5 py-0.5 text-[11px] font-semibold text-[#191919]">카카오</span>
      {nickname ? `${nickname} 님` : "로그인됨"}
      <button onClick={signOut} className="ml-auto underline">
        로그아웃
      </button>
    </p>
  );
}

/* ───────── 1. 가게 등록 ───────── */

function RegisterStore({ onDone }: { onDone: (s: Store) => void }) {
  const [f, setF] = useState<StoreInput>({
    name: "",
    category: "bakery",
    area: AREAS[0],
    address: "",
    phone: "",
    openTime: "",
    closeTime: "",
    landmark: "",
    businessNo: "",
  });
  // 주소 = 검색으로 고른 도로명 주소 + 직접 쓰는 상세 주소(층·호수)
  const [road, setRoad] = useState("");
  const [detail, setDetail] = useState("");
  const [manual, setManual] = useState(false); // 검색이 안 될 때 직접 입력
  const [searching, setSearching] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = <K extends keyof StoreInput>(k: K, v: StoreInput[K]) => setF((p) => ({ ...p, [k]: v }));

  const address = manual ? f.address.trim() : [road, detail.trim()].filter(Boolean).join(" ");
  const phoneOk = isValidPhone(f.phone);
  const hoursHalf = Boolean(f.openTime) !== Boolean(f.closeTime); // 하나만 고름
  const hoursText = formatHours(f.openTime, f.closeTime);
  const ok = f.name.trim() && address && phoneOk && !hoursHalf;

  const onPick = useCallback((a: PickedAddress) => {
    setRoad(a.building ? `${a.road} (${a.building})` : a.road);
    setSearching(false);
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!ok) return;
    setBusy(true);
    setError(null);
    try {
      const created = await registerStore({ ...f, name: f.name.trim(), address });
      notifyAdminsNewStore(created.id); // 운영자에게 '새 가게 승인 요청' 알림
      onDone(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setBusy(false);
    }
  }

  return (
    <>
      <h1 className="text-[24px] font-extrabold">가게 등록하기</h1>
      <p className="mt-1 text-[13px] text-muted">처음 한 번만 하면 돼요. 운영자 확인 후 할인을 올릴 수 있어요.</p>
      <Contact className="mt-0.5" />

      <form onSubmit={submit} className="mt-5 flex flex-col gap-4">
        <Field label="상호">
          <input value={f.name} onChange={(e) => set("name", e.target.value)} placeholder="예) 뱃터 동네빵집" maxLength={30} className={inputCls} />
        </Field>
        <Field label="업종">
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((c) => (
              <Chip key={c.id} on={f.category === c.id} onClick={() => set("category", c.id)}>
                {c.label}
              </Chip>
            ))}
          </div>
        </Field>
        <Field label="동네">
          <div className="flex flex-wrap gap-1.5">
            {AREAS.map((a) => (
              <Chip key={a} on={f.area === a} onClick={() => set("area", a)}>
                {a}
              </Chip>
            ))}
          </div>
        </Field>

        <Field label="주소">
          {manual ? (
            <input value={f.address} onChange={(e) => set("address", e.target.value)} placeholder="인천 중구 …" className={inputCls} />
          ) : (
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => setSearching(true)}
                className={`flex min-h-12 w-full items-center rounded-xl border px-3 py-2 text-left text-[15px] ${road ? "border-line bg-card" : "border-ink bg-card font-semibold"}`}
              >
                {road ? (
                  <span className="flex-1">{road}</span>
                ) : (
                  <span className="flex-1">🔍 주소 검색하기</span>
                )}
                {road && <span className="ml-2 shrink-0 text-[12px] text-leaf underline">다시 검색</span>}
              </button>
              {road && (
                <input value={detail} onChange={(e) => setDetail(e.target.value)} placeholder="상세 주소 (예: 1층 102호)" maxLength={40} className={inputCls} />
              )}
            </div>
          )}
          <button type="button" onClick={() => setManual((m) => !m)} className="mt-1.5 text-[12px] text-muted underline">
            {manual ? "주소 검색으로 입력하기" : "검색이 안 되면 직접 입력하기"}
          </button>
        </Field>

        <Field label="찾아오는 길 (선택)">
          <input
            value={f.landmark}
            onChange={(e) => set("landmark", e.target.value)}
            placeholder="예) 하늘도시 GS25 옆, 약국 건물 1층"
            maxLength={40}
            className={inputCls}
          />
        </Field>

        <Field label="가게 전화번호">
          <input
            value={formatPhone(f.phone)}
            onChange={(e) => set("phone", onlyDigits(e.target.value).slice(0, 12))}
            inputMode="numeric"
            autoComplete="tel"
            placeholder="숫자만 입력 (예: 0327461234)"
            className={inputCls}
          />
          {f.phone && !phoneOk && <p className="mt-1 text-[12px] text-deal">전화번호 자리 수를 확인해 주세요</p>}
        </Field>

        <Field label="영업시간 (선택)">
          <div className="flex items-center gap-2">
            <TimeField label="여는 시각" value={f.openTime} onChange={(v) => set("openTime", v)} />
            <span className="text-muted">~</span>
            <TimeField label="닫는 시각" value={f.closeTime} onChange={(v) => set("closeTime", v)} />
          </div>
          <p className={`mt-1 text-[12px] ${hoursHalf ? "text-deal" : "text-muted"}`}>
            {hoursHalf
              ? "여는 시각과 닫는 시각을 둘 다 골라 주세요"
              : hoursText
                ? `손님에게 '영업 ${hoursText}'로 보여요`
                : "새벽까지 하는 가게는 닫는 시각을 그대로 고르면 '다음날'로 표시돼요"}
          </p>
          {(f.openTime || f.closeTime) && (
            <button
              type="button"
              onClick={() => {
                set("openTime", "");
                set("closeTime", "");
              }}
              className="mt-1 text-[12px] text-muted underline"
            >
              영업시간 지우기
            </button>
          )}
        </Field>

        <Field label="사업자등록번호 (선택 · 손님에게 안 보여요)">
          <input
            value={formatBizNo(f.businessNo)}
            onChange={(e) => set("businessNo", onlyDigits(e.target.value).slice(0, 10))}
            inputMode="numeric"
            placeholder="숫자 10자리"
            className={inputCls}
          />
        </Field>
        {error && <ErrorBox message={error} />}
        <button disabled={!ok || busy} className="h-14 rounded-2xl bg-ink text-[16px] font-bold text-paper disabled:bg-line disabled:text-muted">
          {busy ? "등록 중…" : "가게 등록 신청"}
        </button>
      </form>

      {searching && <AddressSearch onPick={onPick} onClose={() => setSearching(false)} />}
    </>
  );
}

/** 가게 정보 수정: 상호·업종·동네·영업시간·주소·찾아오는 길·전화.
 *  상호·업종·동네가 바뀌면 저장 전 확인 창 → 저장 후 운영자에게 알림, 상호는 30일 동안 손님 화면에 '(전 ○○○)' */
function EditStore({ store, onDone, onCancel }: { store: Store; onDone: (s: Store) => void; onCancel: () => void }) {
  const [name, setName] = useState(store.name);
  const [category, setCategory] = useState(store.category);
  const [area, setArea] = useState(store.area);
  const [address, setAddress] = useState(store.address);
  const [detail, setDetail] = useState("");
  const [picked, setPicked] = useState(false); // 새로 검색해서 고름
  const [landmark, setLandmark] = useState(store.landmark ?? "");
  const [phone, setPhone] = useState(onlyDigits(store.phone));
  const [openTime, setOpenTime] = useState(store.openTime ?? "");
  const [closeTime, setCloseTime] = useState(store.closeTime ?? "");
  const [searching, setSearching] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const finalAddress = picked ? [address, detail.trim()].filter(Boolean).join(" ") : address.trim();
  const phoneOk = isValidPhone(phone);
  const hoursHalf = Boolean(openTime) !== Boolean(closeTime);
  const hoursText = formatHours(openTime, closeTime);
  const ok = name.trim() && finalAddress && phoneOk && !hoursHalf;

  // 손님 화면에 보이는 기본 정보 중 바뀌는 것 (확인 창·운영자 알림 대상)
  const changes = [
    name.trim() !== store.name && { label: "상호", from: store.name, to: name.trim() },
    category !== store.category && { label: "업종", from: categoryOf(store.category).label, to: categoryOf(category).label },
    area !== store.area && { label: "동네", from: store.area, to: area },
  ].filter(Boolean) as { label: string; from: string; to: string }[];

  const onPick = useCallback((a: PickedAddress) => {
    setAddress(a.building ? `${a.road} (${a.building})` : a.road);
    setDetail("");
    setPicked(true);
    setSearching(false);
  }, []);

  async function doSave() {
    setConfirming(false);
    setBusy(true);
    setError(null);
    try {
      const saved = await updateMyStore(store.id, { name, category, area, address: finalAddress, landmark, phone, openTime, closeTime });
      if (changes.length > 0) notifyAdminsStoreChanged(store.id); // 운영자에게 '가게 정보 변경' 알림
      onDone(saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setBusy(false);
    }
  }

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (!ok) return;
    if (changes.length > 0) setConfirming(true);
    else doSave();
  }

  const cat = categoryOf(category);
  const changedCls = "text-deal";

  return (
    <>
      <h1 className="text-[24px] font-extrabold">가게 정보 수정</h1>

      {/* 손님에게 보이는 기본 정보 — 나란히 (고치는 대로 바로 바뀜) */}
      <div className="mt-3 grid grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1fr)] divide-x divide-line rounded-2xl border border-line bg-card">
        <div className="min-w-0 px-3 py-2.5">
          <p className="text-[11px] font-semibold text-muted">상호</p>
          <p className={`truncate text-[19px] leading-tight font-extrabold ${name.trim() !== store.name ? changedCls : "text-ink"}`}>{name.trim() || "—"}</p>
        </div>
        <div className="min-w-0 px-3 py-2.5">
          <p className="text-[11px] font-semibold text-muted">업종</p>
          <p className={`flex items-center gap-1.5 truncate text-[16px] leading-tight font-bold ${category !== store.category ? changedCls : "text-ink"}`}>
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: cat.color }} aria-hidden />
            {cat.label}
          </p>
        </div>
        <div className="min-w-0 px-3 py-2.5">
          <p className="text-[11px] font-semibold text-muted">동네</p>
          <p className={`truncate text-[16px] leading-tight font-bold ${area !== store.area ? changedCls : "text-ink"}`}>{area}</p>
        </div>
      </div>
      <p className="mt-2 text-[12.5px] leading-relaxed text-muted">
        상호·업종·동네도 여기서 바로 바꿀 수 있어요. 바꾸면 운영자에게 알림이 가고, 상호를 바꾸면 {PREV_NAME_DAYS}일 동안 손님 화면에 &lsquo;(전 예전 상호)&rsquo;가 함께 보여요.
      </p>
      <Contact className="mt-1" />

      <form onSubmit={save} className="mt-5 flex flex-col gap-4">
        <Field label="상호">
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={30} className={inputCls} />
        </Field>
        <Field label="업종">
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((c) => (
              <Chip key={c.id} on={category === c.id} onClick={() => setCategory(c.id)}>
                {c.label}
              </Chip>
            ))}
          </div>
        </Field>
        <Field label="동네">
          <div className="flex flex-wrap gap-1.5">
            {AREAS.map((a) => (
              <Chip key={a} on={area === a} onClick={() => setArea(a)}>
                {a}
              </Chip>
            ))}
          </div>
        </Field>

        <Field label="영업시간">
          <div className="flex items-center gap-2">
            <TimeField label="여는 시각" value={openTime} onChange={setOpenTime} />
            <span className="text-muted">~</span>
            <TimeField label="닫는 시각" value={closeTime} onChange={setCloseTime} />
          </div>
          <p className={`mt-1 text-[12px] ${hoursHalf ? "text-deal" : "text-muted"}`}>
            {hoursHalf
              ? "여는 시각과 닫는 시각을 둘 다 골라 주세요"
              : hoursText
                ? `손님에게 '영업 ${hoursText}'로 보이고, 할인 판매 마감이 ${closeTime}을 넘지 않아요`
                : "영업시간을 넣으면 손님이 문 닫기 전에 오도록 안내돼요"}
          </p>
        </Field>

        <Field label="주소">
          <button
            type="button"
            onClick={() => setSearching(true)}
            className="flex min-h-12 w-full items-center rounded-xl border border-line bg-card px-3 py-2 text-left text-[15px]"
          >
            <span className="flex-1">{address || "🔍 주소 검색하기"}</span>
            <span className="ml-2 shrink-0 text-[12px] text-leaf underline">다시 검색</span>
          </button>
          {picked && (
            <input value={detail} onChange={(e) => setDetail(e.target.value)} placeholder="상세 주소 (예: 1층 102호)" maxLength={40} className={`${inputCls} mt-2`} />
          )}
        </Field>

        <Field label="찾아오는 길 (선택)">
          <input value={landmark} onChange={(e) => setLandmark(e.target.value)} placeholder="예) GS25 옆" maxLength={40} className={inputCls} />
        </Field>

        <Field label="가게 전화번호">
          <input
            value={formatPhone(phone)}
            onChange={(e) => setPhone(onlyDigits(e.target.value).slice(0, 12))}
            inputMode="numeric"
            autoComplete="tel"
            className={inputCls}
          />
          {phone && !phoneOk && <p className="mt-1 text-[12px] text-deal">전화번호 자리 수를 확인해 주세요</p>}
        </Field>

        {error && <ErrorBox message={error} />}
        <div className="flex gap-2">
          <button type="button" onClick={onCancel} className="h-14 flex-1 rounded-2xl border border-line bg-card text-[16px] font-semibold">
            취소
          </button>
          <button disabled={!ok || busy} className="h-14 flex-[2] rounded-2xl bg-ink text-[16px] font-bold text-paper disabled:bg-line disabled:text-muted">
            {busy ? "저장 중…" : "저장"}
          </button>
        </div>
      </form>

      {searching && <AddressSearch onPick={onPick} onClose={() => setSearching(false)} />}

      {/* 상호·업종·동네를 바꿀 때만: 저장 전 확인 */}
      {confirming && (
        <div className="fixed inset-0 z-50 flex items-end bg-black/40" onClick={() => setConfirming(false)} role="dialog" aria-modal="true" aria-label="바뀌는 내용 확인">
          <div className="mx-auto w-full max-w-md rounded-t-3xl bg-paper px-4 pt-4 pb-[calc(env(safe-area-inset-bottom)+16px)]" onClick={(e) => e.stopPropagation()}>
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line" />
            <p className="text-[17px] font-extrabold">손님 화면에 이렇게 바뀌어요</p>
            <ul className="mt-3 flex flex-col gap-2">
              {changes.map((c) => (
                <li key={c.label} className="rounded-xl border border-line bg-card px-3 py-2.5">
                  <p className="text-[12px] font-semibold text-muted">{c.label}</p>
                  <p className="mt-0.5 text-[16px]">
                    <span className="text-muted line-through">{c.from}</span>
                    <span className="mx-2 text-muted">→</span>
                    <b className="text-deal">{c.to}</b>
                  </p>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[12.5px] leading-relaxed text-muted">
              저장하면 운영자에게 알림이 가요.
              {changes.some((c) => c.label === "상호") && ` 찜한 손님이 알아보도록 ${PREV_NAME_DAYS}일 동안 '(전 ${store.name})'이 함께 보여요.`}
            </p>
            <div className="mt-4 flex gap-2">
              <button type="button" onClick={() => setConfirming(false)} className="h-12 flex-1 rounded-xl border border-line bg-card font-semibold">
                다시 고치기
              </button>
              <button type="button" onClick={doSave} className="h-12 flex-[2] rounded-xl bg-ink font-bold text-paper">
                이대로 저장
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/** 운영자 문의 메일 — 점주가 막힐 만한 화면마다 */
function Contact({ className = "" }: { className?: string }) {
  return (
    <p className={`text-[12.5px] text-muted ${className}`}>
      문의{" "}
      <a href={`mailto:${LEGAL.email}`} className="font-semibold text-leaf underline">
        {LEGAL.email}
      </a>
    </p>
  );
}

/** 000-00-00000 */
const formatBizNo = (v: string) => {
  const d = onlyDigits(v);
  return d.length <= 3 ? d : d.length <= 5 ? `${d.slice(0, 3)}-${d.slice(3)}` : `${d.slice(0, 3)}-${d.slice(3, 5)}-${d.slice(5, 10)}`;
};

/* ───────── 2. 승인 대기 ───────── */

function PendingStore({ store, onRefresh, onEdit }: { store: Store; onRefresh: () => void; onEdit: () => void }) {
  const rejected = store.status === "rejected";
  const [push, setPush] = useState<PushState | null>(null);
  const [pushBusy, setPushBusy] = useState(false);
  const [pushError, setPushError] = useState<string | null>(null);

  useEffect(() => {
    const s = getPushState();
    setPush(s);
    // 이미 허용된 기기라면 이 사장님 계정으로 알림 등록을 맞춰 둔다
    if (s === "granted") enablePush().catch(() => {});
  }, []);

  async function onEnablePush() {
    setPushBusy(true);
    setPushError(null);
    try {
      setPush(await enablePush());
    } catch (e) {
      setPushError(e instanceof Error ? e.message : String(e));
    } finally {
      setPushBusy(false);
    }
  }

  return (
    <>
      <h1 className="text-[24px] font-extrabold">{store.name}</h1>
      <div className="mt-4 rounded-2xl border border-line bg-card p-4">
        <p className="text-[15px] font-bold">{rejected ? "등록이 반려됐어요" : "승인을 기다리고 있어요"}</p>
        <p className="mt-1 text-[13px] leading-relaxed text-muted">
          {rejected
            ? "가게 정보를 고친 뒤 아래 메일로 알려 주시면 다시 확인해 드려요."
            : "운영자가 가게 정보를 확인하면 바로 마감할인을 올릴 수 있어요. 보통 하루 안에 끝나요."}
        </p>
        <Contact className="mt-1.5" />
        <dl className="mt-3 grid grid-cols-[72px_1fr] gap-y-1 text-[13px]">
          <dt className="text-muted">업종</dt>
          <dd>{CATEGORIES.find((c) => c.id === store.category)?.label}</dd>
          <dt className="text-muted">동네</dt>
          <dd>{store.area}</dd>
          <dt className="text-muted">주소</dt>
          <dd>{store.address}</dd>
          {store.landmark && (
            <>
              <dt className="text-muted">찾아오는 길</dt>
              <dd>{store.landmark}</dd>
            </>
          )}
          <dt className="text-muted">전화</dt>
          <dd>{formatPhone(store.phone)}</dd>
          {store.hours && (
            <>
              <dt className="text-muted">영업시간</dt>
              <dd>{store.hours}</dd>
            </>
          )}
          <dt />
          <dd>
            <button type="button" onClick={onEdit} className="text-[12px] text-leaf underline">
              가게 정보 수정
            </button>
          </dd>
        </dl>
        {!rejected && (
          <div className="mt-4 rounded-xl bg-paper p-3 text-[13px]">
            {push === "granted" ? (
              <p className="font-semibold text-leaf">✓ 승인되면 이 휴대폰으로 알려 드려요</p>
            ) : push === "default" ? (
              <button onClick={onEnablePush} disabled={pushBusy} className="h-11 w-full rounded-xl bg-deal font-semibold text-white disabled:opacity-50">
                {pushBusy ? "설정 중…" : "승인되면 알림 받기"}
              </button>
            ) : push === "ios-needs-install" ? (
              <p className="text-muted">아이폰은 홈 화면에 추가한 앱에서 열어야 승인 알림을 받을 수 있어요.</p>
            ) : push === "denied" ? (
              <p className="text-muted">알림이 꺼져 있어요. 휴대폰 설정에서 알림을 허용하면 승인 소식을 받을 수 있어요.</p>
            ) : push === null ? null : (
              <p className="text-muted">이 기기에서는 알림을 받을 수 없어요. 이 화면에서 다시 확인해 주세요.</p>
            )}
            {pushError && <p className="mt-2 text-deal">{pushError}</p>}
          </div>
        )}
        <button onClick={onRefresh} className="mt-3 h-11 w-full rounded-xl border border-ink font-semibold">
          승인됐는지 다시 확인
        </button>
      </div>
    </>
  );
}

/* ───────── 3. 게시 (목표: 30초) ───────── */

const QUICK_ENDS = [
  { label: "30분 뒤", min: 30 },
  { label: "1시간 뒤", min: 60 },
  { label: "2시간 뒤", min: 120 },
];
const QUICK_RATES = [30, 40, 50];

interface Form {
  photoBlob?: Blob;
  photoPreview?: string; // 화면 미리보기 (blob: 또는 이미 올라간 URL)
  photoUrl?: string; // 지난 게시 재사용 시 이미 올라간 URL
  title: string;
  description: string;
  originalPrice: string;
  salePrice: string;
  quantity: number;
  endsInMin: number;
  agreed: boolean;
}

const EMPTY: Form = { title: "", description: "", originalPrice: "", salePrice: "", quantity: 1, endsInMin: 60, agreed: false };

function PostDeal({ store, onEdit }: { store: Store; onEdit: () => void }) {
  const [form, setForm] = useState<Form>(EMPTY);
  const [deals, setDeals] = useState<Deal[] | null>(null);
  const [lastDeal, setLastDeal] = useState<Deal | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const fileRef = useRef<HTMLInputElement>(null);

  const loadDeals = useCallback(async () => {
    try {
      const [today, last] = await Promise.all([fetchStoreDealsToday(store.id), fetchLastDeal(store.id)]);
      setDeals(today);
      setLastDeal(last);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, [store.id]);

  useEffect(() => {
    loadDeals();
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, [loadDeals]);

  const orig = Number(form.originalPrice.replace(/\D/g, "")) || 0;
  const sale = Number(form.salePrice.replace(/\D/g, "")) || 0;
  const priceError = orig > 0 && sale >= orig ? "할인가는 정가보다 낮아야 해요" : null;
  const canSubmit = !busy && form.title.trim() && orig > 0 && sale > 0 && !priceError && form.agreed;

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));

  // 판매 마감은 가게 문 닫는 시각을 넘지 않게 (손님이 문 닫은 뒤 도착하지 않도록)
  const untilClose = minutesUntilClose(store.openTime, store.closeTime, now);
  const canClamp = untilClose !== null && untilClose > 0;
  const endOptions = canClamp
    ? [...QUICK_ENDS.filter((q) => q.min < untilClose - 5), { label: `문 닫을 때까지`, min: untilClose }]
    : QUICK_ENDS;
  const endsInMin = canClamp ? Math.min(form.endsInMin, untilClose) : form.endsInMin;

  async function onPhoto(file?: File) {
    if (!file) return;
    try {
      const blob = await resizeImage(file, 1080);
      setForm((f) => ({ ...f, photoBlob: blob, photoUrl: undefined, photoPreview: URL.createObjectURL(blob) }));
    } catch {
      setError("사진을 읽지 못했어요. 다른 사진으로 다시 시도해 주세요.");
    }
  }

  function reuseLast() {
    if (!lastDeal) return;
    setForm({
      photoUrl: lastDeal.photo,
      photoPreview: lastDeal.photo,
      title: lastDeal.title,
      description: lastDeal.description ?? "",
      originalPrice: String(lastDeal.originalPrice),
      salePrice: String(lastDeal.salePrice),
      quantity: lastDeal.quantity,
      endsInMin: 60,
      agreed: false,
    });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    setBusy(true);
    setError(null);
    try {
      const photoUrl = form.photoBlob ? await uploadPhoto(form.photoBlob) : form.photoUrl;
      const deal = await createDeal({
        storeId: store.id,
        title: form.title.trim(),
        description: form.description.trim() || undefined,
        photoUrl,
        originalPrice: orig,
        salePrice: sale,
        quantity: form.quantity,
        endsAt: new Date(Date.now() + endsInMin * 60_000).toISOString(),
      });
      setForm(EMPTY);
      // 찜한 손님에게 알림 — 실패해도 게시는 이미 끝났으니 안내만 다르게
      let notice = "";
      try {
        const sent = await notifyFavorites(deal.id);
        notice = sent > 0 ? ` 찜한 손님 ${sent}명에게 알렸어요.` : "";
      } catch {
        notice = " (알림 발송은 실패했어요)";
      }
      setToast(`게시했어요. ${hhmm(deal.endsAt)}에 자동으로 내려가요.${notice}`);
      setTimeout(() => setToast(null), 4500);
      await loadDeals();
      window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  async function soldOut(id: string) {
    try {
      await markSoldOut(id);
      await loadDeals();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  return (
    <>
      <h1 className="text-[24px] font-extrabold">오늘의 마감 올리기</h1>
      <div className="mt-0.5 flex items-center gap-2 text-[13px] text-muted">
        <span className="truncate">
          {store.name}
          {store.hours && ` · 영업 ${store.hours}`}
        </span>
        <button type="button" onClick={onEdit} className="ml-auto shrink-0 rounded-lg border border-line bg-card px-2.5 py-1 text-[12px] text-ink">
          가게 정보 수정
        </button>
      </div>

      {lastDeal && (
        <button onClick={reuseLast} type="button" className="mt-3 w-full rounded-xl border border-dashed border-leaf py-2.5 text-[13px] font-semibold text-leaf">
          ↺ 지난번 게시 그대로 불러오기 · {lastDeal.title}
        </button>
      )}

      <form onSubmit={submit} className="mt-4 flex flex-col gap-4">
        <div>
          <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => onPhoto(e.target.files?.[0])} />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-line bg-card"
          >
            {form.photoPreview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={form.photoPreview} alt="올릴 상품 사진" className="h-full w-full object-cover" />
            ) : (
              <span className="flex flex-col items-center gap-1 text-muted">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
                  <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
                  <circle cx="12" cy="13" r="3.5" />
                </svg>
                <span className="text-[14px] font-semibold">여기를 눌러서 남은 상품 사진 찍기</span>
                <span className="text-[12px]">한 장이면 충분해요</span>
              </span>
            )}
          </button>
        </div>

        <Field label="무엇을 파나요?">
          <input value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="예) 빵 아무거나 5개 묶음" className={inputCls} maxLength={40} />
        </Field>

        <div className="grid grid-cols-2 gap-2">
          <Field label="원래 가격">
            <PriceInput value={form.originalPrice} onChange={(v) => set("originalPrice", v)} placeholder="16,000" />
          </Field>
          <Field label="할인 가격">
            <PriceInput value={form.salePrice} onChange={(v) => set("salePrice", v)} placeholder="9,000" highlight />
          </Field>
        </div>
        {orig > 0 && (
          <div className="-mt-2 flex items-center gap-1.5">
            {QUICK_RATES.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => set("salePrice", String(Math.round((orig * (100 - r)) / 100 / 100) * 100))}
                className="rounded-full border border-line bg-card px-3 py-1 text-[12px]"
              >
                {r}% 할인
              </button>
            ))}
            {sale > 0 && !priceError && <span className="ml-auto text-[13px] font-bold text-deal">{discountRate(orig, sale)}% 할인</span>}
          </div>
        )}
        {priceError && <p className="-mt-2 text-[12px] text-deal">{priceError}</p>}

        <Field label="수량">
          <div className="flex h-12 items-center rounded-xl border border-line bg-card">
            <button type="button" onClick={() => set("quantity", Math.max(1, form.quantity - 1))} className="h-full w-14 text-[20px]" aria-label="수량 줄이기">
              −
            </button>
            <span className="flex-1 text-center text-[16px] font-bold">{form.quantity}개</span>
            <button type="button" onClick={() => set("quantity", Math.min(99, form.quantity + 1))} className="h-full w-14 text-[20px]" aria-label="수량 늘리기">
              +
            </button>
          </div>
        </Field>

        <Field label="언제까지 팔까요?">
          <div className={`grid gap-1.5 ${endOptions.length >= 4 ? "grid-cols-2" : endOptions.length === 3 ? "grid-cols-3" : "grid-cols-2"}`}>
            {endOptions.map((q) => {
              const on = endsInMin === q.min || (q.label === "문 닫을 때까지" && endsInMin === untilClose);
              return (
                <button
                  key={q.label}
                  type="button"
                  onClick={() => set("endsInMin", q.min)}
                  className={`h-11 rounded-xl border text-[14px] ${on ? "border-ink bg-ink font-semibold text-paper" : "border-line bg-card"}`}
                >
                  {q.label === "문 닫을 때까지" ? `문 닫을 때까지 (${store.closeTime})` : q.label}
                </button>
              );
            })}
          </div>
          <p className="mt-1 text-[12px] text-muted">{hhmm(new Date(now + endsInMin * 60_000).toISOString())}에 자동으로 내려가요</p>
          {untilClose === null && (
            <p className="mt-1 text-[12px] text-deal">
              영업시간을 등록해 두면 손님에게 문 닫는 시각이 보이고, 판매 마감이 그 시각을 넘지 않아요.{" "}
              <button type="button" onClick={onEdit} className="underline">
                영업시간 등록
              </button>
            </p>
          )}
          {untilClose === 0 && (
            <p className="mt-1 text-[12px] text-deal">
              지금은 등록된 영업시간({store.hours}) 밖이에요. 영업시간이 바뀌었다면{" "}
              <button type="button" onClick={onEdit} className="underline">
                가게 정보 수정
              </button>
            </p>
          )}
          {canClamp && <p className="mt-1 text-[12px] text-muted">가게 문 닫는 시각({store.closeTime}) 이후로는 고를 수 없어요</p>}
        </Field>

        <Field label="한마디 (선택)">
          <input value={form.description} onChange={(e) => set("description", e.target.value)} placeholder="예) 소금빵·모닝빵 중 랜덤" className={inputCls} maxLength={60} />
        </Field>

        <label className="flex items-start gap-2 text-[13px] leading-snug">
          <input type="checkbox" checked={form.agreed} onChange={(e) => set("agreed", e.target.checked)} className="mt-0.5 h-4 w-4 accent-[#2f5d46]" />
          <span>소비기한이 남은 상품이며, 판매에 대한 책임은 가게에 있음을 확인합니다.</span>
        </label>

        {error && <ErrorBox message={error} />}

        <button disabled={!canSubmit} className="h-14 rounded-2xl bg-deal text-[16px] font-bold text-white disabled:bg-line disabled:text-muted">
          {busy ? "올리는 중…" : sale > 0 && !priceError ? `${won(sale)}에 마감할인 올리기` : "마감할인 올리기"}
        </button>
      </form>

      {toast && (
        <div className="fixed inset-x-4 bottom-24 z-30 mx-auto max-w-md rounded-xl bg-ink px-4 py-3 text-center text-[14px] text-paper shadow-lg" role="status">
          {toast}
        </div>
      )}

      <h2 className="mt-9 mb-2 text-[15px] font-bold">오늘 올린 할인</h2>
      {deals === null ? (
        <Loading />
      ) : deals.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line py-8 text-center text-[13px] text-muted">아직 올린 할인이 없어요</p>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {deals.map((d) => {
            const live = isLive(d, now);
            return (
              <li key={d.id} className="relative">
                <DealCard deal={d} store={store} now={now} live={live} />
                {live && (
                  <button onClick={() => soldOut(d.id)} className="absolute right-3 bottom-3 rounded-lg bg-ink px-3 py-1.5 text-[12px] font-semibold text-paper">
                    품절 처리
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

/* ───────── 공통 조각 ───────── */

const inputCls = "h-12 w-full rounded-xl border border-line bg-card px-3 text-[15px]";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-1.5 text-[13px] font-semibold">{label}</p>
      {children}
    </div>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full border px-3 py-1.5 text-[13px] ${on ? "border-ink bg-ink font-semibold text-paper" : "border-line bg-card"}`}
    >
      {children}
    </button>
  );
}

function PriceInput({ value, onChange, placeholder, highlight }: { value: string; onChange: (v: string) => void; placeholder: string; highlight?: boolean }) {
  const shown = value ? Number(value.replace(/\D/g, "")).toLocaleString("ko-KR") : "";
  return (
    <div className={`flex h-12 items-center rounded-xl border bg-card px-3 ${highlight ? "border-deal" : "border-line"}`}>
      <input
        inputMode="numeric"
        value={shown}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, ""))}
        placeholder={placeholder}
        className={`min-w-0 flex-1 bg-transparent text-[16px] font-bold outline-none ${highlight ? "text-deal" : ""}`}
      />
      <span className="text-[14px] text-muted">원</span>
    </div>
  );
}

/** 휴대폰 사진(수 MB)을 긴 변 maxSide px JPEG Blob으로 줄인다 */
function resizeImage(file: File, maxSide: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(img.src);
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("이미지 변환 실패"))), "image/jpeg", 0.8);
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}
