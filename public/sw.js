// 마감할인 서비스워커 — 웹 푸시 수신과 알림 클릭 처리
// 서버(다음 단계: Supabase Edge Function)가 보내는 payload 형식:
// { "title": "뱃터 동네빵집 마감할인", "body": "빵 5개 묶음 9,000원", "url": "/deals/<id>" }

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let data = { title: "마감할인", body: "찜한 가게에 새 마감할인이 올라왔어요", url: "/" };
  try {
    if (event.data) data = { ...data, ...event.data.json() };
  } catch (_) {
    if (event.data) data.body = event.data.text();
  }
  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: "/icons/magam-v2-192.png",
      badge: "/icons/magam-v2-badge-tile-96.png",
      tag: data.url, // 같은 할인 알림이 여러 번 쌓이지 않게
      vibrate: [120, 60, 120],
      data: { url: data.url },
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "/";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if ("focus" in client) {
          client.navigate(url);
          return client.focus();
        }
      }
      return self.clients.openWindow(url);
    })
  );
});
