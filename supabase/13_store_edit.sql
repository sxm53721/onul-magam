-- 마감할인 13단계: 점주가 상호·업종·동네를 직접 수정 (2026-12-13)
-- 12 다음에 실행. 여러 번 실행해도 안전. 코드 배포(push) 전에 실행한다.
--
-- 1) 상호를 바꾸면 예전 상호(prev_name)와 바꾼 시각(name_changed_at)을 자동으로 남긴다
--    → 손님 화면에 30일 동안 '(전 ○○○)' 으로 함께 보여 준다
-- 2) 상호·업종·동네가 바뀌면 그 내용을 store_changes 에 자동으로 적어 둔다
--    → 앱이 /api/store-changed 를 부르면, 적힌 내용으로 운영자에게 알림을 보낸다
--      (알림 글은 DB 기록으로 만들므로 점주 기기가 임의의 글을 보낼 수 없다)

-- ───────── 1. 예전 상호 칸 ─────────
alter table public.stores add column if not exists prev_name text;
alter table public.stores add column if not exists name_changed_at timestamptz;
grant select (prev_name, name_changed_at) on public.stores to anon, authenticated;
-- (점주가 직접 고칠 수는 없다: update 권한을 주지 않고 아래 트리거만 채운다)

create or replace function public.stores_track_name()
returns trigger
language plpgsql
as $$
begin
  if new.name is distinct from old.name then
    new.prev_name := old.name;
    new.name_changed_at := now();
  end if;
  return new;
end;
$$;
drop trigger if exists stores_track_name on public.stores;
create trigger stores_track_name before update of name on public.stores
  for each row execute function public.stores_track_name();

-- ───────── 2. 변경 기록 ─────────
create table if not exists public.store_changes (
  id bigint generated always as identity primary key,
  store_id uuid not null references public.stores(id) on delete cascade,
  field text not null check (field in ('name', 'category', 'area')),
  old_value text,
  new_value text,
  created_at timestamptz not null default now(),
  notified_at timestamptz
);
alter table public.store_changes enable row level security;
-- 정책 없음: 아래 함수(security definer)로만 읽고 쓴다
revoke all on public.store_changes from anon, authenticated;

create or replace function public.stores_log_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.name is distinct from old.name then
    insert into public.store_changes(store_id, field, old_value, new_value) values (new.id, 'name', old.name, new.name);
  end if;
  if new.category is distinct from old.category then
    insert into public.store_changes(store_id, field, old_value, new_value) values (new.id, 'category', old.category::text, new.category::text);
  end if;
  if new.area is distinct from old.area then
    insert into public.store_changes(store_id, field, old_value, new_value) values (new.id, 'area', old.area, new.area);
  end if;
  return null;
end;
$$;
drop trigger if exists stores_log_change on public.stores;
create trigger stores_log_change after update of name, category, area on public.stores
  for each row execute function public.stores_log_change();

-- ───────── 3. 운영자 알림 대상 ─────────
-- 내 가게의 '아직 안 알린, 30분 안의' 변경 기록을 꺼내 notified_at 을 찍고,
-- 운영자 기기 알림 주소와 함께 돌려준다. 변경이 없으면 빈 결과.
create or replace function public.claim_store_change_targets(p_store_id uuid)
returns table (endpoint text, p256dh text, auth text, store_name text, changes jsonb)
language plpgsql
security definer
set search_path = public
as $$
#variable_conflict use_column
declare
  s record;
  ch jsonb;
begin
  select st.id, st.name, st.owner_id into s from public.stores st where st.id = p_store_id;
  if not found or s.owner_id is distinct from auth.uid() then
    raise exception '내 가게만 알릴 수 있어요';
  end if;

  with picked as (
    update public.store_changes c
       set notified_at = now()
     where c.store_id = p_store_id and c.notified_at is null and c.created_at > now() - interval '30 minutes'
    returning c.id, c.field, c.old_value, c.new_value
  )
  select jsonb_agg(jsonb_build_object('field', field, 'from', old_value, 'to', new_value) order by id) into ch from picked;

  if ch is null then
    return;
  end if;

  return query
    select ps.endpoint, ps.p256dh, ps.auth, s.name::text, ch
      from public.profiles p
      join public.push_subscriptions ps on ps.user_id = p.id
     where p.role = 'admin';
end;
$$;
revoke all on function public.claim_store_change_targets(uuid) from public, anon;
grant execute on function public.claim_store_change_targets(uuid) to authenticated;
