
const CACHE_NAME = "fineducation-v16";

const OFFLINE_URL = "./offline.html";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(["./", OFFLINE_URL, "./app-ui.css?v=12", "./language.js?v=3", "./forces-pension-rules.js?v=1", "./forces-pension-calculations.js?v=1", "./forces-pension.js?v=2", "./money-jar/money-jar.css?v=1", "./money-jar/money-jar-config.js?v=1", "./money-jar/money-jar-model.js?v=1", "./money-jar/money-jar-mock-adapters.js?v=1", "./money-jar/money-jar.js?v=1", "./money-jar/money-jar-phase2.js?v=1"]);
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
      const styleLink = '<link rel="stylesheet" href="./app-ui.css?v=12">';
      const bottomNav = '<nav class="fin-bottom-nav" aria-label="App navigation"><button type="button" class="active" data-target="home"><span class="fin-nav-icon">⌂</span><span>Home</span></button><button type="button" data-target="products"><span class="fin-nav-icon">▦</span><span>Products</span></button><button type="button" data-target="about"><span class="fin-nav-icon">◎</span><span>About</span></button><button type="button" data-target="admin-login"><span class="fin-nav-icon">♙</span><span>Admin</span></button><button type="button" data-target="money-jar"><span class="fin-nav-icon">🫙</span><span>Money Jar</span></button></nav><script>(function(){document.addEventListener("DOMContentLoaded",function(){document.body.classList.add("has-fin-bottom-nav");const main=document.querySelector("main");const about=document.getElementById("about");const admin=document.getElementById("admin-login");const dash=document.getElementById("admin-dashboard");if(dash&&admin&&!admin.contains(dash))admin.appendChild(dash);if(main&&about){const notice=Array.from(main.children).find(function(el){return el!==about&&el.textContent.trim().startsWith("Important:");});if(notice)about.appendChild(notice);}function active(id){const homeId=(id==="financial-calculators"||id==="monthly-planner")?"home":id;document.querySelectorAll(".fin-bottom-nav button").forEach(function(b){b.classList.toggle("active",b.dataset.target===homeId);});}active((location.hash||"#home").slice(1));document.addEventListener("click",function(e){const b=e.target.closest(".fin-bottom-nav button");if(b&&window.showSection)window.showSection(b.dataset.target);});});})();</script>'
      const updated = page.includes("</head>") ? page.replace("</head>", (page.includes("app-ui.css") ? "" : styleLink) + "</head>") : page;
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
