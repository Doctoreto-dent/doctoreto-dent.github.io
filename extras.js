/* Doctoreto extras: cases grid inside a specialty + reviews.
   Additive layer. Loads after site.js and only touches the DOM it needs.
   The only table this reads is reviews, filtered to published. */
(function () {
  var SB = 'https://vzhlnugxuojpyjosrmep.supabase.co';
  var KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ6aGxudWd4dW9qcHlqb3NybWVwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU2MDk2NTEsImV4cCI6MjExMTE4NTY1MX0.8Z-KLPcMKsenuQCEh5ooEzuzJEJ7esm8p72ugKIbKho';
  var H = { apikey: KEY, Authorization: 'Bearer ' + KEY };
  var C = SB + '/storage/v1/object/public/';

  function api(path) {
    return fetch(SB + '/rest/v1/' + path, { headers: H })
      .then(function (r) { return r.ok ? r.json() : []; })
      .catch(function () { return []; });
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function stars(n) {
    n = parseInt(n, 10) || 0; if (n < 0) n = 0; if (n > 5) n = 5;
    var s = '';
    for (var i = 0; i < 5; i++) s += '<span' + (i < n ? '' : ' class="off"') + '>\u2605</span>';
    return s;
  }
  function card(r) {
    var av = r.photo_path
      ? '<img src="' + C + 'review-photos/' + encodeURI(r.photo_path) + '" alt="" loading="lazy">'
      : '<div class="rva">' + esc((r.name || '?').trim().charAt(0)) + '</div>';
    var sub = [r.title, r.affiliation, r.department].filter(function (x) {
      return x && String(x).trim();
    }).join(' \u00b7 ');
    return '<div class="rvc"><div class="rvh">' + av + '<div><b>' + esc(r.name) + '</b>' +
      (sub ? '<small>' + esc(sub) + '</small>' : '') + '</div></div>' +
      '<div class="rvs">' + stars(r.rating) + '</div>' +
      '<p class="rvt">' + esc(r.body) + '</p></div>';
  }
  function group(title, rows, limit, withEmpty) {
    var shown = limit ? rows.slice(0, limit) : rows;
    var body;
    if (shown.length) body = '<div class="revs">' + shown.map(card).join('') + '</div>';
    else if (withEmpty) body = '<div class="cb-empty"><p>\u0644\u0627 \u062a\u0648\u062c\u062f \u0622\u0631\u0627\u0621 \u0645\u0646\u0634\u0648\u0631\u0629 \u0628\u0639\u062f.</p></div>';
    else return '';
    return '<div class="grp"><div class="grp-h"><h3>' + title + '</h3><span class="cnt2">' + rows.length + '</span></div>' + body + '</div>';
  }

  var T_DOC = '\u0622\u0631\u0627\u0621 \u0627\u0644\u0623\u0633\u0627\u062a\u0630\u0629 \u0648\u0627\u0644\u0632\u0645\u0644\u0627\u0621';
  var T_PAT = '\u0622\u0631\u0627\u0621 \u0627\u0644\u0645\u0631\u0636\u0649';

  function renderReviews() {
    var home = document.getElementById('revhome');
    var page = document.getElementById('revgroups');
    if (!home && !page) return;
    api('reviews?select=*&status=eq.published&order=published_at.desc').then(function (rows) {
      rows = Array.isArray(rows) ? rows : [];
      var doc = rows.filter(function (r) { return r.kind === 'doctor'; });
      var pat = rows.filter(function (r) { return r.kind !== 'doctor'; });
      if (page) {
        page.innerHTML = group(T_DOC, doc, 0, true) + group(T_PAT, pat, 0, true);
      }
      if (home) {
        var html = '<div class="sec-rev"><div class="cb-h"><h2 class="sech">\u0622\u0631\u0627\u0621</h2>' +
          '<a class="more" href="reviews.html">\u0643\u0644 \u0627\u0644\u0622\u0631\u0627\u0621</a></div>' +
          '<p class="note-line">\u0622\u0631\u0627\u0621 \u0627\u0644\u0623\u0633\u0627\u062a\u0630\u0629 \u0648\u0627\u0644\u0632\u0645\u0644\u0627\u0621 \u0648\u0622\u0631\u0627\u0621 \u0627\u0644\u0645\u0631\u0636\u0649. \u0643\u0644 \u0631\u0623\u064a \u0628\u064a\u0646\u0634\u0631 \u0628\u0639\u062f \u0645\u0631\u0627\u062c\u0639\u0629 \u062f. \u0623\u062d\u0645\u062f.</p>' +
          group(T_DOC, doc, 2, false) + group(T_PAT, pat, 2, false) + '</div>';
        home.innerHTML = html;
      }
    });
  }

  function navLink() {
    var ul = document.querySelector('#nav nav ul');
    if (!ul) return false;
    if (ul.querySelector('a[href="reviews.html"]')) return true;
    var contact = ul.querySelector('a[href="contact.html"]');
    var li = document.createElement('li');
    li.innerHTML = '<a href="reviews.html">\u0622\u0631\u0627\u0621</a>';
    if (contact && contact.parentNode && contact.parentNode.parentNode === ul) {
      ul.insertBefore(li, contact.parentNode);
    } else {
      ul.appendChild(li);
    }
    return true;
  }

  /* swipe through a card's photos: native touch scroll on the strip, plus a
     pointer drag so it also works with a mouse. A drag must not open the case. */
  function swipeables(root) {
    var tracks = [].slice.call(root.querySelectorAll('.gtrk'));
    tracks.forEach(function (trk) {
      var box = trk.parentNode;
      var dots = box.querySelectorAll('.gdots i');
      var cnt = box.querySelector('.gcnt');
      var total = dots.length;
      function cur() {
        var w = trk.clientWidth || 1;
        var i = Math.round(Math.abs(trk.scrollLeft) / w);
        return Math.max(0, Math.min(total - 1, i));
      }
      function sync() {
        var i = cur();
        for (var k = 0; k < dots.length; k++) dots[k].className = k === i ? 'on' : '';
        if (cnt) cnt.textContent = (i + 1) + '/' + total;
      }
      trk.addEventListener('scroll', sync, { passive: true });
      var x0 = 0, s0 = 0, dx = 0, down = false, moved = false;
      trk.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'touch') return;   /* touch scrolls natively */
        down = true; moved = false; dx = 0; x0 = e.clientX; s0 = trk.scrollLeft;
        trk.classList.add('drag');               /* free the strip from snapping */
        if (trk.setPointerCapture) { try { trk.setPointerCapture(e.pointerId); } catch (err) {} }
      });
      trk.addEventListener('pointermove', function (e) {
        if (!down) return;
        dx = e.clientX - x0;
        if (!moved && Math.abs(dx) > 6) moved = true;
        if (moved) { e.preventDefault(); trk.scrollLeft = s0 - dx; }
      });
      function end() {
        if (!down) return;
        down = false;
        trk.classList.remove('drag');
        if (!moved) return;
        var w = trk.clientWidth || 1;
        var i = Math.round(Math.max(0, s0 - dx) / w);
        i = Math.max(0, Math.min(total - 1, i));
        if (trk.scrollTo) trk.scrollTo({ left: i * w, behavior: 'smooth' });
        else trk.scrollLeft = i * w;
      }
      trk.addEventListener('pointerup', end);
      trk.addEventListener('pointercancel', end);
      trk.addEventListener('click', function (e) {
        if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; }
      }, true);
      sync();
    });
  }

  var cbStart = 0;
  function specialty() {
    var main = document.getElementById('main');
    if (!main) return false;
    if (!cbStart) cbStart = new Date().getTime();
    var feed = main.querySelector('.feed');
    var note = main.querySelector('.note');
    var cards = feed ? [].slice.call(feed.querySelectorAll('.card')) : [];
    var block = main.querySelector('.cb');
    /* the grid already shows exactly this many cards: nothing to do */
    if (block && block.getAttribute('data-cards') === String(cards.length)) return true;
    /* site.js has not drawn anything yet: keep waiting. The poll and the
       observer call us again, so a slow cold load still ends in a grid. */
    if (!feed && !note) return false;
    /* site.js says there are no cases. Wait a moment first, so an early or
       half-finished state never sticks as a permanent empty box. */
    if (!cards.length && (!note || new Date().getTime() - cbStart < 2500)) return false;
    var fresh = document.createElement('div');
    fresh.className = 'cb';
    if (feed) {
      var items = cards.map(function (c) {
        var b = c.querySelector('.info b');
        var a = c.querySelector('.info a.more');
        if (!b || !a) return null;
        var ims = [].slice.call(c.querySelectorAll('.sl img'));
        var paths = ims.map(function (im) { return im.getAttribute('data-p') || ''; }).filter(Boolean);
        var thumb = function (q) { return q.replace(/\.(jpg|jpeg|png|webp)$/i, '.t.jpg'); };
        return {
          title: b.textContent.trim(),
          href: a.getAttribute('href'),
          shots: paths.map(thumb),
          n: c.querySelectorAll('.sl').length
        };
      }).filter(Boolean);
      if (items.length) {
        fresh.setAttribute('data-cards', String(cards.length));
        fresh.innerHTML =
          '<div class="cb-h"><h2>\u0627\u0644\u062d\u0627\u0644\u0627\u062a \u0641\u064a \u0627\u0644\u062a\u062e\u0635\u0635</h2>' +
          '<span class="cb-n">' + items.length + ' \u062d\u0627\u0644\u0627\u062a \u0645\u0646\u0634\u0648\u0631\u0629</span></div>' +
          '<div class="gridc">' + items.map(function (it) {
            var shots = it.shots || [];
            var imgs = shots.map(function (sh, i) {
              return '<img src="' + C + 'case-media/' + encodeURI(sh) + '" alt="' + esc(it.title) +
                (shots.length > 1 ? ' \u2014 ' + (i + 1) + '/' + shots.length : '') + '" loading="lazy">';
            }).join('');
            var extra = shots.length > 1
              ? '<span class="gcnt">1/' + shots.length + '</span><div class="gdots">' +
                shots.map(function (sh, i) { return '<i' + (i ? '' : ' class="on"') + '></i>'; }).join('') + '</div>'
              : '';
            return '<a class="casec" href="' + esc(it.href) + '"><div class="gimg">' +
              (imgs ? (shots.length > 1 ? '<div class="gtrk">' + imgs + '</div>' : imgs) : '') + extra +
              '</div><div class="gt"><b>' + esc(it.title) + '</b><small>\u0642\u0628\u0644 \u0648\u0628\u0639\u062f \u00b7 ' + it.n + ' \u0635\u0648\u0631</small></div></a>';
          }).join('') + '</div>' +
          '';
        feed.style.display = 'none';
        feed.parentNode.insertBefore(fresh, feed);
        if (block) block.parentNode.removeChild(block);
        swipeables(fresh);
        return true;
      }
    }
    fresh.setAttribute('data-cards', '0');
    fresh.innerHTML =
      '<div class="cb-h"><h2>\u0627\u0644\u062d\u0627\u0644\u0627\u062a \u0641\u064a \u0627\u0644\u062a\u062e\u0635\u0635</h2><span class="cb-n">0 \u062d\u0627\u0644\u0629</span></div>' +
      '<div class="cb-empty"><p>\u0644\u0627 \u062a\u0648\u062c\u062f \u062d\u0627\u0644\u0627\u062a \u0645\u0646\u0634\u0648\u0631\u0629 \u0628\u0639\u062f.</p>' +
      '<small>\u0627\u0644\u062d\u0627\u0644\u0627\u062a \u0628\u062a\u0646\u0634\u0631 \u0647\u0646\u0627 \u0623\u0648\u0644 \u0645\u0627 \u062a\u062e\u0644\u0635 \u0648\u062a\u0627\u062e\u062f \u0645\u0648\u0627\u0641\u0642\u0629 \u0627\u0644\u0645\u0631\u064a\u0636.</small>' +
      '';
    var anchor = note || feed;
    if (anchor) {
      anchor.style.display = 'none';
      anchor.parentNode.insertBefore(fresh, anchor);
    } else {
      main.appendChild(fresh);
    }
    if (block) block.parentNode.removeChild(block);
    return true;
  }

  function watch(fn) {
    if (!window.MutationObserver) return;
    var busy = false;
    new MutationObserver(function () {
      if (busy) return;
      busy = true;
      setTimeout(function () { busy = false; try { fn(); } catch (e) {} }, 60);
    }).observe(document.body, { childList: true, subtree: true });
  }
  function cleanLinks() {
    var as = document.querySelectorAll('a[href$="cases.html"]');
    for (var i = 0; i < as.length; i++) {
      var a = as[i];
      var p = a.parentNode;
      if (p && p.tagName === 'LI' && p.parentNode) { p.parentNode.removeChild(p); }
      else if (a.className && a.className.indexOf('btn') >= 0 && p) { p.removeChild(a); }
    }
    return true;
  }


  /* experience: the start date he sets in the dashboard, counted up to today */
  var expMonths = null;
  function expMonthsFrom(start) {
    var s = new Date(String(start) + 'T00:00:00');
    if (isNaN(s.getTime())) return null;
    var n = new Date();
    var m = (n.getFullYear() - s.getFullYear()) * 12 + (n.getMonth() - s.getMonth());
    if (n.getDate() < s.getDate()) m -= 1;
    return m < 0 ? 0 : m;
  }
  var E = {
    month: '\u0634\u0647\u0631 \u062e\u0628\u0631\u0629',
    months: '\u0623\u0634\u0647\u0631 \u062e\u0628\u0631\u0629',
    year: '\u0633\u0646\u0629 \u062e\u0628\u0631\u0629',
    two: '\u0633\u0646\u062a\u064a\u0646 \u062e\u0628\u0631\u0629',
    years: '\u0633\u0646\u0648\u0627\u062a \u062e\u0628\u0631\u0629',
    years11: '\u0633\u0646\u0629 \u062e\u0628\u0631\u0629',
    and: '\u0633\u0646\u0629 \u0648',
    sh: ' \u0634\u0647\u0631',
    sho: ' \u0634\u0647\u0648\u0631',
    kh: ' \u062e\u0628\u0631\u0629'
  };
  function expText(m, en) {
    if (m < 1) return ['< 1', en ? 'month of experience' : E.month];
    if (m < 12) {
      if (en) return [String(m), m === 1 ? 'month of experience' : 'months of experience'];
      if (m === 1 || m === 11) return [String(m), E.month];
      return [String(m), E.months];
    }
    var y = Math.floor(m / 12), rem = m % 12;
    if (en) {
      if (y === 1) return rem ? ['1', 'year and ' + rem + (rem === 1 ? ' month' : ' months') + ' of experience'] : ['1', 'year of experience'];
      return [String(y), 'years of experience'];
    }
    if (y === 1) return rem ? ['1', E.and + rem + (rem === 1 ? E.sh : E.sho) + E.kh] : ['1', E.year];
    if (y === 2) return ['2', E.two];
    if (y <= 10) return [String(y), E.years];
    return [String(y), E.years11];
  }
  function applyExperience() {
    var box = document.querySelector('.stats');
    if (!box) return false;
    if (expMonths === null) return true;
    var en = (document.documentElement.lang || 'ar').indexOf('en') === 0;
    var tiles = box.querySelectorAll('.stat');
    for (var i = 0; i < tiles.length; i++) {
      var t = tiles[i], b = t.querySelector('b');
      if (!b) continue;
      var rest = '';
      for (var j = 0; j < t.childNodes.length; j++) {
        var c = t.childNodes[j];
        if (c !== b && c.nodeType === 3) rest += c.nodeValue;
      }
      if (!/\u062e\u0628\u0631\u0629|experience/i.test(rest)) continue;
      var pair = expText(expMonths, en), tn = null;
      for (var k = 0; k < t.childNodes.length; k++) {
        var c2 = t.childNodes[k];
        if (c2.nodeType === 3 && c2.nodeValue.trim()) { tn = c2; break; }
      }
      if (b.textContent === pair[0] && tn && tn.nodeValue === pair[1]) return true;
      b.textContent = pair[0];
      if (tn) tn.nodeValue = pair[1]; else t.appendChild(document.createTextNode(pair[1]));
      return true;
    }
    return true;
  }
  function loadExperience() {
    api('profile?select=exp_start&id=eq.1').then(function (rows) {
      var row = rows && rows[0];
      expMonths = row && row.exp_start ? expMonthsFrom(row.exp_start) : null;
      applyExperience();
    });
  }

  function poll(fn) {
    var n = 0;
    var t = setInterval(function () {
      n++;
      var done = false;
      try { done = fn(); } catch (e) { done = false; }
      if (done || n > 60) { clearInterval(t); watch(fn); }
    }, 150);
  }

  function start() {
    poll(cleanLinks);
    poll(navLink);
    loadExperience();
    poll(applyExperience);
    renderReviews();
    if (document.body && document.body.getAttribute('data-page') === 'specialty') poll(specialty);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
