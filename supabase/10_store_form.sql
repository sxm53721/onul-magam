-- 마감할인 10단계: 가게 등록 칸 정리 (영업시간 여는·닫는 시각, 찾아오는 길)
-- 09_stats.sql 다음에 실행. 여러 번 실행해도 안전.
-- ⚠ 이 SQL 을 먼저 실행한 뒤에 코드를 배포한다 (새 코드가 이 칸들을 읽기 때문).
--
-- open_time / close_time : 다이얼로 고른 시각. close_time < open_time 이면 다음날 새벽까지 영업(예: 17:00~02:00)
-- hours                  : 예전 글자 칸. 화면 표시용으로 계속 함께 저장한다(예: "09:00~21:00")
-- landmark               : 찾아오는 길(선택). 예: "하늘도시 GS25 옆, 1층"
-- phone                  : 이제 숫자만 저장한다(화면에서 하이픈을 붙여 보여 줌). 예전 하이픈 데이터도 그대로 둔다.

alter table public.stores add column if not exists open_time time;
alter table public.stores add column if not exists close_time time;
alter table public.stores add column if not exists landmark text;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'stores_landmark_len') then
    alter table public.stores add constraint stores_landmark_len check (landmark is null or char_length(landmark) <= 40);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'stores_hours_pair') then
    -- 둘 다 있거나 둘 다 없거나
    alter table public.stores add constraint stores_hours_pair check ((open_time is null) = (close_time is null));
  end if;
end $$;

-- 칸 단위 권한 (05_admin.sql 이 stores 를 칸 단위 SELECT 로 바꿨으므로 새 칸도 열어 준다)
grant select (open_time, close_time, landmark) on public.stores to anon, authenticated;
grant update (open_time, close_time, landmark) on public.stores to authenticated;

-- 운영자 승인 화면에 찾아오는 길도 보이게
drop function if exists public.admin_list_stores();
create function public.admin_list_stores()
returns table (
  id uuid,
  name text,
  category public.store_category,
  area text,
  address text,
  phone text,
  hours text,
  landmark text,
  business_no text,
  status public.store_status,
  created_at timestamptz,
  reviewed_at timestamptz,
  owner_has_push boolean,
  owner_is_anonymous boolean
)
language plpgsql
stable
security definer
set search_path = public
as $$
#variable_conflict use_column
begin
  if not public.is_admin() then
    raise exception '운영자만 볼 수 있어요';
  end if;
  return query
    select s.id, s.name, s.category, s.area, s.address, s.phone, s.hours, s.landmark, s.business_no,
           s.status, s.created_at, s.reviewed_at,
           exists (select 1 from public.push_subscriptions ps where ps.user_id = s.owner_id),
           coalesce((select u.is_anonymous from auth.users u where u.id = s.owner_id), true)
      from public.stores s
     where s.owner_id is not null
     order by (s.status = 'pending') desc, s.created_at desc;
end;
$$;
revoke all on function public.admin_list_stores() from public, anon;
grant execute on function public.admin_list_stores() to authenticated;
