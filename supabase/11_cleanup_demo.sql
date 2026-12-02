-- 마감할인 11단계: 예시 데이터 정리 (파일럿 시작 전에 한 번)
-- 03_seed_demo.sql 로 넣은 '(예시)' 가게 4곳과 그 할인을 지운다. 실제 가게(주인이 있는 가게)는 건드리지 않는다.
-- 여러 번 실행해도 안전. 지우기 전에 아래 1번 결과로 무엇이 지워질지 먼저 확인할 수 있다.

-- 1. 지워질 가게 확인 (주인 없는 가게 = 예시)
select id, name, (select count(*) from public.deals d where d.store_id = s.id) as deals
  from public.stores s
 where s.owner_id is null;

-- 2. 지우기 (할인·찜은 가게와 함께 자동 삭제)
delete from public.stores where owner_id is null;

-- 3. 남은 가게 확인 (실제 가게만 남아야 함)
select name, status from public.stores order by created_at;
