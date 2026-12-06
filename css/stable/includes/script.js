(function () {
    var timerId = null;
    var cacheWaitActive = false;
    var jailbreakRunning = false;
    var label = document.getElementById('autoJbLabel');
    var checkbox = document.getElementById('autoJbInput');
    var jailbreakButton = document.getElementById('jeilbrek');
    var reloadButton = document.getElementById('reloadBtn');
    var uaElement = document.getElementById('UA');
    var output = document.getElementById('console');
    var netctrlRadio = document.getElementById('netctrl-exploit');
    var lapseRadio = document.getElementById('lapse-exploit');
    var form = document.getElementById('kernel-options');
    var autoStarted = false;

    function storageGet(name, fallback) {
        try {
            var value = localStorage.getItem(name);
            return value === null ? fallback : value;
        } catch (error) {
            return fallback;
        }
    }

    function storageSet(name, value) {
        try {
            localStorage.setItem(name, String(value));
        } catch (error) {}
    }

    var storedChain = storageGet('exploitChain', 'lapse');
    window.exploitChain =
        storedChain === 'netctrl' ? 'netctrl' : 'lapse';
    var autoJbValue = storageGet('autoJb', 'true') === 'true';

    function detectSupportedPS4() {
        var ua = navigator.userAgent;
        if (!/PlayStation 4/i.test(ua) ||
            /PlayStation 5/i.test(ua)) {
            return false;
        }

        var match = ua.match(
            /PlayStation\s+4[\/ ](\d+)\.(\d+)/
        );
        if (!match) return false;

        var major = parseInt(match[1], 10);
        var minor = parseInt(match[2], 10);
        return major >= 6 &&
            (major < 11 || (major === 11 && minor <= 2));
    }

    function appendOutput(message) {
        if (!output) return;
        output.textContent += '\n' + message;
        output.scrollTop = output.scrollHeight;
    }

    function stopCountdown() {
        if (timerId !== null) {
            clearInterval(timerId);
            timerId = null;
        }
        if (!jailbreakRunning) {
            label.textContent = window.hkT('Otomatik başlat');
        }
    }

    function runJailbreak() {
        if (jailbreakRunning) return;
        jailbreakRunning = true;
        stopCountdown();
        jailbreakButton.disabled = true;
        label.textContent = window.hkT('İşlem yapılıyor');

        Promise.resolve()
            .then(function () {
                return doJb();
            })
            .then(function () {
                label.textContent = window.hkT('Tamamlandı');
            })
            .catch(function (error) {
                var message = error && error.message ?
                    error.message : String(error);
                appendOutput('[-] ' + message);
                appendOutput('[-] Yeniden denemeden önce tarayıcıyı tamamen kapatın. Sorun tekrarlanırsa konsolu yeniden başlatın.');
                label.textContent =
                    window.hkT('İşlem başarısız — tarayıcıyı tamamen kapatıp yeniden açın');
            });
    }

    function jailbreakCountdown() {
        stopCountdown();
        var countdown = 5;
        label.textContent =
            window.hkT('Otomatik başlatmaya kalan süre: ' + countdown);

        timerId = setInterval(function () {
            countdown -= 1;
            label.textContent =
                window.hkT('Otomatik başlatmaya kalan süre: ' + countdown);

            if (countdown <= 0) {
                clearInterval(timerId);
                timerId = null;
                runJailbreak();
            }
        }, 1000);
    }

    function beginAutoJailbreak() {
        if (autoStarted || jailbreakRunning ||
            jailbreakButton.disabled || !checkbox.checked) {
            return;
        }

        autoStarted = true;
        jailbreakCountdown();
    }

    function startAutoJb() {
        if (cacheWaitActive || jailbreakRunning ||
            jailbreakButton.disabled || !checkbox.checked) {
            return;
        }

        var cache = window.applicationCache;
        var hasManifest =
            document.documentElement.hasAttribute('manifest');
        if (!cache || !hasManifest) {
            beginAutoJailbreak();
            return;
        }

        cacheWaitActive = true;
        var finished = false;
        var watchdog = null;
        var reloadScheduled = false;

        function clearWatchdog() {
            if (watchdog !== null) {
                clearTimeout(watchdog);
                watchdog = null;
            }
        }

        function detach() {
            clearWatchdog();
            cache.removeEventListener(
                'downloading', onDownloading, false
            );
            cache.removeEventListener(
                'progress', onProgress, false
            );
            cache.removeEventListener(
                'cached', onCached, false
            );
            cache.removeEventListener(
                'noupdate', onReady, false
            );
            cache.removeEventListener(
                'updateready', onUpdate, false
            );
            cache.removeEventListener(
                'error', onError, false
            );
            cache.removeEventListener(
                'obsolete', onObsolete, false
            );
        }

        function finish() {
            if (finished) return;
            finished = true;
            cacheWaitActive = false;
            detach();
        }

        function onDownloading() {
            if (jailbreakRunning) return;
            clearWatchdog();
            autoStarted = false;
            stopCountdown();
            label.textContent =
                window.hkT('Çevrimdışı önbellek kuruluyor...');
        }

        function onProgress(event) {
            if (jailbreakRunning) return;
            clearWatchdog();
            if (event && event.total > 0) {
                label.textContent =
                    window.hkT('Çevrimdışı önbellek kuruluyor: ' +
                    Math.round(event.loaded / event.total * 100) +
                    '%');
            }
        }

        function onReady() {
            if (jailbreakRunning) return;
            finish();
            beginAutoJailbreak();
        }

        function onCached() {
            if (jailbreakRunning) return;
            reloadForCleanStart(
                'Önbellek kuruldu — temiz başlangıç için sayfa yenileniyor...',
                false
            );
        }

        function onUpdate() {
            if (jailbreakRunning) return;
            reloadForCleanStart(
                'Önbellek güncellendi — temiz başlangıç için sayfa yenileniyor...',
                true
            );
        }

        function onError() {
            if (jailbreakRunning) return;

            if (cache.status === cache.UPDATEREADY) {
                onUpdate();
                return;
            }
            if (cache.status === cache.IDLE) {
                finish();
                beginAutoJailbreak();
                return;
            }

            finish();
            stopCountdown();
            label.textContent =
                window.hkT('Önbellek hatası — yeniden deneyin');
        }

        function onObsolete() {
            if (jailbreakRunning) return;
            finish();
            stopCountdown();
            label.textContent =
                window.hkT('Önbellek güncel değil — tarayıcı verilerini temizleyip sayfayı yenileyin');
        }

        function reloadForCleanStart(message, swapCache) {
            if (jailbreakRunning || reloadScheduled) return;
            reloadScheduled = true;
            finish();
            if (swapCache) {
                try {
                    cache.swapCache();
                } catch (error) {}
            }

            label.textContent = window.hkT(message);
            setTimeout(function () {
                window.location.reload();
            }, 750);
        }

        function armWatchdog() {
            clearWatchdog();
            watchdog = setTimeout(function () {
                if (cache.status === cache.UPDATEREADY) {
                    onUpdate();
                } else if (cache.status === cache.IDLE) {
                    finish();
                    beginAutoJailbreak();
                } else if (cache.status === cache.DOWNLOADING ||
                           cache.status === cache.CHECKING || cache.status === cache.UNCACHED) {
                    armWatchdog();
                } else {
                    onError();
                }
            }, 60000);
        }

        cache.addEventListener(
            'downloading', onDownloading, false
        );
        cache.addEventListener('progress', onProgress, false);
        cache.addEventListener('cached', onCached, false);
        cache.addEventListener('noupdate', onReady, false);
        cache.addEventListener(
            'updateready', onUpdate, false
        );
        cache.addEventListener('error', onError, false);
        cache.addEventListener(
            'obsolete', onObsolete, false
        );

        if (cache.status === cache.UPDATEREADY) {
            onUpdate();
        } else if (cache.status === cache.IDLE) {
            finish();
            beginAutoJailbreak();
        } else if (cache.status === cache.CHECKING ||
                   cache.status === cache.DOWNLOADING ||
                   cache.status === cache.UNCACHED) {
            label.textContent =
                window.hkT('Çevrimdışı önbellek bekleniyor...');
            armWatchdog();
        } else {
            finish();
            beginAutoJailbreak();
        }
    }

    if (uaElement) {
        uaElement.textContent =
            window.hkT('Tarayıcı: ' + navigator.userAgent);
    }

    if (!detectSupportedPS4()) {
        checkbox.checked = false;
        checkbox.disabled = true;
        jailbreakButton.disabled = true;
        label.textContent =
            (window.hkT(/PlayStation\s+4[\/ ]/i.test(navigator.userAgent) ? "Bu sistem sürümü desteklenmiyor — işlem durduruldu" : "Bu sayfayı PS4 tarayıcısında açın"));
        appendOutput(
            '[-] Bu sayfa yalnızca PS4 6.00–11.02 sistem sürümlerini destekler.'
        );
        return;
    }

    if (window.exploitChain === 'netctrl') {
        netctrlRadio.checked = true;
    } else {
        lapseRadio.checked = true;
    }
    checkbox.checked = autoJbValue;

    form.addEventListener('change', function (event) {
        if (event.target &&
            (event.target.value === 'lapse' ||
             event.target.value === 'netctrl')) {
            window.exploitChain = event.target.value;
            storageSet('exploitChain', window.exploitChain);
        }
    });

    jailbreakButton.addEventListener('click', function () {
        runJailbreak();
    });

    reloadButton.addEventListener('click', function () {
        stopCountdown();
        window.location.reload();
    });

    checkbox.addEventListener('change', function () {
        storageSet('autoJb', checkbox.checked);
        if (checkbox.checked) {
            autoStarted = false;
            startAutoJb();
        } else {
            autoStarted = false;
            stopCountdown();
        }
    });

    if (autoJbValue) startAutoJb();
}());