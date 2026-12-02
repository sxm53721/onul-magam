export const won = (n: number) => `${n.toLocaleString("ko-KR")}원`;

export const discountRate = (original: number, sale: number) =>
  original > 0 ? Math.round((1 - sale / original) * 100) : 0;

/** 남은 시간을 '1시간 15분', '25분', '곧 마감' 형태로 */
export function timeLeft(endsAt: string, now = Date.now()) {
  const min = Math.floor((new Date(endsAt).getTime() - now) / 60_000);
  if (min <= 0) return "마감";
  if (min < 10) return "곧 마감";
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h > 0 ? `${h}시간 ${m}분` : `${m}분`;
}

export const hhmm = (iso: string) =>
  new Date(iso).toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit", hour12: false });

export const kakaoMapSearch = (q: string) => `https://map.kakao.com/link/search/${encodeURIComponent(q)}`;

/* ───────── 가게 정보: 전화번호·영업시간 ───────── */

export const onlyDigits = (s: string) => s.replace(/\D/g, "");

/**
 * 숫자만 받아 한국 전화번호 모양으로 하이픈을 붙인다. 입력 중에도 쓸 수 있다.
 * 02-123-4567 / 02-1234-5678 · 032-746-1234 · 010-1234-5678 · 0507-1234-5678 · 1588-1234
 * 예전에 하이픈을 넣어 저장한 번호도 그대로 넣으면 다시 맞춰진다.
 */
export function formatPhone(input: string): string {
  const d = onlyDigits(input).slice(0, 12);
  if (!d) return "";
  // 1588·1644 같은 대표번호(8자리)
  if (/^1[5-9]\d{2}/.test(d)) return d.length <= 4 ? d : `${d.slice(0, 4)}-${d.slice(4, 8)}`;
  // 서울 02
  if (d.startsWith("02")) {
    if (d.length <= 2) return d;
    if (d.length <= 5) return `02-${d.slice(2)}`;
    if (d.length <= 9) return `02-${d.slice(2, 5)}-${d.slice(5)}`;
    return `02-${d.slice(2, 6)}-${d.slice(6, 10)}`;
  }
  // 0505·0507 등 안심번호(4자리 앞번호)
  const head = /^050\d/.test(d) ? 4 : 3;
  if (d.length <= head) return d;
  if (d.length <= head + 3) return `${d.slice(0, head)}-${d.slice(head)}`;
  if (d.length <= head + 7) return `${d.slice(0, head)}-${d.slice(head, head + 3)}-${d.slice(head + 3)}`;
  return `${d.slice(0, head)}-${d.slice(head, head + 4)}-${d.slice(head + 4, head + 8)}`;
}

/** 저장해도 될 만큼 자리 수가 맞는가 (대표번호 8자리, 02 는 9~10자리, 그 외 10~12자리) */
export function isValidPhone(input: string): boolean {
  const d = onlyDigits(input);
  if (/^1[5-9]\d{2}/.test(d)) return d.length === 8;
  if (d.startsWith("02")) return d.length === 9 || d.length === 10;
  return d.startsWith("0") && d.length >= 10 && d.length <= 12;
}

/** DB 시각 "09:00:00" → "09:00" */
export const timeOfDay = (t: string | null | undefined) => (t ? t.slice(0, 5) : "");

/** 영업시간 표시. 닫는 시각이 여는 시각보다 이르면 다음날 새벽까지 영업 */
export function formatHours(open: string | null | undefined, close: string | null | undefined): string {
  const o = timeOfDay(open);
  const c = timeOfDay(close);
  if (!o || !c) return "";
  return c <= o ? `${o}~다음날 ${c}` : `${o}~${c}`;
}

/** 지도 검색용: 상세 주소(층·호수·건물 이름)를 떼고 '…로 123' 또는 '…동 123-4' 까지만 */
export function mapAddress(address: string): string {
  const m = address.match(/^(.*?(?:로|길)\s?\d+(?:-\d+)?)/) ?? address.match(/^(.*?동\s?\d+(?:-\d+)?)/);
  return m ? m[1] : address.split(" (")[0];
}

/**
 * 지금부터 가게 문 닫는 시각까지 남은 분. 영업시간이 없으면 null, 지금 영업시간이 아니면 0.
 * 새벽 영업(닫는 시각 ≤ 여는 시각)도 계산한다. 시각은 휴대폰 시간(한국) 기준.
 */
export function minutesUntilClose(open: string | null | undefined, close: string | null | undefined, now = Date.now()): number | null {
  const o = timeOfDay(open);
  const c = timeOfDay(close);
  if (!o || !c) return null;
  const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
  const d = new Date(now);
  const n = d.getHours() * 60 + d.getMinutes();
  const om = toMin(o);
  const cm = toMin(c);
  if (cm > om) return n >= om && n < cm ? cm - n : 0; // 보통 영업
  if (n >= om) return cm + 1440 - n; // 새벽 영업: 저녁 시간대
  if (n < cm) return cm - n; // 새벽 영업: 자정 넘어
  return 0;
}
