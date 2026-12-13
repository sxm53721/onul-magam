-- 마감할인 12단계: 업종·동네 목록 바꾸기 (2026-12-13)
-- 11 다음에 실행. 여러 번 실행해도 안전. 코드 배포(push) 전에 실행한다.
--
-- 업종 (화면 순서): 회/초밥 · 과일 · 채소 · 빵 · 떡 · 밥 · 기타
--   DB 값은 그대로 두고(sashimi 는 화면 이름만 '횟집' → '회/초밥'), 새 값 meal(밥)·etc(기타)를 추가한다.
-- 동네 (화면 순서): 하늘도시 · 공항신도시 · 전소 · 중산동 · 운서동 · 운남동 · 운북동
--   이미 등록된 가게의 예전 동네 이름을 새 이름으로 옮긴다.

-- 1. 업종 값 추가
alter type public.store_category add value if not exists 'meal';
alter type public.store_category add value if not exists 'etc';

-- 2. 동네 이름 옮기기
update public.stores set area = '하늘도시'   where area = '영종하늘도시';
update public.stores set area = '공항신도시' where area = '삼목·공항신도시';
update public.stores set area = '중산동'     where area = '구읍뱃터';

-- 3. 확인: 아래 7개 중 하나가 아닌 동네가 남아 있으면 운영자가 직접 고친다
select id, name, area from public.stores
 where area not in ('하늘도시', '공항신도시', '전소', '중산동', '운서동', '운남동', '운북동');
