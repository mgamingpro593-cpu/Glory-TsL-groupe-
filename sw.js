// GLORY TSL GROUP - Service worker (affichage des notifications)
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));

// Notifications push (envoyées depuis le panneau administrateur)
self.addEventListener("push", event => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; } catch (e) { /* ignoré */ }
  const n = d.notification || {};
  const data = d.data || {};
  const title = data.title || n.title || "GLORY TSL GROUP";
  event.waitUntil(self.registration.showNotification(title, {
    body: data.body || n.body || "",
    icon: "https://i.ibb.co/Dg5FfM9X/1795905523378.jpg",
    data: { url: data.url || "./" }
  }));
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  const target = (event.notification.data && event.notification.data.url) || "./";

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(list => {
      for (const client of list) {
        if ("focus" in client) {
          client.navigate(target);
          return client.focus();
        }
      }
      return self.clients.openWindow(target);
    })
  );
});
