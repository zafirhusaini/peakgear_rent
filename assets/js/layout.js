'use strict';
const UI = (() => {
  const root = document.body.dataset.root;
  const page = document.body.dataset.page;
  const app = document.querySelector('#app');
  const e = value => String(value ?? '').replace(/[&<>"']/g, letter => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[letter]);
  const money = value => 'RM' + Number(value).toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const date = value => new Date(value + 'T12:00:00Z').toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kuala_Lumpur' });
  const badge = value => `<span class="status status-${e(value.toLowerCase().replaceAll(' ', '-'))}">${e(value)}</span>`;
  const values = form => Object.fromEntries([...new FormData(form)].map(([key, value]) => [key, ['password','confirm'].includes(key) ? value : value.trim()]));
  const field = (label, name, value = '', type = 'text', required = true, placeholder = '', attrs = '') => `<label class="form-label field"><span>${e(label)}</span><input class="form-control" name="${name}" type="${type}" value="${e(value)}" placeholder="${e(placeholder)}" ${required ? 'required' : ''} ${attrs}></label>`;
  const select = (label, name, options, selected) => `<label class="form-label field"><span>${e(label)}</span><select class="form-select" name="${name}">${options.map(([value, title]) => `<option value="${e(value)}" ${value === selected ? 'selected' : ''}>${e(title)}</option>`).join('')}</select></label>`;
  const textarea = (label, name, value = '', required = false) => `<label class="form-label field"><span>${e(label)}</span><textarea class="form-control" name="${name}" rows="3" ${required ? 'required' : ''}>${e(value)}</textarea></label>`;
  const heading = (title, sub, action = '') => `<header class="page-heading"><div><h1>${e(title)}</h1><p>${e(sub)}</p></div>${action}</header>`;
  const table = (headers, rows, empty = 'No records yet.') => rows.length ? `<div class="surface table-responsive"><table class="table align-middle mb-0"><thead><tr>${headers.map(label => `<th scope="col">${e(label)}</th>`).join('')}</tr></thead><tbody>${rows.map(row => `<tr>${row.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : `<p class="surface empty">${e(empty)}</p>`;
  const filters = fields => `<form class="surface filters">${fields.join('')}<button class="btn btn-outline-secondary" type="reset">Reset filters</button></form>`;
  function bindFilters(form, render) {
    form.addEventListener('submit', event => event.preventDefault());
    form.addEventListener('input', render);
    form.addEventListener('reset', () => setTimeout(render));
    render();
  }
  function message(title, icon = 'success') {
    if (window.Swal) return Swal.fire({ text: title, icon, toast: true, position: 'top-end', showConfirmButton: false, timer: 3800, timerProgressBar: true });
    const notice = document.createElement('div');
    notice.className = 'fallback-toast surface';
    notice.role = 'status';
    notice.textContent = title;
    document.body.append(notice);
    setTimeout(() => notice.remove(), 3800);
  }
  async function confirm(title, text) {
    if (!window.Swal) return window.confirm(title + '\n' + text);
    const answer = await Swal.fire({ title, text, icon: 'warning', showCancelButton: true, confirmButtonColor: '#166534', confirmButtonText: 'Confirm' });
    return answer.isConfirmed;
  }
  function modal(title, content, wide = false) {
    const slot = document.querySelector('#modal-slot');
    slot.innerHTML = `<div class="modal fade" tabindex="-1" aria-labelledby="modal-title"><div class="modal-dialog modal-dialog-scrollable modal-dialog-centered ${wide ? 'modal-lg' : ''}"><div class="modal-content"><div class="modal-header"><h2 class="modal-title" id="modal-title">${e(title)}</h2><button type="button" class="btn-close" aria-label="Close" data-bs-dismiss="modal"></button></div><div class="modal-body">${content}</div></div></div></div>`;
    const element = slot.firstElementChild;
    if (window.bootstrap) {
      const instance = new bootstrap.Modal(element);
      element.addEventListener('hidden.bs.modal', () => { instance.dispose(); element.remove(); }, { once: true });
      instance.show();
      return { element, hide: () => instance.hide() };
    }
    element.classList.add('show', 'local-modal');
    element.setAttribute('role','dialog');
    element.setAttribute('aria-modal','true');
    const hide = () => element.remove();
    element.querySelector('.btn-close').onclick = hide;
    element.onkeydown = event => { if (event.key === 'Escape') hide(); };
    element.querySelector('.btn-close').focus();
    return { element, hide };
  }
  function form(title, markup, save, label = 'Save', wide = false) {
    const dialog = modal(title, `<form>${markup}<p class="text-danger form-error" role="alert"></p><button class="btn btn-primary">${e(label)}</button></form>`, wide);
    const element = dialog.element.querySelector('form');
    element.onsubmit = async event => {
      event.preventDefault();
      event.submitter.disabled = true;
      try {
        await save(values(element));
        dialog.hide();
        refresh();
        message('Changes saved.');
      } catch (error) {
        element.querySelector('.form-error').textContent = error.message;
        event.submitter.disabled = false;
      }
    };
    return element;
  }
  const brand = `<a href="${root}index.html" class="brand"><span class="brand-icon"><i aria-hidden="true" class="bi bi-triangle-half"></i></span><span>PeakGear<span class="brand-rent"> Rent</span></span></a>`;
  const userNav = [['dashboard.html','Dashboard','speedometer2'],['equipment.html','Browse equipment','grid'],['booking.html','New rental','bag-plus'],['rentals.html','My rentals','journal-text']];
  const adminNav = [['dashboard.html','Dashboard','speedometer2'],['equipment.html','Equipment inventory','boxes'],['categories.html','Equipment categories','tags'],['rentals.html','Rental management','journal-text'],['rentals.html?queue=collection','Equipment collection','box-arrow-up-right'],['rentals.html?queue=returns','Equipment returns','arrow-return-left'],['reports.html','Reports','bar-chart']];
  function publicNav(session) {
    const dashboard = session ? root + session.role + '/dashboard.html' : root + 'login.html';
    return `<header class="public-nav"><div class="site-frame nav-inner">${brand}<nav aria-label="Main navigation" class="public-links"><a href="${root}index.html">Home</a><a href="${root}user/equipment.html">Equipment</a><a href="${root}index.html#how-it-works">How it works</a></nav><div class="public-auth">${session ? `<a class="btn btn-primary" href="${dashboard}">Dashboard</a>` : `<a class="login-link" href="${root}login.html">Log in</a><a class="btn btn-primary" href="${root}register.html">Get started <i aria-hidden="true" class="bi bi-arrow-up-right"></i></a>`}</div></div></header>`;
  }
  function shell(session) {
    const current = location.pathname.split('/').pop() + location.search;
    const links = (session.role === 'admin' ? adminNav : userNav).map(([path, title, icon]) => `<a href="${root + session.role}/${path}" ${current === path || (path === 'booking.html' && page === 'booking') || (path === 'equipment.html' && page === 'catalogue') ? 'aria-current="page"' : ''}><i aria-hidden="true" class="bi bi-${icon}"></i>${title}</a>`).join('');
    const profile = `<button data-ui="profile"><i aria-hidden="true" class="bi bi-person-circle"></i> My profile</button><button data-ui="logout"><i aria-hidden="true" class="bi bi-box-arrow-right"></i> Log out</button>`;
    return `<div class="app-shell"><aside class="sidebar" id="sidebar">${brand}<div class="sidebar-label">${session.role === 'admin' ? 'Administration' : 'Hiker account'}</div><nav aria-label="Account navigation">${links}${profile}</nav></aside>
      <div class="work-area"><header class="app-top"><button class="btn btn-outline-primary" data-ui="sidebar" aria-label="Toggle sidebar" aria-controls="sidebar" aria-expanded="${matchMedia('(min-width: 901px)').matches}"><i aria-hidden="true" class="bi bi-list"></i></button><div class="account-label"><i aria-hidden="true" class="bi bi-person-circle"></i> <span id="account-name">${e(session.person.name)}</span></div></header><main id="content" class="app-content"></main></div></div>`;
  }
  function footer() {
    return `<footer class="site-footer"><div class="site-frame footer-inner">${brand}<div><strong>Contact</strong><br><a href="mailto:hello@peakgear.example">hello@peakgear.example</a></div><span>Hiking Equipment Rental &amp; Inventory Management System</span></div></footer>`;
  }
  function home(db) {
    const icons = ['triangle','backpack','moon-stars','lightbulb','fire'];
    return `<main><section class="hero"><div class="site-frame hero-inner">
      <div class="hero-content"><p class="eyebrow hero-kicker"><i aria-hidden="true" class="bi bi-compass"></i> HIKING & CAMPING GEAR RENTAL</p><h1>Gear up.<br>Explore more.</h1>
      <p>Rent the hiking and camping essentials you need, from trail-ready backpacks to shelters for a night outdoors.</p>
      <div class="hero-actions"><a class="btn btn-amber" href="user/equipment.html">Browse equipment <i aria-hidden="true" class="bi bi-arrow-right"></i></a><a class="btn btn-hero" href="#how-it-works">How it works</a></div></div></div></section>
      <section class="site-frame section-space categories-home"><div class="section-head"><div><h2>Explore by category</h2><p>Find the essentials for your next trip.</p></div><a href="user/equipment.html">All equipment <i aria-hidden="true" class="bi bi-arrow-right"></i></a></div>
      <div class="category-grid">${db.equipment_categories.slice(0,5).map((cat,i) => `<a href="user/equipment.html?category=${encodeURIComponent(cat.id)}"><span><i aria-hidden="true" class="bi bi-${icons[i]}"></i></span><strong>${e(cat.name)}</strong><i aria-hidden="true" class="bi bi-chevron-right category-arrow"></i></a>`).join('')}</div></section>
      <section class="site-frame section-space featured"><div class="section-head"><div><h2>Featured equipment</h2><p>Start with our most versatile trail and campsite essentials.</p></div><a href="user/equipment.html">View catalogue <i aria-hidden="true" class="bi bi-arrow-right"></i></a></div>
      <div class="gear-grid">${[0,2,4,7].map(i => db.equipment_items.filter(DB.bookable)[i]).filter(Boolean).map(item => Equipment.card(db,item)).join('')}</div></section>
      <section class="how-section" id="how-it-works"><div class="site-frame section-space"><div class="section-head"><div><h2>How it works</h2><p>From choosing your gear to bringing it back.</p></div></div>
       <div class="how-grid">${[['grid','Choose your gear','Browse equipment and select your pickup and return dates.'],['calendar-check','Book and collect','Submit a request, then collect your equipment once it is confirmed.'],['arrow-return-left','Return your gear','Bring your gear back on the expected return date for inspection.']].map(([icon,label,copy]) => `<article class="surface p-4"><span class="stat-icon"><i aria-hidden="true" class="bi bi-${icon}"></i></span><h3>${label}</h3><p class="text-secondary mb-0">${copy}</p></article>`).join('')}</div></div></section></main>${footer()}`;
  }
  let charts = [];
  function refresh() {
    const session = Auth.current();
    const db = DB.read();
    const content = document.querySelector('#content');
    const accountName = document.querySelector('#account-name');
    if (accountName && session) accountName.textContent = session.person.name;
    const filterValues = content.querySelector('form.filters') ? values(content.querySelector('form.filters')) : {};
    charts.forEach(chart => chart.destroy());
    charts = [];
    if (page === 'home') { content.innerHTML = home(db); return; }
    if (['login','register'].includes(page)) {
      content.innerHTML = Auth.view(page === 'register');
      Auth.bind(page === 'register');
      return;
    }
    if (page === 'user-dashboard') content.innerHTML = Dashboard.user(db, session.person);
    if (page === 'admin-dashboard') {
      content.innerHTML = Dashboard.admin(db);
      Dashboard.charts(db);
      if (window.Chart) charts = [...content.querySelectorAll('canvas')].map(canvas => Chart.getChart(canvas)).filter(Boolean);
    }
    if (page === 'categories') content.innerHTML = Equipment.categoriesPage(db);
    if (page === 'reports') { content.innerHTML = Reports.page(db); Reports.bind(); }
    if (page === 'booking') {
      const view = Rentals.booking(db);
      content.innerHTML = view.html ?? view;
      view.bind?.();
    }
    if (['catalogue','inventory','user-rentals','admin-rentals'].includes(page)) {
      const inventory = page === 'inventory';
      const gear = inventory || page === 'catalogue';
      const admin = inventory || page === 'admin-rentals';
      const params = new URLSearchParams(location.search);
      const queue = admin && !gear ? ({ collection:'Confirmed', returns:'Picked Up' })[params.get('queue')] ?? '' : '';
      const title = gear ? (inventory ? 'Equipment inventory' : 'Browse equipment') : (admin ? ({ Confirmed:'Equipment collection', 'Picked Up':'Equipment returns' })[queue] ?? 'Rental management' : 'My rentals');
      const action = inventory ? '<button class="btn btn-primary" data-gear="new"><i aria-hidden="true" class="bi bi-plus-lg"></i> Add equipment</button>' :
        !admin && session?.role === 'user' ? `<a href="${root}user/booking.html" class="btn btn-primary"><i aria-hidden="true" class="bi bi-bag-plus"></i> New rental</a>` : '';
      content.innerHTML = heading(title, gear ? (inventory ? 'Manage gear, rental rates and usable stock.' : 'Find rental gear for the trail and campsite.') : 'Review rental details and track booking status.', action) +
        (gear ? Equipment.filterForm(db) : Rentals.filters(admin,queue)) + '<div class="result-toolbar"><p id="result-count" aria-live="polite" class="mb-0"></p></div><div id="results"></div>';
      const filter = content.querySelector('.filters');
      const selected = { ...filterValues };
      if (!Object.hasOwn(selected,'category') && params.has('category')) selected.category = params.get('category');
      for (const [name, value] of Object.entries(selected)) if (filter.elements[name]) filter.elements[name].value = value;
      bindFilters(filter, () => {
        const fresh = DB.read(), applied = values(filter);
        const records = gear ? Equipment.filtered(fresh, applied, admin) : Rentals.filtered(fresh, applied, admin ? null : session.person, queue);
        content.querySelector('#result-count').textContent = records.length + ' matching ' + (gear ? 'equipment types' : 'rentals');
        content.querySelector('#results').innerHTML = inventory ? Equipment.table(fresh, records) :
          gear ? (records.length ? '<div class="gear-grid">' + records.map(item => Equipment.card(fresh, item)).join('') + '</div>' : '<p class="empty surface">No equipment matches these filters.</p>') :
          Rentals.table(fresh, records, admin);
      });
    }
  }
  function init() {
    const session = Auth.current();
    const adminPages = ['admin-dashboard','inventory','categories','admin-rentals','reports'];
    const hikerPages = ['user-dashboard','booking','user-rentals'];
    const required = adminPages.includes(page) ? 'admin' : hikerPages.includes(page) ? 'user' : null;
    if (required && session?.role !== required) {
      location.replace(root + (session ? session.role + '/dashboard.html' : 'login.html'));
      return;
    }
    if (session && ['login','register'].includes(page)) {
      location.replace(root + session.role + '/dashboard.html');
      return;
    }
    const accountLayout = required || (page === 'catalogue' && session?.role === 'user');
    app.innerHTML = (accountLayout ? shell(session) : publicNav(session) + (page === 'home' ? '<div id="content"></div>' : `<main id="content" class="${page === 'catalogue' ? 'site-frame section-space' : ''}"></main>`) + (page === 'home' ? '' : footer())) + '<div id="modal-slot"></div>';
    refresh();
    const notice = sessionStorage.getItem('peakgear.notice');
    if (notice) { sessionStorage.removeItem('peakgear.notice'); message(notice); }
    app.addEventListener('error', event => {
      const image = event.target;
      if (image instanceof HTMLImageElement && !image.dataset.fallback) {
        image.dataset.fallback = 'true';
        image.src = root + 'assets/images/forest.webp';
      }
    }, true);
    app.addEventListener('click', async event => {
      const button = event.target.closest('button');
      if (!button) return;
      try {
        if (button.dataset.gear) await Equipment.click(button);
        if (button.dataset.category) await Equipment.categoryClick(button);
        if (button.dataset.rental) await Rentals.click(button);
        if (button.dataset.ui === 'profile') Auth.profile();
        if (button.dataset.ui === 'logout') Auth.logout();
        if (button.dataset.ui === 'sidebar') {
          const collapsed = document.querySelector('.app-shell').classList.toggle('sidebar-toggle');
          button.setAttribute('aria-expanded', String(matchMedia('(min-width: 901px)').matches ? !collapsed : collapsed));
        }
      } catch (error) { message(error.message, 'error'); }
    });
  }
  return { root, e, money, date, badge, values, field, select, textarea, heading, table, filters, bindFilters, message, confirm, modal, form, refresh, init };
})();
UI.init();
