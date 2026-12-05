(function () {
  var root = document.documentElement;

  // Theme toggle: dark ↔ light, remembered in localStorage.
  var toggle = document.querySelector('.theme-toggle');
  function currentTheme() {
    if (root.dataset.theme) return root.dataset.theme;
    return matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }
  toggle.addEventListener('click', function () {
    var next = currentTheme() === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch (e) {}
  });

  document.getElementById('year').textContent = new Date().getFullYear();

  // Live GitHub numbers. The HTML already holds fallback values,
  // so a failed or rate-limited request changes nothing.
  function fmt(n) {
    if (n >= 1000) return (Math.floor(n / 100) / 10).toString().replace(/\.0$/, '') + 'k';
    return String(n);
  }
  function set(sel, text) {
    var el = document.querySelector(sel);
    if (el) el.textContent = text;
  }

  var CACHE_KEY = 'gh-stats-v1';
  var MAX_AGE = 6 * 60 * 60 * 1000;

  function apply(data) {
    set('[data-stat="followers"]', fmt(data.followers));
    set('[data-stat="stars"]', fmt(data.stars) + (data.stars >= 1000 ? '+' : ''));
    document.querySelectorAll('[data-repo]').forEach(function (el) {
      var n = data.byRepo[el.dataset.repo];
      if (typeof n === 'number' && n > 0) {
        el.textContent = fmt(n);
        el.hidden = false;
      }
    });
  }

  try {
    var cached = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
    if (cached && Date.now() - cached.t < MAX_AGE) { apply(cached.d); return; }
  } catch (e) {}

  Promise.all([
    fetch('https://api.github.com/users/khoren93').then(function (r) { if (!r.ok) throw r; return r.json(); }),
    fetch('https://api.github.com/users/khoren93/repos?per_page=100&type=owner').then(function (r) { if (!r.ok) throw r; return r.json(); })
  ]).then(function (res) {
    var user = res[0], repos = res[1];
    var byRepo = {}, stars = 0;
    repos.forEach(function (r) {
      if (r.fork) return;
      byRepo[r.name] = r.stargazers_count;
      stars += r.stargazers_count;
    });
    var data = { followers: user.followers, stars: stars, byRepo: byRepo };
    apply(data);
    try { localStorage.setItem(CACHE_KEY, JSON.stringify({ t: Date.now(), d: data })); } catch (e) {}
  }).catch(function () {});
})();
