(function(){
var match=/PlayStation\s+4[\/ ;]+(\d+\.\d{2})(?!\d)/i.exec(navigator.userAgent||'');
if(!match || match[1] !== '14.02'){
document.getElementById('pick').style.display='none';
document.getElementById('heading').textContent=window.hkT(match?'Bu sayfa PS4 14.02 içindir.':'PS4 tarayıcısında açın');
document.getElementById('device-note').textContent=window.hkT(match?'Algılanan sürüm: '+match[1]+'. Sürüm seçimine dönerek uygun sayfayı aç.':'Bu adresi PS4 14.02 konsolunun internet tarayıcısında aç. Bilgisayar veya telefonda işlem başlatılmaz.');
return;
}
document.getElementById('device-note').textContent=window.hkT('PS4 14.02 algılandı. Dosyalar hazır olduğunda işlem başlayacak.');
/* The landing page: pick a payload, then start the run.
 *
 * Leaving this page has to be a real navigation from it -- the referrer guard
 * in jb.js arms the chain only when the run page was reached from here. */

var TARGET = {
  goldhen: "afterglow=run&mode=goldhen",
};

var AUTOSTART_SECONDS = 5;
var STORE_KEY = "halkent.1402.choice";

var form = document.getElementById("pick");
var autoBox = document.getElementById("auto");
var countEl = document.getElementById("count");
var cacheEl = document.getElementById("cache");
var ticker = null;
var waitingForCache = false;
var gone = false;

/* Only a completed AppCache may start the next page. A failed online
 * update can still leave a usable installed cache (IDLE). */
var appCache = (function () {
  try { return window.applicationCache || null; } catch (e) { return null; }
})();

function cacheReady() {
  return appCache && appCache.status === appCache.IDLE;
}

/* UPDATEREADY used to print "reopen this page" and leave it at that -- while
   the autostart clock kept running and navigated with the files the page had
   loaded with, which are the OLD ones. On a console that is not a hint anyone
   can act on: there is no keyboard here, and nobody retypes a URL with a
   controller. So swap the cache and reload, which is what reopening the page
   would have done.
   The timestamp guard, not a once-per-session flag: a second update later in
   the same session must still be picked up, and two reloads inside ten
   seconds would be a loop. */
var SWAP_KEY = "halkent.1402.swapped";

function swapAndReload() {
  var last = 0;
  try { last = parseInt(sessionStorage.getItem(SWAP_KEY) || "0", 10) || 0; } catch (e) {}
  if (Date.now() - last < 10000) return false;
  try { sessionStorage.setItem(SWAP_KEY, String(Date.now())); } catch (e) {}
  try { appCache.swapCache(); } catch (e) {}
  location.reload();
  return true;
}

function cacheNote() {
  if (!cacheEl) return;
  if (!appCache) { cacheEl.textContent = window.hkT("Çevrimdışı önbellek kullanılamıyor."); return; }
  var text = appCache.status === appCache.IDLE ? "Çevrimdışı dosyalar hazır." : "";
  try {
    if (appCache.status === appCache.UNCACHED) text = "Çevrimdışı dosyalar kurulmamış. İnternet açıkken sayfayı yenileyin.";
    else if (appCache.status === appCache.CHECKING) text = "Güncellemeler kontrol ediliyor";
    else if (appCache.status === appCache.DOWNLOADING) text = "Dosyalar indiriliyor — lütfen bekle";
    else if (appCache.status === appCache.UPDATEREADY) text = "Yeni sürüm hazır — sayfa yenileniyor";
    else if (appCache.status === appCache.OBSOLETE) text = "Önbellek kullanılamıyor — internet bağlantısı gerekiyor";
  } catch (e) {}
  cacheEl.textContent = window.hkT(text);
}

function cacheChanged(event) {
  cacheNote();
  if (event && event.type === 'progress' && event.total > 0 && cacheEl) {
    cacheEl.textContent = window.hkT('Çevrimdışı dosyalar kaydediliyor: %') +
      Math.round(event.loaded / event.total * 100);
  }
  /* A newer build is on disk. Take it before anything starts. */
  try {
    if (appCache && appCache.status === appCache.UPDATEREADY) {
      stopClock();
      cacheNote();
      if (swapAndReload()) return;
    }
  } catch (e) {}
  /* Someone pressed start while the files were still coming down. Go now
     that they are here, rather than making them press again. */
  if (waitingForCache && cacheReady()) {
    waitingForCache = false;
    start();
  }
}

if (appCache) {
  var events = ["checking", "downloading", "progress", "cached", "noupdate",
                "updateready", "error", "obsolete"];
  for (var e = 0; e < events.length; e++) {
    try { appCache.addEventListener(events[e], cacheChanged, false); } catch (err) {}
  }
}

/* The choice is remembered in localStorage, not by any HTTP cache: cache
   headers decide whether a file is fetched again, never what the page
   remembers. Both accessors are guarded, because storage can be unavailable
   or throw outright, and the page has to work either way. */
function remember() {
  try {
    localStorage.setItem(
      STORE_KEY,
      JSON.stringify({ payload: picked(), autostart: autoBox.checked }),
    );
  } catch (e) {}
}

function restore() {
  var saved = null;
  try {
    saved = JSON.parse(localStorage.getItem(STORE_KEY) || "null");
  } catch (e) {}
  if (!saved) return;

  if (saved.payload && TARGET[saved.payload]) {
    var radio = form.querySelector(
      'input[name="payload"][value="' + saved.payload + '"]',
    );
    if (radio) radio.checked = true;
  }
  if (typeof saved.autostart === "boolean") autoBox.checked = saved.autostart;
}

function picked() {
  var radio = form.querySelector('input[name="payload"]:checked');
  return radio ? radio.value : "goldhen";
}

function start() {
  stopClock();
  /* Take an installed update before starting. If a reload was just requested,
     remain here rather than mixing the current page with the newer files. */
  try {
    if (appCache && appCache.status === appCache.UPDATEREADY) {
      if (swapAndReload()) return;
    }
  } catch (e) {}
  if (!cacheReady()) {
    waitingForCache = true;
    countEl.textContent = window.hkT("Çevrimdışı dosyalar tamamlanmadan işlem başlatılmaz. İnternet açıkken bu sayfada bekleyin.");
    cacheNote();
    return;
  }
  go();
}

function go() {
  if (gone) return;
  gone = true;
  location.href = "jb.html?" + TARGET[picked()];
}

function stopClock() {
  if (ticker !== null) {
    clearInterval(ticker);
    ticker = null;
  }
  countEl.textContent = window.hkT("");
}

function startClock() {
  var left = AUTOSTART_SECONDS;
  countEl.textContent = window.hkT(left + " saniye sonra işlem başlayacak");
  ticker = setInterval(function () {
    left -= 1;
    if (left <= 0) {
      start();
      return;
    }
    countEl.textContent = window.hkT(left + " saniye sonra işlem başlayacak");
  }, 1000);
}

form.addEventListener("submit", function (ev) {
  ev.preventDefault();
  start();
});

form.addEventListener("change", function (ev) {
  remember();
  if (ev.target === autoBox) {
    if (autoBox.checked) startClock();
    else stopClock();
    return;
  }
  /* Switching payload while the clock runs restarts it, so what is counting
     down is always what is actually selected. */
  if (ev.target.name === "payload" && autoBox.checked) {
    stopClock();
    startClock();
  }
});

restore();
cacheNote();
if (autoBox.checked) startClock();

})();
