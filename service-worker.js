
const CACHE_NAME = "fineducation-v2";

const OFFLINE_URL = "./offline.html";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(["./", OFFLINE_URL]);
    })
  );

  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );

  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  event.respondWith(
    fetch(event.request).then(async (response) => {
      if (event.request.mode !== "navigate" || !response.ok) return response;
      const page = await response.text();
      const styleLink = '<link rel="stylesheet" href="./app-ui.css?v=2">';
      const bottomNav = '<nav class="fin-bottom-nav" aria-label="App navigation"><button type="button" class="active" data-target="home"><span class="fin-nav-icon">⌂</span><span>Home</span></button><button type="button" data-target="products"><span class="fin-nav-icon">▦</span><span>Products</span></button><button type="button" data-target="about"><span class="fin-nav-icon">◎</span><span>About</span></button><button type="button" data-target="admin-login"><span class="fin-nav-icon">♙</span><span>Admin</span></button></nav><script>document.addEventListener("click",function(e){const b=e.target.closest(".fin-bottom-nav button");if(!b)return;document.querySelectorAll(".fin-bottom-nav button").forEach(x=>x.classList.remove("active"));b.classList.add("active");const s=document.getElementById(b.dataset.target);if(s)s.scrollIntoView({behavior:"smooth",block:"start"});});</script>';
      const updated = page.includes("</head>") ? page.replace("</head>", styleLink + "</head>") : page;
      const finalPage = updated.includes("</body>") ? updated.replace("</body>", bottomNav + "</body>") : updated;
      const headers = new Headers(response.headers);
      headers.delete("content-length");
      headers.set("Content-Type", "text/html; charset=utf-8");
      return new Response(finalPage, { status: response.status, statusText: response.statusText, headers });
    }).catch(async () => {
      const cached = await caches.match(event.request);
      if (cached) return cached;
      if (event.request.mode === "navigate") {
        return (await caches.match(OFFLINE_URL)) || new Response("You are offline. Please reconnect to the internet.", {
          headers: { "Content-Type": "text/plain; charset=utf-8" }
        });
      }
      return Response.error();
    })
  );
});
