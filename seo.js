/* Doctoreto SEO layer: per-page metadata, alt text, structured data, framing guard.
   Loads after site.js and only reads the rendered page; it never changes how the site renders. */
(function () {
  'use strict';
  var BASE = 'https://doctoreto-dent.github.io';
  var SITE = 'بورتفوليو دكتوريتو · Doctoreto Portfolio';
  var BRAND = 'بورتفوليو دكتوريتو';
  var BRAND_EN = 'Doctoreto Portfolio';
  var SPEC = {
    endodontics: 'علاج الجذور', cosmetic: 'الحشوات التجميلية', whitening: 'تبييض الأسنان',
    pediatric: 'أسنان الأطفال', 'oral-surgery': 'جراحة', periodontics: 'علاج اللثة',
    prosthodontics: 'التركيبات والتيجان', general: 'طب الأسنان العام'
  };
  var DEFAULTS = {
    home: ['بورتفوليو دكتوريتو | Doctoreto Portfolio — د. أحمد محمد، طبيب أسنان',
      'بورتفوليو دكتوريتو (Doctoreto Portfolio): حالات علاج جذور موثّقة بالصور قبل وبعد لدى د. أحمد محمد، طبيب أسنان عام. آراء الأساتذة والزملاء وتواصل مباشر على واتساب.'],
    cases: ['أرشيف الحالات — بورتفوليو دكتوريتو | Doctoreto Portfolio',
      'أرشيف حالات بورتفوليو دكتوريتو (Doctoreto Portfolio): حالات د. أحمد محمد، طبيب أسنان، بصور قبل وبعد مقسّمة حسب التخصص.'],
    contact: ['تواصل واحجز استشارة — بورتفوليو دكتوريتو | Doctoreto Portfolio',
      'للتواصل مع د. أحمد محمد وحجز استشارة: واتساب مباشر وحساب فيسبوك. القاهرة، مصر.'],
    specialty: ['التخصصات — بورتفوليو دكتوريتو | Doctoreto Portfolio',
      'تخصصات د. أحمد محمد، طبيب أسنان: علاج الجذور، الحشوات التجميلية، التبييض، أسنان الأطفال، الجراحة، اللثة، التركيبات، وطب الأسنان العام.'],
    case: ['حالة سريرية — بورتفوليو دكتوريتو | Doctoreto Portfolio',
      'حالة سريرية موثّقة بالصور لدى د. أحمد محمد، طبيب أسنان: صور قبل وبعد وخطوات العلاج.'],
    archive: ['الحالات — بورتفوليو دكتوريتو | Doctoreto Portfolio', 'حالات بورتفوليو دكتوريتو (Doctoreto Portfolio) عند د. أحمد محمد، طبيب أسنان.']
  };

  function ensure(attr, key) {
    var sel = attr === 'property' ? 'meta[property="' + key + '"]' : 'meta[name="' + key + '"]';
    var el = document.head.querySelector(sel);
    if (!el) { el = document.createElement('meta'); el.setAttribute(attr, key); document.head.appendChild(el); }
    return el;
  }
  function setMeta(attr, key, val) {
    if (!val) return;
    var el = ensure(attr, key);
    if (el.getAttribute('content') !== val) el.setAttribute('content', val);
  }
  function canonical(url) {
    var l = document.head.querySelector('link[rel="canonical"]');
    if (!l) { l = document.createElement('link'); l.rel = 'canonical'; document.head.appendChild(l); }
    if (l.getAttribute('href') !== url) l.setAttribute('href', url);
  }
  function jsonld(obj) {
    var el = document.createElement('script');
    el.type = 'application/ld+json';
    el.textContent = JSON.stringify(obj);
    document.head.appendChild(el);
  }
  function clean(s) { return (s || '').replace(/\s+/g, ' ').trim(); }

  function apply() {
    var skel = document.getElementById('skel');
    if (skel) {
      var m = document.querySelector('main');
      var kids = m ? m.children : [];
      for (var k = 0; k < kids.length; k++) { if (kids[k] !== skel) { skel.remove(); break; } }
    }
    var page = (document.body && document.body.getAttribute('data-page')) || 'home';
    var d = DEFAULTS[page] || DEFAULTS.home;
    var title = d[0], desc = d[1];
    var url = location.origin + location.pathname + location.search;
    var h1 = document.querySelector('main h1');
    var crumb = null;

    if (page === 'case') {
      var name = clean(h1 ? h1.textContent : '');
      var tag = clean((document.querySelector('main .tag') || {}).textContent || '');
      if (name) {
        title = name + (tag ? ' — ' + tag : '') + ' | بورتفوليو دكتوريتو · Doctoreto Portfolio';
        desc = 'حالة ' + name + (tag ? ' (' + tag + ')' : '') + ' عند د. أحمد محمد، طبيب أسنان: صور قبل وبعد وخطوات العلاج.';
        var lead = document.querySelector('main .pre, main .info p');
        if (lead && clean(lead.textContent).length > 40) desc = clean(lead.textContent).slice(0, 155);
      }
      crumb = ['حالة: ' + (name || 'حالة سريرية'), url];
    } else if (page === 'specialty') {
      var s = new URLSearchParams(location.search).get('s');
      var sname = SPEC[s] || clean(h1 ? h1.textContent : '');
      if (sname) {
        title = sname + ' — الحالات | بورتفوليو دكتوريتو · Doctoreto Portfolio';
        desc = 'حالات ' + sname + ' عند د. أحمد محمد، طبيب أسنان: صور قبل وبعد لكل حالة، والخطوات والمواد المستخدمة.';
        crumb = ['تخصص: ' + sname, url];
      }
    }

    /* brand line under the page heading: the phrase the site should be found by, in both scripts */
    var h1el = document.querySelector('main h1');
    if (h1el && !document.querySelector('.seo-brand')) {
      var bl = document.createElement('p');
      bl.className = 'seo-brand';
      bl.setAttribute('style', 'margin:.35rem 0 0;font-size:.95rem;opacity:.75');
      bl.textContent = BRAND + ' · ' + BRAND_EN;
      h1el.parentNode.insertBefore(bl, h1el.nextSibling);
    }

    if (document.title !== title) document.title = title;
    setMeta('name', 'description', desc);
    setMeta('property', 'og:title', title);
    setMeta('property', 'og:description', desc);
    setMeta('property', 'og:url', url);
    setMeta('name', 'twitter:title', title);
    setMeta('name', 'twitter:description', desc);
    canonical(url);

    if (crumb && !document.querySelector('script[data-seo="crumb"]')) {
      var el = document.createElement('script');
      el.type = 'application/ld+json';
      el.setAttribute('data-seo', 'crumb');
      el.textContent = JSON.stringify({
        '@context': 'https://schema.org', '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'الرئيسية', item: BASE + '/' },
          { '@type': 'ListItem', position: 2, name: 'الحالات', item: BASE + '/cases.html' },
          { '@type': 'ListItem', position: 3, name: crumb[0], item: url }
        ]
      });
      document.head.appendChild(el);
    }

    /* alt text on case images: the app renders <img alt=""> inside case cards, carousels and thumbnails */
    var pageName = clean(h1 ? h1.textContent : '') || 'د. أحمد محمد';
    var imgs = document.querySelectorAll('main img');
    for (var i = 0; i < imgs.length; i++) {
      var img = imgs[i];
      if (img.getAttribute('alt')) continue;
      var t = pageName;
      var gc = img.closest('.gc');
      if (gc) { var b = gc.querySelector('.gt b, .gt'); if (b) t = 'صورة من الحالة: ' + (clean(b.textContent) || t); }
      var card = img.closest('.card');
      if (card) { var h = card.querySelector('h2, h3, b'); if (h) t = clean(h.textContent) || t; }
      var btn = img.closest('button');
      if (btn && btn.getAttribute('aria-label')) t = pageName + ' — صورة ' + btn.getAttribute('aria-label');
      else if (img.closest('.big')) t = pageName + ' — الصورة المعروضة';
      else if (img.classList.contains('ph')) t = 'صورة د. أحمد محمد';
      img.setAttribute('alt', t);
    }

    /* external links opened in a new tab must not hand over window.opener */
    var as = document.querySelectorAll('a[target="_blank"]');
    for (var j = 0; j < as.length; j++) {
      var rel = (as[j].getAttribute('rel') || '');
      if (rel.indexOf('noopener') === -1) as[j].setAttribute('rel', clean(rel + ' noopener noreferrer'));
    }
  }

  /* the app fills <main> after its data call; re-apply when that happens, debounced */
  var t = null;
  function schedule() { if (t) return; t = setTimeout(function () { t = null; try { apply(); } catch (e) { } }, 60); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', schedule);
  else schedule();
  try {
    new MutationObserver(schedule).observe(document.querySelector('main') || document.body, { childList: true, subtree: true });
  } catch (e) { }

  /* GitHub Pages cannot send frame-ancestors, so refuse to be framed (clickjacking guard) */
  try {
    if (window.top !== window.self) {
      window.top.location = window.self.location.href;
      document.documentElement.style.display = 'none';
    }
  } catch (e) {
    document.documentElement.style.display = 'none';
  }
})();
