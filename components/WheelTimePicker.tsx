"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

// 돌리는 휠 다이얼 (아이폰 알람 방식). 아이폰·안드로이드 모두 같은 모양.
// 칸(TimeField)을 누르면 아래에서 시트가 올라오고, 오전·오후 / 시 / 분 세 줄을 굴려 맞춘 뒤 [확인].
// 값은 "HH:MM"(24시간) 문자열. 분은 10분 단위.

const ITEM = 44; // 한 줄 높이(px)
const VISIBLE = 5; // 보이는 줄 수 (가운데가 선택)
const PAD = ((VISIBLE - 1) / 2) * ITEM;

const AMPM = ["오전", "오후"];
const HOURS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const MINUTES = [0, 10, 20, 30, 40, 50];

const pad2 = (n: number) => String(n).padStart(2, "0");

/** "HH:MM" → [오전/오후 index, HOURS index, MINUTES index] */
function split(value: string): [number, number, number] {
  const [h, m] = value ? value.split(":").map(Number) : [21, 0];
  const ap = h >= 12 ? 1 : 0;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  const mi = Math.min(MINUTES.length - 1, Math.round(m / 10));
  return [ap, HOURS.indexOf(h12), mi];
}
function join(ap: number, hi: number, mi: number): string {
  const h12 = HOURS[hi];
  const h = (h12 % 12) + (ap === 1 ? 12 : 0);
  return `${pad2(h)}:${pad2(MINUTES[mi])}`;
}
/** "21:00" → "오후 9:00" */
export function koreanTime(value: string): string {
  if (!value) return "";
  const [h, m] = value.split(":").map(Number);
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h >= 12 ? "오후" : "오전"} ${h12}:${pad2(m)}`;
}

/** 휠 한 줄 (스크롤 + 자석처럼 멈춤) */
function Wheel({ items, index, onChange, label }: { items: string[]; index: number; onChange: (i: number) => void; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useLayoutEffect(() => {
    if (ref.current) ref.current.scrollTop = index * ITEM;
    // 처음 열릴 때만 위치를 맞춘다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const settle = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const i = Math.max(0, Math.min(items.length - 1, Math.round(el.scrollTop / ITEM)));
    if (Math.abs(el.scrollTop - i * ITEM) > 1) el.scrollTo({ top: i * ITEM, behavior: "smooth" });
    onChange(i);
  }, [items.length, onChange]);

  const onScroll = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(settle, 90);
  };
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  const go = (i: number) => {
    const n = Math.max(0, Math.min(items.length - 1, i));
    ref.current?.scrollTo({ top: n * ITEM, behavior: "smooth" });
    onChange(n);
  };

  return (
    <div
      ref={ref}
      onScroll={onScroll}
      tabIndex={0}
      role="spinbutton"
      aria-label={label}
      aria-valuetext={items[index]}
      onKeyDown={(e) => {
        if (e.key === "ArrowDown") (e.preventDefault(), go(index + 1));
        if (e.key === "ArrowUp") (e.preventDefault(), go(index - 1));
      }}
      className="wheel-col relative flex-1 snap-y snap-mandatory overflow-y-scroll overscroll-contain outline-none"
      style={{ height: ITEM * VISIBLE, paddingTop: PAD, paddingBottom: PAD, scrollbarWidth: "none" }}
    >
      {items.map((t, i) => (
        <button
          key={t + i}
          type="button"
          tabIndex={-1}
          onClick={() => go(i)}
          className={`block w-full snap-center text-center tabular-nums transition-colors ${
            i === index ? "text-[22px] font-extrabold text-ink" : "text-[18px] text-muted/60"
          }`}
          style={{ height: ITEM, lineHeight: `${ITEM}px` }}
        >
          {t}
        </button>
      ))}
    </div>
  );
}

/** 아래에서 올라오는 시트 */
function WheelSheet({ title, value, onDone, onClose }: { title: string; value: string; onDone: (v: string) => void; onClose: () => void }) {
  const [init] = useState(() => split(value));
  const [ap, setAp] = useState(init[0]);
  const [hi, setHi] = useState(init[1]);
  const [mi, setMi] = useState(init[2]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/40" onClick={onClose} role="dialog" aria-modal="true" aria-label={title}>
      <div className="mx-auto w-full max-w-md rounded-t-3xl bg-paper px-4 pt-4 pb-[calc(env(safe-area-inset-bottom)+16px)]" onClick={(e) => e.stopPropagation()}>
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line" />
        <div className="flex items-baseline justify-between">
          <p className="text-[17px] font-extrabold">{title}</p>
          <p className="text-[15px] font-bold text-leaf tabular-nums">{koreanTime(join(ap, hi, mi))}</p>
        </div>

        <div className="relative mt-3 flex gap-1 rounded-2xl border border-line bg-card px-2">
          {/* 가운데 선택 띠 */}
          <div className="pointer-events-none absolute inset-x-2 rounded-xl bg-leaf/8" style={{ top: PAD, height: ITEM }} />
          <div className="pointer-events-none absolute inset-x-0 top-0 h-16 rounded-t-2xl bg-gradient-to-b from-card to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 rounded-b-2xl bg-gradient-to-t from-card to-transparent" />
          <Wheel label="오전 오후" items={AMPM} index={ap} onChange={setAp} />
          <Wheel label="시" items={HOURS.map(String)} index={hi} onChange={setHi} />
          <Wheel label="분" items={MINUTES.map(pad2)} index={mi} onChange={setMi} />
        </div>
        <p className="mt-2 text-center text-[12px] text-muted">위아래로 굴리거나 숫자를 눌러 맞추세요</p>

        <div className="mt-3 flex gap-2">
          <button type="button" onClick={onClose} className="h-12 flex-1 rounded-xl border border-line bg-card font-semibold">
            취소
          </button>
          <button type="button" onClick={() => onDone(join(ap, hi, mi))} className="h-12 flex-[2] rounded-xl bg-ink font-bold text-paper">
            확인
          </button>
        </div>
      </div>
    </div>
  );
}

/** 누르면 휠 시트가 열리는 칸 */
export default function TimeField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`${label}${value ? ` ${koreanTime(value)}` : ""}`}
        className="flex h-12 flex-1 flex-col items-center justify-center rounded-xl border border-line bg-card leading-tight"
      >
        {value ? (
          <>
            <span className="text-[11px] text-muted">{label}</span>
            <span className="text-[15px] font-semibold tabular-nums">{koreanTime(value)}</span>
          </>
        ) : (
          <span className="text-[15px] text-muted">{label}</span>
        )}
      </button>
      {open && (
        <WheelSheet
          title={label}
          value={value || (label.includes("여는") ? "09:00" : "21:00")}
          onDone={(v) => {
            onChange(v);
            setOpen(false);
          }}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
