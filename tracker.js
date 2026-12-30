/**
 * Smart Visitor & Click Stream Telemetry Tracker
 * Privacy-friendly, cookieless, zero raw PII, smart bot filtering,
 * persistent anonymous visitor ID, OS/Browser parsing, Place mapping,
 * and Cloudflare Worker edge geo-enrichment (/geo).
 */
(function() {
  'use strict';

  // 0. Complete exclusion guards
  if (window.self !== window.top) return;

  var host = (window.location.hostname || '').toLowerCase();
  if (!host || host === 'localhost' || host === '127.0.0.1' || host === '::1' || host === '0.0.0.0' || window.location.protocol === 'file:') {
    return;
  }

  var searchStr = (window.location.search || '').toLowerCase();
  if (searchStr.includes('ops=') || searchStr.includes('case=') || searchStr.includes('autotest=') || searchStr.includes('test=')) {
    return;
  }
  if (document.documentElement.classList.contains('ops-embed') || (document.body && document.body.classList.contains('ops-embed'))) {
    return;
  }
  if (window.jbTrackerDisabled) return;

  var DEFAULT_WEBHOOK_URL = 'https://script.google.com/macros/s/AKfycbwuAYhDnph3cRrdCs-SfE-EnhlWLjNR8xuw_F-QOitWjU8vB697TCl9qtFwARo4ZYpchg/exec';
  var WORKER_GEO_URL = 'https://jb-intel-bot-api.jeraldbenny04-c7a.workers.dev/geo';

  function getWebhookUrl() {
    try {
      return localStorage.getItem('digiplay_webhook_url') || DEFAULT_WEBHOOK_URL;
    } catch (e) {
      return DEFAULT_WEBHOOK_URL;
    }
  }

  // 1. Smart Bot & Crawler Detection
  function isBot() {
    try {
      if (navigator.webdriver) return true;
      if (window.document.documentElement.getAttribute('webdriver')) return true;
      if (window.callPhantom || window._phantom) return true;

      var ua = (navigator.userAgent || '').toLowerCase();
      var botTokens = [
        'bot', 'spider', 'crawler', 'headless', 'lighthouse',
        'semrush', 'ahrefs', 'bytespider', 'yandex', 'baidu',
        'slurp', 'mediapartners', 'feedfetcher', 'preview'
      ];
      for (var i = 0; i < botTokens.length; i++) {
        if (ua.indexOf(botTokens[i]) !== -1) return true;
      }
    } catch (e) {}
    return false;
  }

  // 2. Persistent Anonymous Visitor & Session Identity
  function getSessionId() {
    try {
      var sid = sessionStorage.getItem('jb_trk_sid');
      if (!sid) {
        sid = 's_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 6);
        sessionStorage.setItem('jb_trk_sid', sid);
      }
      return sid;
    } catch (e) {
      return 's_' + Date.now().toString(36);
    }
  }

  function getVisitorMeta() {
    var vid = '';
    var visitCount = 1;
    var returning = false;
    try {
      vid = localStorage.getItem('jb_vid') || '';
      if (!vid) {
        vid = 'v_' + Date.now().toString(36).slice(-5) + Math.random().toString(36).substring(2, 5);
        localStorage.setItem('jb_vid', vid);
        visitCount = 1;
        localStorage.setItem('jb_vcount', '1');
        sessionStorage.setItem('jb_visit_counted', '1');
      } else {
        visitCount = parseInt(localStorage.getItem('jb_vcount') || '1', 10) || 1;
        if (!sessionStorage.getItem('jb_visit_counted')) {
          visitCount += 1;
          localStorage.setItem('jb_vcount', String(visitCount));
          sessionStorage.setItem('jb_visit_counted', '1');
        }
        returning = visitCount > 1;
      }
    } catch (e) {
      vid = getSessionId().replace(/^s_/, 'v_');
    }
    return { visitorId: vid, visitCount: visitCount, returning: returning };
  }

  function getDigiPlayCallsign() {
    try {
      var raw = localStorage.getItem('digiplay_campaign_v1');
      if (raw) {
        var parsed = JSON.parse(raw);
        var name = (parsed && parsed.playerName ? String(parsed.playerName) : '').trim();
        if (name && name.toUpperCase() !== 'GUEST') {
          return name.replace(/[|]/g, '').substring(0, 20);
        }
      }
    } catch (e) {}
    return '';
  }

  // 3. Detailed Device, OS & Browser Detection
  function getDeviceDetails() {
    var ua = navigator.userAgent || '';
    var isTablet = /iPad|Tablet|PlayBook|Silk/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua) && window.innerWidth >= 768);
    var isMobile = !isTablet && /Android|webOS|iPhone|iPod|BlackBerry|IEMobile|Opera Mini|Mobile/i.test(ua);
    var formFactor = isTablet ? 'Tablet' : (isMobile ? 'Mobile' : 'Desktop');

    var os = 'Unknown OS';
    if (/Android/i.test(ua)) os = 'Android';
    else if (/iPhone|iPad|iPod/i.test(ua)) os = 'iOS';
    else if (/Windows/i.test(ua)) os = 'Windows';
    else if (/Mac OS X|Macintosh/i.test(ua)) os = 'macOS';
    else if (/CrOS/i.test(ua)) os = 'ChromeOS';
    else if (/Linux/i.test(ua)) os = 'Linux';

    var browser = 'Browser';
    if (/Edg\//i.test(ua)) browser = 'Edge';
    else if (/OPR\/|Opera/i.test(ua)) browser = 'Opera';
    else if (/Firefox\//i.test(ua)) browser = 'Firefox';
    else if (/SamsungBrowser/i.test(ua)) browser = 'Samsung';
    else if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) browser = 'Chrome';
    else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) browser = 'Safari';

    return {
      formFactor: formFactor,
      os: os,
      browser: browser,
      label: formFactor + ' (' + os + ' / ' + browser + ')'
    };
  }

  // 4. Clean Place & Referrer Mapping
  function getCleanPlace(pathname) {
    var p = (pathname || window.location.pathname || '/').toLowerCase();
    if (p.indexOf('/digiplay') !== -1) return 'DigiPlay';
    if (p.indexOf('/digilab') !== -1) return 'DigiLab';
    if (p.indexOf('/digifeed') !== -1) return 'DigiFeed';
    if (p.indexOf('/ops') !== -1) return 'Ops';
    return 'Main';
  }

  function getCleanReferrer() {
    try {
      var ref = document.referrer || '';
      if (!ref) return 'Direct';
      var refUrl = new URL(ref);
      if (refUrl.hostname === window.location.hostname) return 'Internal';
      return refUrl.hostname.replace(/^www\./, '');
    } catch (e) {
      return document.referrer ? 'External' : 'Direct';
    }
  }

  // 5. Cloudflare Worker Geo Enrichment (once per browser session, fast timeout)
  var cachedGeo = null;
  var geoPromise = null;

  function loadGeoOnce() {
    if (cachedGeo) return Promise.resolve(cachedGeo);
    if (geoPromise) return geoPromise;

    try {
      var stored = sessionStorage.getItem('jb_geo_cache');
      if (stored) {
        cachedGeo = JSON.parse(stored);
        return Promise.resolve(cachedGeo);
      }
    } catch (e) {}

    var fallbackTz = '';
    try { fallbackTz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}

    geoPromise = new Promise(function(resolve) {
      var done = false;
      function finish(g) {
        if (done) return;
        done = true;
        cachedGeo = g;
        try { sessionStorage.setItem('jb_geo_cache', JSON.stringify(g)); } catch (e) {}
        resolve(g);
      }

      var timer = setTimeout(function() {
        finish({ country: '', city: '', region: '', timezone: fallbackTz });
      }, 1100);

      try {
        fetch(WORKER_GEO_URL, { method: 'GET', mode: 'cors' })
          .then(function(r) { return r.ok ? r.json() : null; })
          .then(function(data) {
            clearTimeout(timer);
            if (data && (data.country || data.city)) {
              finish({
                country: String(data.country || '').replace(/[|]/g, ''),
                city: String(data.city || '').replace(/[|]/g, ''),
                region: String(data.region || '').replace(/[|]/g, ''),
                timezone: String(data.timezone || fallbackTz || '')
              });
            } else {
              finish({ country: '', city: '', region: '', timezone: fallbackTz });
            }
          })
          .catch(function() {
            clearTimeout(timer);
            finish({ country: '', city: '', region: '', timezone: fallbackTz });
          });
      } catch (e) {
        clearTimeout(timer);
        finish({ country: '', city: '', region: '', timezone: fallbackTz });
      }
    });

    return geoPromise;
  }

  // Pre-warm geo lookup immediately (runs in background, cached per session)
  loadGeoOnce();

  // Security: Rate limiting & session cap
  var lastEventTime = 0;
  var sessionEventCount = 0;
  var MAX_EVENTS_PER_SESSION = 40;
  var MIN_EVENT_INTERVAL_MS = 600;

  function buildLocationTag(geo) {
    if (!geo) return '';
    var parts = [];
    if (geo.city) parts.push(geo.city);
    if (geo.country) parts.push(geo.country);
    return parts.join(', ');
  }

  function dispatchEvent(eventData) {
    if (isBot()) return;
    if (window.self !== window.top) return;
    if (window.innerWidth === 0 && window.innerHeight === 0) return;

    var now = Date.now();
    if (now - lastEventTime < MIN_EVENT_INTERVAL_MS) return;
    if (sessionEventCount >= MAX_EVENTS_PER_SESSION) return;
    lastEventTime = now;
    sessionEventCount++;

    var endpoint = getWebhookUrl();
    if (!endpoint) return;

    var vMeta = getVisitorMeta();
    var sid = getSessionId();
    var dev = getDeviceDetails();
    var callsign = getDigiPlayCallsign();
    var geo = cachedGeo || {};
    var locTag = buildLocationTag(geo);
    var placeName = getCleanPlace(eventData.page);

    // Pack metadata compactly into sessionId so the 8-column Google Sheet preserves 100% of fields:
    // Format: v_<vid>|s_<sid>|<City, CC>|<new|ret>|<Callsign>
    var packedSession = [
      vMeta.visitorId,
      sid,
      locTag,
      vMeta.returning ? 'ret' : 'new',
      callsign
    ].join('|');

    var nowIso = new Date().toISOString();
    var payload = {
      type: 'traffic',
      timestamp: nowIso,
      event: eventData.event || 'pageview',
      page: eventData.page || window.location.pathname || '/',
      place: placeName,
      label: eventData.label || (placeName + ' Visit'),
      referrer: getCleanReferrer(),
      device: dev.label,
      os: dev.os,
      browser: dev.browser,
      screen: window.innerWidth + 'x' + window.innerHeight,
      language: navigator.language || 'en',
      visitorId: vMeta.visitorId,
      visitCount: vMeta.visitCount,
      returning: vMeta.returning,
      callsign: callsign,
      country: geo.country || '',
      city: geo.city || '',
      region: geo.region || '',
      timezone: geo.timezone || '',
      sessionId: packedSession,
      source: 'jb_web_client_v2',
      origin: window.location.origin || 'unknown'
    };

    var jsonString = JSON.stringify(payload);

    if (navigator.sendBeacon) {
      try {
        var blob = new Blob([jsonString], { type: 'text/plain;charset=UTF-8' });
        if (navigator.sendBeacon(endpoint, blob)) return;
      } catch (e) {}
    }

    try {
      fetch(endpoint, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/json' },
        body: jsonString
      }).catch(function() {});
    } catch (e) {}
  }

  // 6. Human Engagement Pageview Trigger (waits briefly for geo cache so 1st visit includes City/Country)
  var pageviewDispatched = false;
  function triggerHumanPageview() {
    if (pageviewDispatched) return;
    pageviewDispatched = true;

    window.removeEventListener('mousemove', onFirstInteraction);
    window.removeEventListener('scroll', onFirstInteraction);
    window.removeEventListener('touchstart', onFirstInteraction);
    window.removeEventListener('keydown', onFirstInteraction);
    window.removeEventListener('click', onFirstInteraction);

    var pathKey = 'jb_pv_' + (window.location.pathname || '/');
    try {
      if (sessionStorage.getItem(pathKey)) return;
      sessionStorage.setItem(pathKey, '1');
    } catch (e) {}

    var placeName = getCleanPlace(window.location.pathname);
    loadGeoOnce().then(function() {
      dispatchEvent({
        event: 'pageview',
        page: window.location.pathname || '/',
        label: placeName + ' Page Visit'
      });
    });
  }

  var moveCount = 0;
  function onFirstInteraction(e) {
    if (e.type === 'mousemove') {
      moveCount++;
      if (moveCount < 2) return;
    }
    triggerHumanPageview();
  }

  window.addEventListener('mousemove', onFirstInteraction, { passive: true });
  window.addEventListener('scroll', onFirstInteraction, { passive: true });
  window.addEventListener('touchstart', onFirstInteraction, { passive: true });
  window.addEventListener('keydown', onFirstInteraction, { passive: true });
  window.addEventListener('click', onFirstInteraction, { passive: true });

  setTimeout(function() {
    if (!pageviewDispatched && !document.hidden && !isBot()) {
      triggerHumanPageview();
    }
  }, 2000);

  // 7. Meaningful Click & Action Tracking (filters out noisy micro UI/quiz clicks)
  document.addEventListener('click', function(e) {
    var target = e.target;
    var el = target && target.closest ? target.closest('a, button, [data-track]') : null;
    if (!el) return;

    var label = el.getAttribute('data-track') || '';
    var href = el.getAttribute('href') || '';
    var text = (el.innerText || el.textContent || '').trim().replace(/\s+/g, ' ');
    var textLower = text.toLowerCase();

    // Skip noisy in-app game/quiz/HUD/theme/translator micro-clicks
    if (!el.getAttribute('data-track')) {
      if (
        el.closest('#threeCanvas') ||
        el.closest('#stage-case') ||
        el.closest('#stage-quiz') ||
        el.closest('.ops-scene-grid') ||
        textLower.includes('next question') ||
        textLower.includes('continue investigation') ||
        textLower.includes('enter 3d') ||
        textLower.includes('uv torch') ||
        textLower.includes('reset') ||
        textLower.includes('hint') ||
        textLower.includes('close folder') ||
        textLower.includes('test active case') ||
        textLower.includes('test all')
      ) {
        return;
      }
    }

    if (!label) {
      if (href) {
        if (href.indexOf('.pdf') !== -1 || href.indexOf('Resume') !== -1) {
          label = 'Download Resume';
        } else if (href.indexOf('linkedin.com') !== -1) {
          label = 'External: LinkedIn';
        } else if (href.indexOf('github.com') !== -1) {
          label = 'External: GitHub';
        } else if (href.indexOf('mailto:') === 0) {
          label = 'Contact: Email';
        } else if (href.indexOf('digifeed') !== -1) {
          label = 'Go to DigiFeed';
        } else if (href.indexOf('digiplay') !== -1) {
          label = 'Go to DigiPlay';
        } else if (href.indexOf('digilab') !== -1) {
          label = 'Go to DigiLab';
        } else if (href.indexOf('http') === 0 && href.indexOf(window.location.hostname) === -1) {
          label = 'External: ' + (el.title || text.substring(0, 32) || href);
        } else if (text) {
          label = 'Nav: ' + text.substring(0, 32);
        }
      } else if (text && text.length <= 40) {
        // Track meaningful named CTA buttons only (skip empty icon toggles unless tagged)
        if (/start|launch|play|analyze|hash|verify|download|share|complete|folder|tier/i.test(textLower)) {
          label = 'Action: ' + text.substring(0, 34);
        }
      }
    }

    if (label) {
      dispatchEvent({
        event: 'click',
        page: window.location.pathname || '/',
        label: label
      });
    }
  }, true);

  window.jbTrackEvent = function(label, category) {
    dispatchEvent({
      event: category || 'click',
      page: window.location.pathname || '/',
      label: label
    });
  };
})();
