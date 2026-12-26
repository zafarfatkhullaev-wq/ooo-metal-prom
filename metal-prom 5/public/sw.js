self.addEventListener("install", (event) =>
  event.waitUntil(
    caches.open("mp-v1").then((c) => c.addAll(["/mark.svg", "/factory.png"])),
  ),
);
self.addEventListener("fetch", (event) => {
  if (
    ["/mark.svg", "/factory.png"].includes(new URL(event.request.url).pathname)
  )
    event.respondWith(
      caches.match(event.request).then((r) => r || fetch(event.request)),
    );
});
