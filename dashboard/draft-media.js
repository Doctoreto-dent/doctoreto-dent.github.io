/* Doctoreto draft media: keeps the photos of unpublished cases in a private bucket.
   Additive layer. Loads after dashboard.js and edit-case.js and only changes the
   storage bucket used for cases that are not published yet:
     - upload / preview / delete of a draft case go to "case-media-drafts" (private)
     - the objects move to the public "case-media" bucket at the moment of publish,
       and back again if the case is unpublished.
   Nothing else is touched: same paths, same rows, same links. */
(function () {
  'use strict';
  var SB = 'https://vzhlnugxuojpyjosrmep.supabase.co';
  var KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ6aGxudWd4dW9qcHlqb3NybWVwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU2MDk2NTEsImV4cCI6MjExMTE4NTY1MX0.8Z-KLPcMKsenuQCEh5ooEzuzJEJ7esm8p72ugKIbKho';
  var PUBLIC_BUCKET = 'case-media';
  var DRAFT_BUCKET = 'case-media-drafts';
  if (window.__dmInstalled) return;
  window.__dmInstalled = true;

  var realFetch = window.fetch.bind(window);
  var status = {};   // case id -> 'draft' | 'published'

  function err(msg) {
    return new Response(JSON.stringify({ message: msg }), {
      status: 500, headers: { 'Content-Type': 'application/json' }
    });
  }

  function token() { return sessionStorage.getItem('t'); }

  function authHeaders() {
    var h = { apikey: KEY, 'Content-Type': 'application/json' };
    var t = token();
    if (t) h.Authorization = 'Bearer ' + t;
    return h;
  }

  // The dashboard keeps the session in sessionStorage (t / r / x). Refresh it if it is
  // about to expire, so a move never fails on a stale token.
  function freshToken() {
    var t = token(), x = Number(sessionStorage.getItem('x') || 0), r = sessionStorage.getItem('r');
    if (t && x && Date.now() < x - 60000) return Promise.resolve(t);
    if (!r) return Promise.resolve(t);
    return realFetch(SB + '/auth/v1/token?grant_type=refresh_token', {
      method: 'POST',
      headers: { apikey: KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: r })
    }).then(function (res) {
      if (!res.ok) return t;
      return res.json().then(function (j) {
        if (!j || !j.access_token) return t;
        sessionStorage.setItem('t', j.access_token);
        if (j.refresh_token) sessionStorage.setItem('r', j.refresh_token);
        sessionStorage.setItem('x', String(Date.now() + (j.expires_in || 3600) * 1000));
        return j.access_token;
      });
    }).catch(function () { return t; });
  }

  function api(path, opt) {
    return freshToken().then(function () {
      var o = opt || {};
      o.headers = authHeaders();
      return realFetch(SB + path, o);
    });
  }

  // --- which bucket does this object belong to -----------------------------
  function caseIdFromPath(path) {
    var parts = String(path || '').split('/');
    return parts.length > 2 ? parts[1] : null;
  }

  function rememberCases(rows) {
    if (!Array.isArray(rows)) return;
    rows.forEach(function (c) { if (c && c.id && c.status) status[c.id] = c.status; });
  }

  function caseStatus(id) {
    if (status[id]) return Promise.resolve(status[id]);
    return api('/rest/v1/cases?id=eq.' + encodeURIComponent(id) + '&select=status').then(function (r) {
      if (!r.ok) return null;
      return r.json().then(function (rows) {
        if (rows && rows[0] && rows[0].status) { status[id] = rows[0].status; return rows[0].status; }
        return null;
      });
    }).catch(function () { return null; });
  }

  function bucketFor(path) {
    var cid = caseIdFromPath(path);
    if (!cid) return Promise.reject(new Error('مسار الملف غير معروف'));
    return caseStatus(cid).then(function (st) {
      if (st === 'published') return PUBLIC_BUCKET;
      if (st === 'draft') return DRAFT_BUCKET;
      // Could not read the case: fail closed, never upload a draft photo in the clear.
      throw new Error('مش عارفين الحالة منشورة ولا لأ، اعمل تحديث للصفحة وحاول تاني');
    });
  }

  function rewrite(url, from, to) {
    return url.split(from).join(to);
  }

  // --- moving the objects --------------------------------------------------
  function moveOne(path, toBucket) {
    var fromBucket = toBucket === PUBLIC_BUCKET ? DRAFT_BUCKET : PUBLIC_BUCKET;
    var body = {
      bucketId: fromBucket,
      sourceKey: path,
      destinationBucket: toBucket,
      destinationKey: path
    };
    return api('/storage/v1/object/move', { method: 'POST', body: JSON.stringify(body) }).then(function (r) {
      if (r.ok) return true;
      // already in the destination (older photos, or a retry after a partial move)
      return realFetch(SB + '/storage/v1/object/authenticated/' + toBucket + '/' + path, {
        method: 'HEAD', headers: authHeaders()
      }).then(function (h) {
        if (h.ok) return true;
        return r.text().then(function (t) {
          var m = '';
          try { m = (JSON.parse(t) || {}).message || ''; } catch (e) {}
          throw new Error(m || 'تعذر نقل الصورة');
        });
      });
    });
  }

  function caseMedia(caseId) {
    return api('/rest/v1/case_media?case_id=eq.' + encodeURIComponent(caseId) + '&select=id,path,thumb_path')
      .then(function (r) {
        if (!r.ok) throw new Error('تعذر قراءة صور الحالة');
        return r.json();
      });
  }

  function moveCase(caseId, toBucket) {
    return caseMedia(caseId).then(function (rows) {
      var chain = Promise.resolve();
      (rows || []).forEach(function (m) {
        chain = chain.then(function () { return moveOne(m.path, toBucket); });
        if (m.thumb_path) chain = chain.then(function () { return moveOne(m.thumb_path, toBucket); });
      });
      return chain;
    });
  }

  // --- the fetch wrapper ---------------------------------------------------
  function bodyStatus(init) {
    try {
      var b = init && init.body;
      if (typeof b !== 'string') return null;
      var j = JSON.parse(b);
      return j && typeof j === 'object' ? j : null;
    } catch (e) { return null; }
  }

  window.fetch = function (input, init) {
    var url = typeof input === 'string' ? input : (input && input.url) || '';
    var method = ((init && init.method) || (input && input.method) || 'GET').toUpperCase();

    // case list -> remember which cases are published
    if (method === 'GET' && url.indexOf('/rest/v1/cases?select=*') >= 0) {
      return realFetch(input, init).then(function (r) {
        try {
          r.clone().json().then(rememberCases).catch(function () {});
        } catch (e) {}
        return r;
      });
    }

    // upload a photo of a case
    var upPrefix = '/storage/v1/object/' + PUBLIC_BUCKET + '/';
    if (method === 'POST' && url.indexOf(upPrefix) >= 0) {
      var upPath = url.split(upPrefix)[1].split('?')[0];
      return bucketFor(upPath).then(function (bucket) {
        if (bucket === PUBLIC_BUCKET) return realFetch(input, init);
        return realFetch(rewrite(url, upPrefix, '/storage/v1/object/' + DRAFT_BUCKET + '/'), init);
      }).catch(function (e) { return err(e.message); });
    }

    // preview / download a photo
    var dlPrefix = '/storage/v1/object/authenticated/' + PUBLIC_BUCKET + '/';
    if (method === 'GET' && url.indexOf(dlPrefix) >= 0) {
      var dlPath = url.split(dlPrefix)[1].split('?')[0];
      return bucketFor(dlPath).then(function (bucket) {
        if (bucket === PUBLIC_BUCKET) return realFetch(input, init);
        return realFetch(rewrite(url, dlPrefix, '/storage/v1/object/authenticated/' + DRAFT_BUCKET + '/'), init);
      }).catch(function (e) { return err(e.message); });
    }

    // delete a photo
    if (method === 'DELETE' && url.indexOf(upPrefix) >= 0) {
      var delPath = url.split(upPrefix)[1].split('?')[0];
      return bucketFor(delPath).then(function (bucket) {
        if (bucket === PUBLIC_BUCKET) return realFetch(input, init);
        return realFetch(rewrite(url, upPrefix, '/storage/v1/object/' + DRAFT_BUCKET + '/'), init);
      }).catch(function (e) { return err(e.message); });
    }

    // publish / unpublish a case
    if ((method === 'PATCH' || method === 'POST') && /\/rest\/v1\/cases\?id=eq\./.test(url)) {
      var b = bodyStatus(init);
      var cid = decodeURIComponent(url.split('id=eq.')[1].split('&')[0]);
      if (b && b.status === 'published') {
        return moveCase(cid, PUBLIC_BUCKET).then(function () {
          status[cid] = 'published';
          return realFetch(input, init);
        }).catch(function (e) {
          return err('الحالة لم تُنشر: تعذر نقل صورها للمكان العام. ' + e.message);
        });
      }
      if (b && b.status === 'draft') {
        return moveCase(cid, DRAFT_BUCKET).then(function () {
          return realFetch(input, init);
        }).then(function (res) {
          if (res.ok) { status[cid] = 'draft'; return res; }
          return moveCase(cid, PUBLIC_BUCKET).then(function () { return res; });
        }).catch(function (e) {
          return err('تعذر إلغاء النشر: ' + e.message);
        });
      }
    }

    return realFetch(input, init);
  };
})();
