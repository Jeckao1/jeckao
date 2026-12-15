var CACHE_NAME = "rotina-shell-v5";
var SHELL_FILES = [
  "./SucessoApp.html",
  "./manifest.webmanifest",
  "./rotina-icon.svg",
  "./semanas.js",
  "./assuntos.js",
  "./desafios.js"
];

self.addEventListener("install", function(event){
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(function(cache){ return cache.addAll(SHELL_FILES); })
      .then(function(){ return self.skipWaiting(); })
      .catch(function(error){
        console.error("Não foi possível preparar o cache estático do app:",error);
        throw error;
      })
  );
});

self.addEventListener("activate", function(event){
  event.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.filter(function(key){
        return key.indexOf("rotina-shell-") === 0 && key !== CACHE_NAME;
      }).map(function(key){ return caches.delete(key); }));
    }).then(function(){ return self.clients.claim(); }).catch(function(error){
      console.error("Não foi possível ativar o cache do app:",error);
      throw error;
    })
  );
});

self.addEventListener("fetch", function(event){
  var request = event.request;
  if(request.method !== "GET") return;
  var requestUrl = new URL(request.url);
  if(requestUrl.origin !== self.location.origin) return;

  var appUrl = new URL("./SucessoApp.html",self.registration.scope);
  var staticUrl = SHELL_FILES.map(function(path){ return new URL(path,self.registration.scope); })
    .find(function(url){ return url.pathname === requestUrl.pathname; });
  if(request.mode !== "navigate" && !staticUrl) return;
  if(request.mode === "navigate" && requestUrl.pathname !== appUrl.pathname) return;

  var cacheKey = request.mode === "navigate" ? appUrl.href : staticUrl.href;
  event.respondWith(
    fetch(request).then(function(response){
      if(!response.ok) return response;
      return caches.open(CACHE_NAME).then(function(cache){
        return cache.put(cacheKey,response.clone()).then(function(){ return response; },function(error){
          console.error("Não foi possível atualizar um recurso estático no cache:",error);
          return response;
        });
      });
    },function(networkError){
      return caches.match(cacheKey).then(function(cached){
        if(cached) return cached;
        console.error("O recurso do app não está disponível online nem no cache:",request.url,networkError);
        throw networkError;
      });
    })
  );
});

self.addEventListener("notificationclick", function(event){
  event.notification.close();
  event.waitUntil(self.clients.matchAll({ type:"window" }).then(function(list){
    if(list.length) return list[0].focus();
    return self.clients.openWindow("./SucessoApp.html");
  }));
});
