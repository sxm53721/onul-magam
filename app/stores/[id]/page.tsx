"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import DealCard from "@/components/DealCard";
import { ErrorBox, Loading } from "@/components/States";
import { fetchFavoriteIds, fetchStore, isLive, toggleFavorite } from "@/lib/api";
import KakaoNudge from "@/components/KakaoNudge";
import { decideNudge, type NudgeStage } from "@/lib/nudge";
import { afterFavorite } from "@/lib/push";
import { kakaoMapSearch } from "@/lib/format";
import { categoryOf } from "@/lib/types";
import { useLive } from "@/lib/useLive";

export default function StorePage() {
  const { id } = useParams<{ id: string }>();
  const { data, loaded, error, now, reload } = useLive(() => fetchStore(id), `store-${id}`);
  const [fav, setFav] = useState(false);
  const [busy, setBusy] = useState(false);
  const [favError, setFavError] = useState<string | null>(null);
  const [nudge, setNudge] = useState<NudgeStage | null>(null);

  useEffect(() => {
    fetchFavoriteIds().then((ids) => setFav(ids.includes(id))).catch(() => {});
  }, [id]);

  if (error) return <div className="px-4 pt-6"><ErrorBox message={error} onRetry={reload} /></div>;
  if (!loaded) return <Loading />;
  if (!data) return <p className="py-16 text-center text-muted">가게를 찾을 수 없어요</p>;

  const { store, deals } = data;
  const cat = categoryOf(store.category);
  const live = deals.filter((d) => isLive(d, now));
  const ended = deals.filter((d) => !isLive(d, now));

  async function onFav() {
    setBusy(true);
    setFavError(null);
    try {
      const nowFav = await toggleFavorite(store.id, fav);
      setFav(nowFav);
      if (nowFav) {
        // 처음 찜하면 알림 권한을 묻고, 끝나면 (임시 계정 손님에게만) 카카오 보관을 권한다
        afterFavorite()
          .then(decideNudge)
          .then(setNudge)
          .catch(() => {});
      }
    } catch (e) {
      setFavError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="px-4 pt-6">
      <span className="rounded-full px-2 py-0.5 text-[12px] font-semibold text-white" style={{ background: cat.color }}>
        {cat.label}
      </span>
      <h1 className="mt-2 text-[24px] font-extrabold">
        {store.name}
        {store.prevName && <span className="ml-2 align-middle text-[14px] font-semibold text-muted">(전 {store.prevName})</span>}
      </h1>
      <p className="mt-1 text-[13px] text-muted">{store.area}</p>
      {store.hours && (
        <p className="mt-1 text-[14px]">
          🏪 영업 <b>{store.hours}</b>
        </p>
      )}
      <p className="text-[13px] text-muted">{store.address}</p>
      {store.landmark && <p className="text-[13px] text-muted">찾아오는 길: {store.landmark}</p>}

      <div className="mt-4 flex gap-2">
        <button
          onClick={onFav}
          disabled={busy}
          aria-pressed={fav}
          className={`h-11 flex-1 rounded-xl font-semibold ${fav ? "border border-deal bg-deal-soft text-deal" : "bg-deal text-white"}`}
        >
          {fav ? "♥ 찜한 가게 · 알림 받는 중" : "♡ 찜하고 마감할인 알림 받기"}
        </button>
        <a
          href={kakaoMapSearch(`${store.name} ${store.address}`)}
          target="_blank"
          rel="noreferrer"
          className="flex h-11 items-center rounded-xl border border-line bg-card px-4 text-[14px]"
        >
          지도
        </a>
      </div>
      {favError && <ErrorBox message={favError} />}

      {/* 진행 중과 끝난(품절·마감 지남) 할인을 나눠 보여 준다 */}
      <h2 className="mt-7 mb-2 text-[15px] font-bold">
        진행 중인 할인 <span className="text-deal">{live.length}건</span>
      </h2>
      {live.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line py-8 text-center text-[13px] text-muted">
          {ended.length > 0 ? "오늘 할인은 모두 끝났어요. 찜해 두면 다음 할인을 알려 드려요." : "오늘은 아직 올라온 할인이 없어요"}
        </p>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {live.map((d) => (
            <li key={d.id}>
              <DealCard deal={d} store={store} now={now} live />
            </li>
          ))}
        </ul>
      )}

      {ended.length > 0 && (
        <>
          <h2 className="mt-6 mb-2 text-[14px] font-semibold text-muted">오늘 끝난 할인 {ended.length}건</h2>
          <ul className="flex flex-col gap-2.5">
            {ended.map((d) => (
              <li key={d.id}>
                <DealCard deal={d} store={store} now={now} live={false} />
              </li>
            ))}
          </ul>
        </>
      )}
      {nudge && <KakaoNudge stage={nudge} next={`/stores/${id}`} onClose={() => setNudge(null)} />}
    </main>
  );
}
