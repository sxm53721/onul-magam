// 데이터 모델 — supabase/schema.sql 과 1:1로 맞춘다

export type Category = "sashimi" | "fruit" | "vegetable" | "bakery" | "ricecake";

export const CATEGORIES: { id: Category; label: string; color: string }[] = [
  { id: "sashimi", label: "횟집", color: "#2f6f8f" },
  { id: "fruit", label: "과일", color: "#d9612b" },
  { id: "vegetable", label: "채소", color: "#4f8a3a" },
  { id: "bakery", label: "빵", color: "#b4823c" },
  { id: "ricecake", label: "떡", color: "#a8507a" },
];

// 영종도 생활권 — 파일럿 전에 사장님들과 확정
export const AREAS = ["운서동", "영종하늘도시", "중산동", "구읍뱃터", "삼목·공항신도시"] as const;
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
