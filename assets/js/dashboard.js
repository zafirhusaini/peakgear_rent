'use strict';
const Dashboard = (() => {
  const stat = (label, value, icon) => `<article class="surface stat"><span class="stat-icon"><i aria-hidden="true" class="bi bi-${icon}"></i></span><div><span>${label}</span><strong>${value}</strong></div></article>`;
  function user(db, account) {
    const records = Rentals.filtered(db, {}, account);
    const count = (...statuses) => records.filter(r => statuses.includes(r.status)).length;
    const upcoming = records.filter(r => r.status === 'Confirmed' && r.return_due_date >= DB.date()).sort((a,b) => a.pickup_date.localeCompare(b.pickup_date))[0];
    return UI.heading('Welcome, ' + account.name.split(' ')[0], 'Check your bookings and get ready for your next trip.', '<a href="equipment.html" class="btn btn-primary"><i aria-hidden="true" class="bi bi-grid"></i> Browse equipment</a>') +
      `<div class="stat-grid">${stat('Total bookings', records.length, 'journal-text')}${stat('Pending bookings', count('Pending'), 'hourglass-split')}${stat('Active rentals', count('Confirmed','Picked Up'), 'backpack')}${stat('Completed rentals', count('Returned'), 'check2-circle')}</div>
      <section class="surface p-4 mb-4"><h2>Upcoming collection</h2>${upcoming ? `<p class="mb-2">${UI.e(upcoming.rental_code)} · ${UI.date(upcoming.pickup_date)}</p><button class="btn btn-sm btn-outline-primary" data-rental="details" data-id="${upcoming.id}">View booking</button>` : '<p class="text-secondary mb-0">You have no upcoming equipment collections.</p>'}</section>
      <h2>Recent rentals</h2>${Rentals.table(db, records.slice(0, 5), false, true)}`;
  }
  function admin(db) {
    const rentals = db.rentals;
    const count = (...statuses) => rentals.filter(r => statuses.includes(r.status)).length;
    const low = db.equipment_items.filter(item => DB.bookable(item) && item.available_stock <= 3).sort((a,b) => a.available_stock - b.available_stock);
    const recent = Rentals.filtered(db, {}, null).slice(0, 5);
    return UI.heading('Administrator dashboard', 'Monitor equipment, rental requests and stock levels.', '<a href="rentals.html" class="btn btn-primary">Manage rentals</a>') +
      `<div class="stat-grid admin-stats">${stat('Equipment types', db.equipment_items.length, 'grid')}${stat('Available units today', db.equipment_items.reduce((sum, i) => sum + i.available_stock, 0), 'boxes')}${stat('Pending rental requests', count('Pending'), 'hourglass-split')}${stat('Active rentals', count('Confirmed','Picked Up'), 'backpack')}${stat('Overdue returns', rentals.filter(DB.overdue).length, 'exclamation-circle')}${stat('Completed rental value', UI.money(rentals.filter(r => r.status === 'Returned').reduce((sum,r) => sum + r.total_amount, 0)), 'cash-stack')}</div>
      <div class="chart-grid"><section class="surface p-4"><h2>Monthly rental trend</h2><div class="chart"><canvas id="trend" role="img" aria-label="Monthly rental trend"></canvas></div></section><section class="surface p-4"><h2>Rental status distribution</h2><div class="chart"><canvas id="status-chart" role="img" aria-label="Rental status distribution"></canvas></div></section></div>
      <h2>Recent rental requests</h2>${Rentals.table(db, recent, true, true)}
      <h2 class="mt-4">Low-stock equipment</h2>${UI.table(['Equipment','Available today','Usable stock'], low.map(item => [UI.e(item.name),item.available_stock,item.total_stock]), 'No active equipment is low on stock.')}`;
  }
  function charts(db) {
    if (!window.Chart) {
      document.querySelectorAll('.chart').forEach(chart => chart.textContent = 'Charts are unavailable. Rental totals are shown above.');
      return;
    }
    const today = new Date(DB.date() + 'T12:00:00Z');
    const months = Array.from({ length: 6 }, (_, i) => new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + i - 5, 1)));
    const options = { responsive: true, maintainAspectRatio: false };
    new Chart(document.querySelector('#trend'), {
      type: 'bar',
      data: { labels: months.map(month => month.toLocaleDateString('en-MY', { month: 'short', timeZone: 'UTC' })), datasets: [{ label: 'Bookings by pickup month', backgroundColor: '#267349', data: months.map(month => db.rentals.filter(r => r.pickup_date.startsWith(month.toISOString().slice(0, 7))).length) }] },
      options: { ...options, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } }
    });
    new Chart(document.querySelector('#status-chart'), {
      type: 'doughnut',
      data: { labels: Rentals.statuses, datasets: [{ data: Rentals.statuses.map(status => db.rentals.filter(r => r.status === status).length), backgroundColor: ['#d97706','#4d7c0f','#247980','#166534','#af4839','#c0c8be'] }] },
      options: { ...options, plugins: { legend: { position: 'bottom' } } }
    });
  }
  return { user, admin, charts };
})();
