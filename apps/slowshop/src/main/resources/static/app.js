// Shared helpers for the SlowShop pages. Plain JavaScript, no framework, no build step.
const Shop = {
  token: () => localStorage.getItem('slowshop.token'),
  email: () => localStorage.getItem('slowshop.email'),

  async api(path, options = {}) {
    const headers = Object.assign({ 'Content-Type': 'application/json' }, options.headers || {});
    if (Shop.token()) headers.Authorization = 'Bearer ' + Shop.token();
    const res = await fetch(path, Object.assign({}, options, { headers }));
    if (res.status === 401 && !options.noRedirect) {
      location.href = '/login.html?next=' + encodeURIComponent(location.pathname + location.search);
      throw new Error('login required');
    }
    const body = res.status === 204 ? null : await res.json().catch(() => null);
    if (!res.ok) throw new Error((body && body.error) || ('HTTP ' + res.status));
    return body;
  },

  money: (n) => '$' + Number(n).toFixed(2),
  param: (name) => new URLSearchParams(location.search).get(name),
  el: (id) => document.getElementById(id),
  esc: (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])),

  logout() {
    localStorage.removeItem('slowshop.token');
    localStorage.removeItem('slowshop.email');
    location.href = '/';
  },

  // Draws the top bar on every page.
  header() {
    const user = Shop.email()
      ? `<span class="muted" data-testid="user-email">${Shop.esc(Shop.email())}</span> <a href="#" id="logout-link">Log out</a>`
      : `<a href="/login.html" id="login-link">Log in</a>`;
    document.body.insertAdjacentHTML('afterbegin',
      `<header><a class="brand" href="/">SlowShop</a>
         <nav><a href="/" id="nav-products">Products</a><a href="/cart.html" id="nav-cart">Cart</a>
         <a href="/orders.html" id="nav-orders">Orders</a>${user}</nav></header>`);
    const out = Shop.el('logout-link');
    if (out) out.addEventListener('click', (e) => { e.preventDefault(); Shop.logout(); });
  },
};
document.addEventListener('DOMContentLoaded', Shop.header);
