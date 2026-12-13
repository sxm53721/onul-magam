// 데이터 모델 — supabase/schema.sql 과 1:1로 맞춘다

export type Category = "sashimi" | "fruit" | "vegetable" | "bakery" | "ricecake" | "meal" | "etc";

// 나열 순서 = 화면 순서 (2026-12-13 정훈 님 결정). DB 값(id)은 그대로, 보이는 이름만 바꿀 수 있다
export const CATEGORIES: { id: Category; label: string; color: string }[] = [
  { id: "sashimi", label: "회/초밥", color: "#2f6f8f" },
  { id: "fruit", label: "과일", color: "#d9612b" },
  { id: "vegetable", label: "채소", color: "#4f8a3a" },
  { id: "bakery", label: "빵", color: "#b4823c" },
  { id: "ricecake", label: "떡", color: "#a8507a" },
  { id: "meal", label: "밥", color: "#5b6abf" },
  { id: "etc", label: "기타", color: "#7a7a72" },
];

// 영종도 생활권 (2026-12-13 정훈 님 결정, 이 순서대로 화면에 나옴). 가게의 area 칸에 이 글자 그대로 저장된다
export const AREAS = ["하늘도시", "공항신도시", "전소", "중산동", "운서동", "운남동", "운북동"] as const;
export type Area = (typeof AREAS)[number];

export type StoreStatus = "pending" | "approved" | "rejected";

export interface Store {
  id: string;
  ownerId: string | null;
  name: string;
  category: Category;
  area: Area;
  address: string;
  phone: string;
  /** 표시용 영업시간 글자 (예: "09:00~21:00"). 예전 가게는 이것만 있다 */
  hours: string;
  /** "HH:MM" — 다이얼로 고른 여는·닫는 시각 (없으면 null) */
  openTime: string | null;
  closeTime: string | null;
  /** 찾아오는 길 (선택) */
  landmark: string | null;
  /** 상호를 바꾼 지 30일 안이면 예전 상호 — 손님 화면에 '(전 ○○○)' 으로 함께 보여 준다 */
  prevName: string | null;
  status: StoreStatus;
}

export type DealStatus = "active" | "soldout";

export interface Deal {
  id: string;
  storeId: string;
  title: string;
  description?: string;
  photo?: string; // Supabase Storage 공개 URL
  originalPrice: number;
  salePrice: number;
  quantity: number;
  endsAt: string; // ISO
  status: DealStatus;
  createdAt: string; // ISO
}

export function categoryOf(id: Category) {
  return CATEGORIES.find((c) => c.id === id)!;
}
