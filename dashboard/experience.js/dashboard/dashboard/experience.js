/* Doctoreto dashboard: the experience start date.
   Additive. Adds one field to the profile tab and saves it to profile.exp_start.
   Nothing else in the dashboard is touched. */
(function () {
  var SB = 'https://vzhlnugxuojpyjosrmep.supabase.co';
  var KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ6aGxudWd4dW9qcHlqb3NybWVwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU2MDk2NTEsImV4cCI6MjExMTE4NTY1MX0.8Z-KLPcMKsenuQCEh5ooEzuzJEJ7esm8p72ugKIbKho';
  var input, btn, msg;

  function token() { try { return sessionStorage.getItem('t') || ''; } catch (e) { return ''; } }
  function setMsg(t, ok) {
    if (!msg) return;
    msg.textContent = t || '';
    msg.style.color = ok ? '#2ea043' : '';
  }

  function build() {
    if (document.getElementById('expcard')) return true;
    var prof = document.getElementById('prof');
    if (!prof) return false;
    var d = document.createElement('div');
    d.className = 'card';
    d.id = 'expcard';
    d.innerHTML = '<b>\u0627\u0644\u062e\u0628\u0631\u0629</b>' +
      '<p class="hint">\u0627\u062e\u062a\u0627\u0631 \u0628\u062f\u0627\u064a\u0629 \u0627\u0644\u062e\u0628\u0631\u0629\u060c \u0648\u0627\u0644\u0631\u0642\u0645 \u0641\u064a \u0627\u0644\u0635\u0641\u062d\u0629 \u0627\u0644\u0631\u0626\u064a\u0633\u064a\u0629 \u0628\u064a\u062a\u062d\u0633\u0628 \u0644\u0648\u062d\u062f\u0647 \u0645\u0646 \u0627\u0644\u062a\u0627\u0631\u064a\u062e \u062f\u0647: \u0623\u0642\u0644 \u0645\u0646 \u0634\u0647\u0631\u060c \u0634\u0647\u0648\u0631\u060c \u0633\u0646\u0629\u060c \u0623\u0648 \u0623\u0643\u062a\u0631.</p>' +
      '<label>\u0628\u062f\u0627\u064a\u0629 \u0627\u0644\u062e\u0628\u0631\u0629<input id="expStart" type="date"></label>' +
      '<button id="expSave">\u062d\u0641\u0638 \u0627\u0644\u062e\u0628\u0631\u0629</button>' +
      '<p id="expMsg" class="err"></p>';
    prof.appendChild(d);
    input = document.getElementById('expStart');
    btn = document.getElementById('expSave');
    msg = document.getElementById('expMsg');
    btn.addEventListener('click', save);
    load();
    return true;
  }

  function load() {
    fetch(SB + '/rest/v1/profile?select=exp_start&id=eq.1', { headers: { apikey: KEY, Authorization: 'Bearer ' + KEY } })
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (rows) { var row = rows && rows[0]; if (row && row.exp_start && input) input.value = row.exp_start; })
      .catch(function () {});
  }

  function save() {
    var v = input && input.value;
    if (!v) { setMsg('\u0627\u062e\u062a\u0627\u0631 \u062a\u0627\u0631\u064a\u062e \u0627\u0644\u0628\u062f\u0627\u064a\u0629 \u0627\u0644\u0623\u0648\u0644.'); return; }
    if (new Date(v + 'T00:00:00') > new Date()) { setMsg('\u0627\u0644\u062a\u0627\u0631\u064a\u062e \u0644\u0627\u0632\u0645 \u064a\u0643\u0648\u0646 \u0641\u064a \u0627\u0644\u0645\u0627\u0636\u064a.'); return; }
    var t = token();
    if (!t) { setMsg('\u0633\u062c\u0651\u0644 \u0627\u0644\u062f\u062e\u0648\u0644 \u0627\u0644\u0623\u0648\u0644 \u0628\u0639\u062f\u064a\u0646 \u0627\u062d\u0641\u0638.'); return; }
    btn.disabled = true;
    setMsg('\u0628\u064a\u062a\u062d\u0641\u0638...');
    fetch(SB + '/rest/v1/profile?id=eq.1', {
      method: 'PATCH',
      headers: { apikey: KEY, Authorization: 'Bearer ' + t, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify({ exp_start: v })
    }).then(function (r) {
      btn.disabled = false;
      if (r.ok) setMsg('\u0627\u062a\u062d\u0641\u0638\u062a. \u0627\u0644\u0631\u0642\u0645 \u0641\u064a \u0627\u0644\u0635\u0641\u062d\u0629 \u0627\u0644\u0631\u0626\u064a\u0633\u064a\u0629 \u0647\u064a\u062a\u062d\u062f\u0651\u062b \u0644\u0648\u062d\u062f\u0647.', true);
      else if (r.status === 401 || r.status === 403) setMsg('\u0627\u0644\u062c\u0644\u0633\u0629 \u0627\u0646\u062a\u0647\u062a\u060c \u0633\u062c\u0651\u0644 \u0627\u0644\u062f\u062e\u0648\u0644 \u062a\u0627\u0646\u064a.');
      else setMsg('\u0645\u0627\u062d\u0635\u0644\u0634 \u062d\u0641\u0638 (' + r.status + '). \u062c\u0631\u0651\u0628 \u062a\u0627\u0646\u064a.');
    }).catch(function () {
      btn.disabled = false;
      setMsg('\u0645\u0627\u062d\u0635\u0644\u0634 \u062d\u0641\u0638\u060c \u0641\u064a \u0645\u0634\u0643\u0644\u0629 \u0641\u064a \u0627\u0644\u0627\u062a\u0635\u0627\u0644.');
    });
  }

  function start() {
    if (build()) return;
    var n = 0, t = setInterval(function () { n++; if (build() || n > 40) clearInterval(t); }, 250);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
