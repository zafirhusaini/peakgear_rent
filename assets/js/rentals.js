'use strict';
const Rentals = (() => {
  const statuses = ['Pending', 'Confirmed', 'Picked Up', 'Returned', 'Rejected', 'Cancelled'];
  const itemName = (db, line) => db.equipment_items.find(item => item.id === line.equipment_id)?.name ?? 'Equipment';
  const customer = (db, rental) => db.users.find(user => user.id === rental.user_id);
  const cartKey = () => 'peakgear.cart.' + Auth.current()?.person.id;
  const cart = () => JSON.parse(sessionStorage.getItem(cartKey()) || '{}');
  function addToCart(id) {
    const items = cart();
    items[id] = (items[id] || 0) + 1;
    sessionStorage.setItem(cartKey(), JSON.stringify(items));
  }
  function checkDates(start, end) {
    DB.fail(!/^\d{4}-\d{2}-\d{2}$/.test(start ?? '') || !Number.isFinite(Date.parse(start)) || start < DB.date(), 'Choose a pickup date today or later.');
    DB.fail(!/^\d{4}-\d{2}-\d{2}$/.test(end ?? '') || !Number.isFinite(Date.parse(end)) || end < start, 'Expected return must be on or after pickup.');
  }
  function verifyLines(db, lines, start, end, exclude) {
    DB.fail(!lines.length, 'Add at least one equipment item.');
    DB.fail(new Set(lines.map(line => line.equipment_id)).size !== lines.length, 'Add each equipment item only once.');
    for (const line of lines) {
      const item = db.equipment_items.find(entry => entry.id === line.equipment_id);
      DB.fail(!DB.bookable(item), 'An equipment item is no longer available to rent.');
      DB.fail(!Number.isSafeInteger(line.quantity) || line.quantity < 1, 'Enter a whole quantity of at least one.');
      const available = DB.available(db, item, start, end, exclude);
      DB.fail(line.quantity > available, item.name + ' has only ' + available + ' available for those dates.');
    }
  }
  function saveBooking(account, editId, values, quantities) {
    return DB.change(db => {
      const existing = db.rentals.find(r => r.id === editId && r.user_id === account.id);
      DB.fail(editId && existing?.status !== 'Pending', 'Only your pending bookings can be edited.');
      const start = values.pickup_date, end = values.return_due_date;
      checkDates(start, end);
      const requested = Object.entries(quantities).map(([equipment_id, quantity]) => ({ equipment_id, quantity: Number(quantity) }));
      verifyLines(db, requested, start, end, editId);
      const rental = existing ?? DB.record({ rental_code: DB.nextCode(db), user_id: account.id, admin_id: null, actual_return_date: null, status: 'Pending', admin_remarks: '' });
      const prior = DB.lines(db, rental);
      const rental_days = DB.days(start, end);
      const items = requested.map(line => {
        const rate = prior.find(entry => entry.equipment_id === line.equipment_id)?.daily_rate ?? db.equipment_items.find(item => item.id === line.equipment_id).daily_rate;
        return DB.record({ ...line, rental_id: rental.id, daily_rate: rate, subtotal: Math.round(line.quantity * rate * rental_days * 100) / 100, returned_qty: null, damaged_qty: null, return_condition: null });
      });
      Object.assign(rental, { pickup_date: start, return_due_date: end, rental_days, total_amount: items.reduce((total, line) => total + Math.round(line.subtotal * 100), 0) / 100, deposit_amount: 0, remarks: values.remarks ?? '', updated_at: DB.stamp() });
      if (!existing) db.rentals.push(rental);
      db.rental_items = db.rental_items.filter(line => line.rental_id !== rental.id).concat(items);
      return rental;
    });
  }
  function booking(db) {
    const account = Auth.current().person;
    const editId = new URLSearchParams(location.search).get('edit');
    const existing = db.rentals.find(r => r.id === editId && r.user_id === account.id && r.status === 'Pending');
    if (editId && !existing) return UI.heading('Booking unavailable', 'You can edit only your own pending bookings.', '<a class="btn btn-primary" href="rentals.html">My rentals</a>');
    const choices = db.equipment_items.filter(item => DB.bookable(item) && item.total_stock > 0);
    const oldLines = existing ? DB.lines(db, existing) : [];
    const quantities = existing ? Object.fromEntries(oldLines.map(line => [line.equipment_id, line.quantity])) : cart();
    return {
      html: UI.heading(existing ? 'Edit rental' : 'New rental', existing ? existing.rental_code : 'Choose pickup dates and add gear for your trip.', '<a class="btn btn-outline-primary" href="equipment.html">Browse equipment</a>') +
      `<form id="booking-form" class="booking-grid"><section class="surface p-4"><h2>Booking details</h2>
        <p class="text-secondary">${UI.e(account.name)} · ${UI.e(account.email)} · ${UI.e(account.phone)}</p>
        <p class="small text-secondary">${existing ? UI.e(existing.rental_code) : 'A rental reference is assigned on submission.'}</p>
        <div class="form-columns">${UI.field('Pickup date', 'pickup_date', existing?.pickup_date ?? DB.date(), 'date', true, '', 'min="' + DB.date() + '"')}${UI.field('Expected return date', 'return_due_date', existing?.return_due_date ?? DB.date(1), 'date')}</div>
        <p class="small text-secondary">Rental days run from pickup up to the expected return date, with a one-day minimum.</p>
        <div class="d-flex align-items-end gap-2">${UI.select('Equipment', 'equipment_picker', [['', 'Select equipment'], ...choices.map(item => [item.id, item.name])])}<button id="add-line" type="button" class="btn btn-outline-primary mb-3 flex-shrink-0">Add item</button></div>
        <div id="booking-lines"></div>${UI.textarea('Additional remarks', 'remarks', existing?.remarks)}</section>
        <aside class="surface p-4"><h2>Rental summary</h2><div id="booking-summary"></div><p id="booking-error" class="text-danger" role="alert"></p><button class="btn btn-primary w-100">${existing ? 'Update booking' : 'Submit rental request'}</button><p class="small text-secondary mt-3 mb-0">Pending requests are subject to approval. No payment is collected here.</p></aside></form>`,
      bind() {
        const form = document.querySelector('#booking-form');
        const lines = document.querySelector('#booking-lines');
        const summary = document.querySelector('#booking-summary');
        const error = document.querySelector('#booking-error');
        function update(redraw) {
          const { pickup_date: start, return_due_date: end } = UI.values(form);
          const duration = Number.isFinite(DB.days(start, end)) && end >= start ? DB.days(start, end) : 0;
          const fresh = DB.read();
          let total = 0;
          const rows = Object.entries(quantities).map(([id, quantity]) => {
            const item = fresh.equipment_items.find(entry => entry.id === id);
            const available = duration && item ? DB.available(fresh, item, start, end, editId) : 0;
            const rate = oldLines.find(line => line.equipment_id === id)?.daily_rate ?? item?.daily_rate ?? 0;
            const subtotal = Math.round((Number(quantity) || 0) * rate * duration * 100);
            total += subtotal;
            return [id, item?.name ?? 'Unavailable equipment', quantity, available, rate, subtotal];
          });
          if (redraw) lines.innerHTML = rows.length ? rows.map(([id, name, quantity]) => `<div class="booking-line"><strong>${UI.e(name)}</strong><label class="small">Quantity<input class="form-control" type="number" min="1" step="1" required data-quantity="${UI.e(id)}" value="${UI.e(quantity)}"></label><button class="btn btn-sm btn-outline-danger" type="button" data-remove="${UI.e(id)}">Remove</button></div>`).join('') : '<p class="empty">Add equipment to start your rental.</p>';
          summary.innerHTML = `<p class="small text-secondary">${duration} rental day${duration === 1 ? '' : 's'}</p>` + rows.map(([, name, quantity, available, rate, subtotal]) => `<div class="summary-line"><strong>${UI.e(name)}</strong><div>${UI.e(quantity)} × ${UI.money(rate)} × ${duration} · ${UI.money(subtotal / 100)}</div><small class="${quantity > available ? 'text-danger' : 'text-secondary'}">${available} available for these dates</small></div>`).join('') +
          `<div class="summary-total"><span>Rental total</span><strong>${UI.money(total / 100)}</strong></div><div class="d-flex justify-content-between"><span>Deposit</span><span>${UI.money(0)}</span></div>`;
        }
        form.querySelector('#add-line').onclick = () => {
          const id = form.elements.equipment_picker.value;
          if (!id) return;
          if (Object.hasOwn(quantities, id)) { error.textContent = 'This item is already in your rental. Change its quantity instead.'; return; }
          quantities[id] = 1;
          error.textContent = '';
          update(true);
        };
        lines.onclick = event => {
          if (!event.target.dataset.remove) return;
          delete quantities[event.target.dataset.remove];
          update(true);
        };
        form.oninput = event => {
          if (event.target.dataset.quantity) quantities[event.target.dataset.quantity] = event.target.value;
          if (event.target.name === 'pickup_date') form.elements.return_due_date.min = event.target.value;
          error.textContent = '';
          update(false);
        };
        form.elements.return_due_date.min = form.elements.pickup_date.value;
        form.onsubmit = async event => {
          event.preventDefault();
          event.submitter.disabled = true;
          try {
            await saveBooking(account, editId, UI.values(form), quantities);
            if (!existing) sessionStorage.removeItem(cartKey());
            sessionStorage.setItem('peakgear.notice', existing ? 'Booking updated.' : 'Rental request submitted.');
            location.href = 'rentals.html';
          } catch (failure) {
            error.textContent = failure.message;
            event.submitter.disabled = false;
          }
        };
        update(true);
      }
    };
  }
  function filtered(db, values, account, queue = '') {
    const keyword = (values.search ?? '').toLowerCase();
    return db.rentals.filter(r =>
      (!account || r.user_id === account.id) &&
      (!queue || r.status === queue) &&
      (!values.status || r.status === values.status) &&
      (!values.from || r.pickup_date >= values.from) &&
      (!values.to || r.pickup_date <= values.to) &&
      (r.rental_code.toLowerCase().includes(keyword) || (!account && customer(db, r)?.name.toLowerCase().includes(keyword)))
    ).sort((a, b) => b.created_at.localeCompare(a.created_at) || b.rental_code.localeCompare(a.rental_code));
  }
  function filters(admin, queue) {
    return UI.filters([
      UI.field('Search rentals', 'search', '', 'search', false, admin ? 'Reference or hiker name' : 'Rental reference'),
      ...(queue ? [] : [UI.select('Status', 'status', [['', 'All statuses'], ...statuses.map(s => [s, s])])]),
      UI.field('Pickup from', 'from', '', 'date', false), UI.field('Pickup through', 'to', '', 'date', false)
    ]);
  }
  function buttons(rental, admin) {
    const actions = [['details', 'View']];
    if (!admin) {
      actions.push(['pdf', 'Rental slip']);
      if (rental.status === 'Pending') actions.push(['edit', 'Edit'], ['cancel', 'Cancel']);
      if (['Cancelled','Rejected'].includes(rental.status) && !rental.collected_at && !rental.actual_return_date) actions.push(['delete', 'Delete']);
    }
    if (admin && rental.status === 'Pending') actions.push(['approve', 'Approve'], ['reject', 'Reject']);
    if (admin && rental.status === 'Confirmed') actions.push(['collect', 'Collect'], ['cancel', 'Cancel']);
    if (admin && rental.status === 'Picked Up') actions.push(['return', 'Process return']);
    return `<div class="table-actions">${actions.map(([key, label]) => `<button class="btn btn-sm btn-${['approve','collect','return'].includes(key) ? 'primary' : 'outline-primary'}" data-rental="${key}" data-id="${rental.id}">${label}</button>`).join('')}</div>`;
  }
  function table(db, rentals, admin, compact = false) {
    return UI.table(['Reference', ...(admin ? ['Hiker'] : []), 'Pickup', 'Expected return', 'Units', 'Total', 'Status', 'Actions'], rentals.map(r => [
      `<strong>${UI.e(r.rental_code)}</strong>`, ...(admin ? [UI.e(customer(db, r)?.name ?? '')] : []),
      UI.date(r.pickup_date), UI.date(r.return_due_date), DB.lines(db, r).reduce((sum, line) => sum + line.quantity, 0),
      UI.money(r.total_amount), UI.badge(r.status) + (DB.overdue(r) ? ' ' + UI.badge('Overdue') : ''),
      compact ? `<button class="btn btn-sm btn-outline-primary" data-rental="details" data-id="${r.id}">View</button>` : buttons(r, admin)
    ]), 'No rental records match these filters.');
  }
  function details(db, rental) {
    const hiker = customer(db, rental);
    UI.modal(rental.rental_code, `<div class="mb-3">${UI.badge(rental.status)} ${DB.overdue(rental) ? UI.badge('Overdue') : ''}</div>
      <dl class="detail-grid">${Object.entries({ Hiker: hiker.name, Contact: hiker.phone + ' · ' + hiker.email, Pickup: UI.date(rental.pickup_date), 'Expected return': UI.date(rental.return_due_date), 'Actual return': rental.actual_return_date ? UI.date(rental.actual_return_date) : '—', 'Rental days': rental.rental_days, 'Rental total': UI.money(rental.total_amount), Deposit: UI.money(rental.deposit_amount) }).map(([label, value]) => `<div><dt>${label}</dt><dd>${UI.e(value)}</dd></div>`).join('')}</dl>
      ${UI.table(['Equipment','Quantity','Daily rate','Subtotal', ...(rental.status === 'Returned' ? ['Inspection'] : [])], DB.lines(db, rental).map(line => [UI.e(itemName(db, line)), line.quantity, UI.money(line.daily_rate), UI.money(line.subtotal), ...(rental.status === 'Returned' ? [`${line.returned_qty} returned · ${line.damaged_qty} damaged · ${line.quantity - line.returned_qty} lost<br>${UI.e(line.return_condition)} ${UI.e(line.inspection_remarks ?? '')}`] : [])]))}
      <p><strong>Hiker remarks</strong><br>${UI.e(rental.remarks || '—')}</p><p><strong>Administrator remarks</strong><br>${UI.e(rental.admin_remarks || '—')}</p>`, true);
  }
  function transition(account, id, action, values = {}) {
    return DB.change(db => {
      const rental = db.rentals.find(r => r.id === id && (account.role === 'admin' || r.user_id === account.person.id));
      DB.fail(!rental, 'Rental record is unavailable.');
      const admin = account.role === 'admin';
      const rules = { approve: ['Pending','Confirmed'], reject: ['Pending','Rejected'], collect: ['Confirmed','Picked Up'], return: ['Picked Up','Returned'] };
      const items = DB.lines(db, rental);
      let next;
      if (action === 'delete') {
        DB.fail(admin || !['Rejected', 'Cancelled'].includes(rental.status) || rental.collected_at || rental.actual_return_date, 'This rental cannot be deleted.');
        db.rental_items = db.rental_items.filter(line => line.rental_id !== id);
        db.rentals = db.rentals.filter(r => r.id !== id);
        return;
      }
      if (action === 'cancel') {
        DB.fail(rental.status !== 'Pending' && !(admin && rental.status === 'Confirmed'), 'This rental cannot be cancelled.');
        next = 'Cancelled';
      } else {
        DB.fail(!admin || rules[action]?.[0] !== rental.status, 'This action is unavailable for the current rental status.');
        next = rules[action][1];
      }
      if (action === 'approve') {
        checkDates(rental.pickup_date, rental.return_due_date);
        verifyLines(db, items, rental.pickup_date, rental.return_due_date, id);
      }
      if (action === 'reject') DB.fail(!values.remarks, 'Enter a reason for rejecting the booking.');
      if (action === 'collect') {
        DB.fail(DB.date() < rental.pickup_date || DB.date() > rental.return_due_date || rental.collected_at, 'Collection must occur between pickup and the expected return date.');
        for (const line of items) {
          const item = db.equipment_items.find(entry => entry.id === line.equipment_id);
          DB.fail(!DB.bookable(item) || DB.physical(db, item) < line.quantity, itemName(db, line) + ' is no longer physically available in the required quantity.');
        }
        rental.collected_at = DB.date();
        rental.collected_by = account.person.id;
      }
      if (action === 'return') {
        DB.fail(rental.actual_return_date || DB.date() < rental.collected_at, 'This rental cannot be returned today.');
        for (const line of items) {
          const returned = Number(values['returned_' + line.id]), damaged = Number(values['damaged_' + line.id]);
          const condition = values['condition_' + line.id];
          DB.fail(!Number.isSafeInteger(returned) || !Number.isSafeInteger(damaged) || returned < 0 || returned > line.quantity || damaged < 0 || damaged > returned, 'Enter valid returned and damaged quantities for ' + itemName(db, line) + '.');
          DB.fail(!['Good','Fair','Damaged','Lost'].includes(condition) || (condition === 'Lost') !== (returned === 0) || (condition === 'Damaged') !== (damaged > 0), 'Choose a condition that matches the inspection quantities for ' + itemName(db, line) + '.');
          const item = db.equipment_items.find(entry => entry.id === line.equipment_id);
          item.total_stock -= line.quantity - returned + damaged;
          item.updated_at = DB.stamp();
          Object.assign(line, { returned_qty: returned, damaged_qty: damaged, return_condition: condition, inspection_remarks: values['inspection_' + line.id] ?? '', updated_at: DB.stamp() });
        }
        rental.actual_return_date = DB.date();
        rental.returned_by = account.person.id;
      }
      if (admin) rental.admin_id = account.person.id;
      if (values.remarks) rental.admin_remarks = values.remarks;
      Object.assign(rental, { status: next, updated_at: DB.stamp() });
    });
  }
  async function click(button) {
    const account = Auth.current();
    if (!account) return;
    const db = DB.read();
    const rental = db.rentals.find(r => r.id === button.dataset.id && (account.role === 'admin' || r.user_id === account.person.id));
    if (!rental) return;
    const action = button.dataset.rental;
    if (action === 'details') return details(db, rental);
    if (action === 'pdf') return Reports.slip(db, rental);
    if (action === 'edit') return location.assign(UI.root + 'user/booking.html?edit=' + encodeURIComponent(rental.id));
    if (['approve','reject'].includes(action)) {
      if (account.role !== 'admin') return;
      const verb = action === 'approve' ? 'Approve' : 'Reject';
      let remarks;
      if (window.Swal) {
        const result = await Swal.fire({ title: verb + ' ' + rental.rental_code + '?', input: 'textarea', inputLabel: action === 'reject' ? 'Rejection reason' : 'Administrator remarks (optional)', showCancelButton: true, confirmButtonText: verb, confirmButtonColor: '#166534', inputValidator: value => action === 'reject' && !value.trim() ? 'Enter a rejection reason.' : undefined });
        if (!result.isConfirmed) return;
        remarks = result.value.trim();
      } else {
        remarks = window.prompt(verb + ' ' + rental.rental_code + '? Enter administrator remarks.');
        if (remarks === null) return;
        remarks = remarks.trim();
      }
      await transition(account, rental.id, action, { remarks });
      UI.refresh();
      return UI.message('Rental ' + (action === 'approve' ? 'confirmed.' : 'rejected.'));
    }
    if (action === 'collect') {
      const hiker = customer(db, rental);
      return UI.form('Collect ' + rental.rental_code, `<p>${UI.e(hiker.name)} · Pickup ${UI.date(rental.pickup_date)} · ${UI.money(rental.total_amount)}</p>${UI.table(['Equipment','Approved quantity'], DB.lines(db, rental).map(line => [UI.e(itemName(db, line)), line.quantity]))}<p>Collection date: ${UI.date(DB.date())}</p>`, () => transition(account, rental.id, action), 'Mark as picked up');
    }
    if (action === 'return') {
      const markup = DB.lines(db, rental).map(line => `<fieldset class="inspection"><legend>${UI.e(itemName(db, line))} · ${line.quantity} rented</legend><div class="form-columns">
        ${UI.field('Returned quantity', 'returned_' + line.id, line.quantity, 'number', true, '', 'min="0" max="' + line.quantity + '" data-returned="' + line.quantity + '"')}
        ${UI.field('Damaged quantity', 'damaged_' + line.id, 0, 'number', true, '', 'min="0" max="' + line.quantity + '"')}
        ${UI.select('Condition', 'condition_' + line.id, ['Good','Fair','Damaged','Lost'].map(value => [value, value]))}</div>
        <p class="small text-secondary">Lost quantity: <output>0</output></p>${UI.textarea('Inspection remarks', 'inspection_' + line.id)}</fieldset>`).join('');
      const form = UI.form('Return ' + rental.rental_code, markup, values => transition(account, rental.id, action, values), 'Complete return', true);
      form.addEventListener('input', event => {
        const field = event.target;
        if (field.dataset.returned) field.closest('fieldset').querySelector('output').textContent = Math.max(0, Number(field.dataset.returned) - Number(field.value));
      });
      return;
    }
    if (['delete','cancel'].includes(action) && await UI.confirm(action === 'delete' ? 'Delete rental?' : 'Cancel rental?', rental.rental_code)) {
      await transition(account, rental.id, action);
      UI.refresh();
      UI.message(action === 'delete' ? 'Rental deleted.' : 'Rental cancelled.');
    }
  }
  return { statuses, itemName, customer, addToCart, booking, filtered, filters, table, click, saveBooking, transition };
})();
