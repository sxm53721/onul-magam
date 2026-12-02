"use client";

import { use, useEffect, useState } from "react";
import PrintSheet from "@/components/PrintSheet";
import QrPoster from "@/components/QrPoster";
import { ErrorBox, Loading } from "@/components/States";
import { fetchStore } from "@/lib/api";
import { LEGAL } from "@/lib/legal";
import { categoryOf, type Store } from "@/lib/types";

// 가게별 QR 포스터 — 운영자 화면 '포스터' 버튼에서 연다. 손님이 찍으면 /stores/[id] 가 열려 바로 찜할 수 있다.
export default function StorePosterPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [store, setStore] = useState<Store | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchStore(id)
      .then((r) => setStore(r?.store ?? null))
      .catch((e) => setError(e instanceof Error ? e.message : String(e)));
  }, [id]);

  if (error) return <main className="px-4 pt-6"><ErrorBox message={error} /></main>;
  if (store === undefined) return <Loading />;
  if (store === null) return <main className="px-4 pt-6"><p className="font-semibold">가게를 찾을 수 없어요</p></main>;

  return (
    <PrintSheet title={`QR 포스터 · ${store.name}`}>
      <QrPoster
        url={`${LEGAL.siteUrl}/stores/${store.id}`}
        store={{ name: store.name, sub: `${categoryOf(store.category).label} · ${store.area}` }}
      />
    </PrintSheet>
  );
}
