'use strict';
const Equipment = (() => {
  const conditions = ['Good', 'Fair', 'Maintenance', 'Damaged'];
  const category = (db, item) => db.equipment_categories.find(c => c.id === item.category_id)?.name ?? 'Uncategorised';
  const image = item => /^(tent|pack|sleep|light|cook)$/.test(item.image) ? UI.root + 'assets/images/' + item.image + '.webp' : /^https?:\/\//i.test(item.image ?? '') ? item.image : UI.root + 'assets/images/tent.webp';
  function card(db, item) {
    return `<article class="gear-card"><div class="gear-image"><img src="${UI.e(image(item))}" alt="${UI.e(item.name)}" loading="lazy"><span class="image-label">${UI.e(category(db, item))}</span></div>
      <div class="gear-body"><div class="small text-secondary">${UI.e(item.item_code)} · ${UI.e(item.condition_status)}</div><h3>${UI.e(item.name)}</h3>
      <p class="gear-description">${UI.e(item.description)}</p>
      <div class="gear-price"><strong>${UI.money(item.daily_rate)}</strong><span> / day</span><span class="stock-label ${item.available_stock ? '' : 'muted-stock'}">${item.available_stock} available</span></div>
      <div class="d-flex gap-2 mt-3"><button class="btn btn-outline-primary btn-sm flex-fill" data-gear="details" data-id="${item.id}">View details</button>
      <button class="btn btn-primary btn-sm flex-fill" data-gear="add" data-id="${item.id}" ${!DB.bookable(item) || !item.total_stock ? 'disabled' : ''}><i aria-hidden="true" class="bi bi-plus-lg"></i> Add to rental</button></div></div></article>`;
  }
  function filtered(db, values, admin) {
    const keyword = (values.search || '').toLowerCase();
    return db.equipment_items.filter(item =>
      (admin || item.is_active) &&
      [item.name, item.item_code].some(value => value.toLowerCase().includes(keyword)) &&
      (!values.category || item.category_id === values.category) &&
      (!values.condition || item.condition_status === values.condition) &&
      (!values.availability || (values.availability === 'available' ? item.available_stock > 0 : item.available_stock === 0)));
  }
  function filterForm(db) {
    return UI.filters([
      UI.field('Search equipment', 'search', '', 'search', false, 'Name or equipment code'),
      UI.select('Category', 'category', [['', 'All categories'], ...db.equipment_categories.map(c => [c.id, c.name])]),
      UI.select('Availability', 'availability', [['', 'Any availability'], ['available', 'Available today'], ['unavailable', 'Unavailable today']]),
      UI.select('Condition', 'condition', [['', 'All conditions'], ...conditions.map(c => [c, c])])
    ]);
  }
  function table(db, items) {
    return UI.table(['Equipment', 'Category', 'Rate / day', 'Usable stock', 'Available today', 'Condition', 'Status', 'Actions'], items.map(item => [
      `<strong>${UI.e(item.name)}</strong><div class="small text-secondary">${UI.e(item.item_code)}</div>`,
      UI.e(category(db, item)), UI.money(item.daily_rate), item.total_stock, item.available_stock, UI.badge(item.condition_status),
      UI.badge(item.is_active ? 'Active' : 'Inactive'), actions(item)
    ]), 'No equipment matches these filters.');
  }
  function actions(item) {
    return `<div class="table-actions">${[['details','View'],['edit','Edit'],['delete','Delete']].map(([action,label]) => `<button class="btn btn-sm ${action === 'delete' ? 'btn-outline-danger' : 'btn-outline-primary'}" data-gear="${action}" data-id="${item.id}">${label}</button>`).join('')}</div>`;
  }
  function edit(item) {
    const db = DB.read();
    if (!db.equipment_categories.length) return UI.message('Create an equipment category before adding inventory.', 'warning');
    UI.form(item ? 'Edit equipment' : 'Add equipment',
      UI.field('Equipment name', 'name', item?.name) + UI.field('Equipment code', 'item_code', item?.item_code) +
      UI.select('Category', 'category_id', db.equipment_categories.map(c => [c.id, c.name]), item?.category_id) +
      UI.textarea('Description', 'description', item?.description, true) +
      UI.field('Equipment image URL', 'image', /^https?:/i.test(item?.image ?? '') ? item.image : '', 'url', false) +
      `<div class="form-columns">${UI.field('Weight (g)', 'weight_grams', item?.weight_grams ?? 0, 'number')}${UI.field('Daily rate (RM)', 'daily_rate', item?.daily_rate ?? 0, 'number', true, '', 'min="0" step="0.01"')}${UI.field('Usable stock', 'total_stock', item?.total_stock ?? 0, 'number')}</div>` +
      UI.select('Condition', 'condition_status', conditions.map(c => [c, c]), item?.condition_status) +
      UI.select('Status', 'is_active', [['true', 'Active'], ['false', 'Inactive']], String(item?.is_active ?? true)) +
      (item ? `<p class="small text-secondary">Available today: ${item.available_stock}. Availability is calculated from rental records.</p>` : ''),
    values => DB.change(data => {
      DB.fail(Auth.current()?.role !== 'admin', 'Administrator access is required.');
      const existing = data.equipment_items.find(entry => entry.id === item?.id);
      DB.fail(item && !existing, 'This equipment record has been removed.');
      const code = values.item_code.toUpperCase();
      DB.fail(!code || !values.name || !values.description, 'Enter an equipment name, code and description.');
      DB.fail(data.equipment_items.some(entry => entry.id !== item?.id && entry.item_code === code), 'This equipment code already exists.');
      DB.fail(!data.equipment_categories.some(c => c.id === values.category_id), 'Select a valid category.');
      const stock = Number(values.total_stock), weight = Number(values.weight_grams), rate = Number(values.daily_rate);
      DB.fail(!Number.isSafeInteger(stock) || stock < 0 || !Number.isSafeInteger(weight) || weight < 0 || !Number.isFinite(rate) || rate < 0, 'Enter a valid stock quantity, weight and rate.');
      DB.fail(values.image && !/^https?:\/\//i.test(values.image), 'Enter an HTTP or HTTPS image URL.');
      const active = values.is_active === 'true';
      if (existing) {
        const reserved = data.rentals.filter(r => ['Confirmed', 'Picked Up'].includes(r.status) && DB.lines(data, r).some(line => line.equipment_id === item.id));
        if (reserved.length) {
          DB.fail(!DB.bookable({ is_active: active, condition_status: values.condition_status }), 'Finish or cancel open rentals before deactivating or changing this equipment to an unusable condition.');
          const peak = Math.max(existing.total_stock - DB.physical(data, existing), ...reserved.filter(r => r.status === 'Confirmed').map(r => existing.total_stock - DB.available(data, existing, r.pickup_date, r.return_due_date)));
          DB.fail(stock < peak, 'Stock cannot be lower than the quantity already reserved or collected.');
        }
      }
      const fields = { ...values, item_code: code, image: values.image || (/^(tent|pack|sleep|light|cook)$/.test(existing?.image ?? '') ? existing.image : ''), weight_grams: weight, total_stock: stock, daily_rate: rate, is_active: active, updated_at: DB.stamp() };
      if (existing) Object.assign(existing, fields);
      else data.equipment_items.push(DB.record(fields));
    }), 'Save equipment');
  }
  function details(db, item) {
    UI.modal(item.name, `<img class="detail-image mb-3" src="${UI.e(image(item))}" alt="${UI.e(item.name)}">
    <p>${UI.e(item.description)}</p><dl class="detail-grid">${Object.entries({ Code: item.item_code, Category: category(db, item), Weight: item.weight_grams + ' g', 'Daily rate': UI.money(item.daily_rate), 'Usable stock': item.total_stock, 'Available today': item.available_stock, Condition: item.condition_status, Status: item.is_active ? 'Active' : 'Inactive' }).map(([label, value]) => `<div><dt>${label}</dt><dd>${UI.e(value)}</dd></div>`).join('')}</dl>`);
  }
  async function click(button) {
    const db = DB.read();
    const item = db.equipment_items.find(entry => entry.id === button.dataset.id);
    const action = button.dataset.gear;
    if (action === 'new' && Auth.current()?.role === 'admin') return edit();
    if (!item || (!item.is_active && Auth.current()?.role !== 'admin')) return;
    if (action === 'details') return details(db, item);
    if (action === 'add' && DB.bookable(item)) {
      const role = Auth.current()?.role;
      if (role === 'admin') return UI.message('Log in as a hiker to rent equipment.', 'info');
      if (!role) return location.assign(UI.root + 'login.html');
      Rentals.addToCart(item.id);
      return UI.message(item.name + ' added to your rental.');
    }
    if (Auth.current()?.role !== 'admin') return;
    if (action === 'edit') return edit(item);
    if (action === 'delete' && await UI.confirm('Delete equipment?', item.name + ' will be removed from inventory.')) {
      await DB.change(data => {
        DB.fail(data.rental_items.some(line => line.equipment_id === item.id), 'This equipment has rental history. Deactivate it instead.');
        data.equipment_items = data.equipment_items.filter(entry => entry.id !== item.id);
      });
      UI.refresh();
      UI.message('Equipment deleted.');
    }
  }
  async function categoryClick(button) {
    if (Auth.current()?.role !== 'admin') return;
    const cat = DB.read().equipment_categories.find(c => c.id === button.dataset.id);
    if (button.dataset.category === 'view' && cat) return UI.modal(cat.name, `<p>${UI.e(cat.description)}</p><p class="small text-secondary">Category ID · ${UI.e(cat.id)}</p>`);
    if (button.dataset.category === 'delete' && cat) {
      if (!await UI.confirm('Delete category?', cat.name + ' will be removed.')) return;
      await DB.change(db => {
        DB.fail(db.equipment_items.some(item => item.category_id === cat.id), 'Move equipment out of this category before deleting it.');
        db.equipment_categories = db.equipment_categories.filter(c => c.id !== cat.id);
      });
      UI.refresh();
      return UI.message('Category deleted.');
    }
    UI.form(cat ? 'Edit category' : 'Add category', UI.field('Category name', 'name', cat?.name) + UI.textarea('Description', 'description', cat?.description, true), values => DB.change(db => {
      DB.fail(!values.name || !values.description, 'Enter a name and description.');
      DB.fail(db.equipment_categories.some(c => c.id !== cat?.id && c.name.toLowerCase() === values.name.toLowerCase()), 'This category name already exists.');
      if (cat) {
        const existing = db.equipment_categories.find(c => c.id === cat.id);
        DB.fail(!existing, 'This category was removed.');
        Object.assign(existing, values, { updated_at: DB.stamp() });
      } else db.equipment_categories.push(DB.record(values));
    }), 'Save category');
  }
  function categoriesPage(db) {
    return UI.heading('Equipment categories', 'Organise inventory by equipment type.', '<button class="btn btn-primary" data-category="new"><i aria-hidden="true" class="bi bi-plus-lg"></i> Add category</button>') +
      UI.table(['Category', 'Description', 'Equipment types', 'Actions'], db.equipment_categories.map(cat => [
        `<strong>${UI.e(cat.name)}</strong>`, UI.e(cat.description), db.equipment_items.filter(item => item.category_id === cat.id).length,
        `<div class="table-actions">${['view', 'edit', 'delete'].map(action => `<button class="btn btn-sm ${action === 'delete' ? 'btn-outline-danger' : 'btn-outline-primary'}" data-category="${action}" data-id="${cat.id}">${action[0].toUpperCase() + action.slice(1)}</button>`).join('')}</div>`
      ]), 'No equipment categories yet.');
  }
  return { category, image, card, filtered, filterForm, table, click, categoryClick, categoriesPage };
})();
