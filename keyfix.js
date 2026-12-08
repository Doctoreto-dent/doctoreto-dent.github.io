/* keyfix.js — temporary shim.
   The project's API gateway now rejects the publishable key on the Data API and
   Functions paths and requires an Authorization header. This rewrites those
   requests to the project's anon key, which the gateway accepts. Remove once
   the client sources ship the anon key themselves. */
(function () {
  var PUB = 'sb_publishable_BhllKvCX3W4h8ZrzLSuVvw_RmKGKfLV';
  var KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ6aGxudWd4dW9qcHlqb3NybWVwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU2MDk2NTEsImV4cCI6MjExMTE4NTY1MX0.8Z-KLPcMKsenuQCEh5ooEzuzJEJ7esm8p72ugKIbKho';
  var f = window.fetch.bind(window);
  function get(h, k) {
    if (!h) return null;
    if (typeof h.get === 'function') return h.get(k);
    return h[k];
  }
  function set(h, k, v) {
    if (typeof h.set === 'function') { h.set(k, v); return; }
    h[k] = v;
  }
  window.fetch = function (u, o) {
    try {
      if (o && o.headers) {
        var h = o.headers;
        var api = get(h, 'apikey') || get(h, 'Apikey');
        if (api === PUB) {
          set(h, 'apikey', KEY);
          var auth = get(h, 'Authorization') || get(h, 'authorization');
          if (!auth || auth === 'Bearer ' + PUB) set(h, 'Authorization', 'Bearer ' + KEY);
        }
      }
    } catch (e) {}
    return f(u, o);
  };
})();
