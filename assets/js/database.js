'use strict';
const DB = (() => {
  const key = 'peakgear.v1';
  const id = () => crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-');
  const stamp = () => new Date().toISOString();
  const record = fields => ({ id: id(), created_at: stamp(), updated_at: stamp(), ...fields });
  function date(offset = 0) {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kuala_Lumpur', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts();
    const value = type => parts.find(part => part.type === type).value;
    return new Date(Date.UTC(+value('year'), +value('month') - 1, +value('day') + offset)).toISOString().slice(0, 10);
  }
  const days = (start, end) => Math.max(1, Math.round((Date.parse(end) - Date.parse(start)) / 86400000));
  function nextCode(db) {
    const year = date().slice(0, 4);
    const prefix = 'RNT-' + year + '-';
    const used = db.rentals.filter(r => r.rental_code.startsWith(prefix)).map(r => Number(r.rental_code.slice(prefix.length)));
    db.sequence ??= {};
    db.sequence[year] = Math.max(db.sequence[year] ?? 0, ...used, 0) + 1;
    return prefix + String(db.sequence[year]).padStart(4, '0');
  }
  const categories = ['Tents & Shelters', 'Backpacks', 'Sleeping Systems', 'Lighting & Navigation', 'Cooking & Hydration'];
  const gear = [
    ['2-Person Camping Tent', 25, 8, 2200, 'tent', 'A compact, weather-ready shelter for two, with a ventilated mesh inner.'],
    ['4-Person Camping Tent', 40, 4, 4300, 'tent', 'A roomy shelter with a full rainfly for group camping.'],
    ['50L Hiking Backpack', 15, 12, 1450, 'pack', 'An adjustable trekking pack with a padded hip belt and rain cover.'],
    ['70L Expedition Backpack', 20, 5, 1900, 'pack', 'A high-capacity pack for longer treks and extra layers.'],
    ['Sleeping Bag', 10, 10, 1050, 'sleep', 'A compressible sleeping bag for cool nights at camp.'],
    ['Camping Sleeping Mat', 8, 8, 620, 'sleep', 'A lightweight insulated mat for a more comfortable night outdoors.'],
    ['LED Headlamp', 5, 16, 95, 'light', 'Hands-free illumination with multiple brightness settings.'],
    ['Portable Camping Lantern', 8, 5, 300, 'light', 'A compact lantern for soft, wide-area light at camp.'],
    ['Portable Camping Stove', 12, 6, 410, 'cook', 'A compact outdoor stove with adjustable heat.'],
    ['Camping Cookware Set', 10, 3, 720, 'cook', 'Nesting cookware sized for two hikers.']
  ];
  function seed() {
    const db = {
      users: ['Aina Rahman', 'Daniel Tan', 'Nur Izzati', 'Arjun Kumar', 'Sofia Lim'].map((name, i) => record({ name, email: i ? name.toLowerCase().replaceAll(' ', '.') + '@example.com' : 'hiker@peakgear.com', password: 'Hiker123!', phone: '012-555-010' + i, emergency_contact: '019-555-020' + i })),
      admins: [record({ name: 'PeakGear Administrator', email: 'admin@peakgear.com', password: 'Admin123!', staff_code: 'ADM-001', phone: '03-5550-0100', position: 'Rental Manager' })],
      equipment_categories: categories.map((name, i) => record({ name, description: ['Shelter for nights outdoors.', 'Carry essentials comfortably on the trail.', 'Rest well between hikes.', 'Stay oriented and visible after dark.', 'Prepare a hot meal at camp.'][i] })),
      equipment_items: [], rentals: [], rental_items: []
    };
    db.equipment_items = gear.map(([name, daily_rate, total_stock, weight_grams, image, description], i) => record({ name, daily_rate, total_stock, available_stock: total_stock, weight_grams, image, description, item_code: 'PG-' + String(i + 1).padStart(3, '0'), category_id: db.equipment_categories[Math.floor(i / 2)].id, condition_status: i === 3 ? 'Fair' : 'Good', is_active: true }));
    const examples = [
      ['Pending', 2, 4, 0], ['Confirmed', 5, 7, 0], ['Picked Up', -2, 2, 1],
      ['Returned', -8, -5, 0], ['Rejected', 3, 5, 2], ['Cancelled', 4, 6, 0],
      ['Returned', -23, -20, 3], ['Picked Up', -7, -3, 4], ['Pending', 3, 5, 2],
      ['Confirmed', 8, 10, 3], ['Returned', -43, -41, 1], ['Returned', -75, -73, 4]
    ];
    for (const [i, [status, start, end, user]] of examples.entries()) {
      const item = db.equipment_items[i % gear.length];
      const rental = record({ rental_code: nextCode(db), user_id: db.users[user].id, admin_id: status === 'Pending' ? null : db.admins[0].id, pickup_date: date(start), return_due_date: date(end), actual_return_date: status === 'Returned' ? date(end) : null, rental_days: end - start, total_amount: item.daily_rate * (end - start), deposit_amount: 0, status, remarks: '', admin_remarks: status === 'Rejected' ? 'Pickup could not be accommodated.' : '', collected_at: ['Picked Up', 'Returned'].includes(status) ? date(start) : null });
      db.rentals.push(rental);
      db.rental_items.push(record({ rental_id: rental.id, equipment_id: item.id, quantity: 1, daily_rate: item.daily_rate, subtotal: rental.total_amount, returned_qty: status === 'Returned' ? 1 : null, damaged_qty: status === 'Returned' ? 0 : null, return_condition: status === 'Returned' ? 'Good' : null }));
    }
    return db;
  }
  const bookable = item => item?.is_active && ['Good', 'Fair'].includes(item.condition_status);
  const lines = (db, rental) => db.rental_items.filter(line => line.rental_id === rental.id);
  function physical(db, item, exclude = null) {
    const collected = db.rentals.filter(r => r.id !== exclude && r.status === 'Picked Up').map(r => r.id);
    return item.total_stock - db.rental_items.filter(line => line.equipment_id === item.id && collected.includes(line.rental_id)).reduce((sum, line) => sum + line.quantity, 0);
  }
  function available(db, item, start, end, exclude = null) {
    if (!bookable(item)) return 0;
    // Occupied dates include pickup and exclude the due date, with a one-day minimum.
    const last = Math.max(Date.parse(start) + 86400000, Date.parse(end));
    const first = Date.parse(start);
    const reservations = new Map();
    for (const r of db.rentals) {
      if (r.id === exclude || !['Confirmed', 'Picked Up'].includes(r.status)) continue;
      reservations.set(r.id, [Date.parse(r.pickup_date), r.status === 'Picked Up' ? Infinity : Math.max(Date.parse(r.pickup_date) + 86400000, Date.parse(r.return_due_date))]);
    }
    const deltas = new Map();
    for (const line of db.rental_items) {
      if (line.equipment_id !== item.id || !reservations.has(line.rental_id)) continue;
      const [from, to] = reservations.get(line.rental_id);
      const left = Math.max(from, first), right = Math.min(to, last);
      if (left >= right) continue;
      deltas.set(left, (deltas.get(left) ?? 0) + line.quantity);
      deltas.set(right, (deltas.get(right) ?? 0) - line.quantity);
    }
    let reserved = 0, peak = 0;
    for (const [, quantity] of [...deltas].sort((a, b) => a[0] - b[0])) {
      reserved += quantity;
      peak = Math.max(peak, reserved);
    }
    return Math.max(0, item.total_stock - peak);
  }
  function refresh(db) {
    for (const item of db.equipment_items) item.available_stock = available(db, item, date(), date());
  }
  function read() {
    const saved = localStorage.getItem(key);
    const db = saved ? JSON.parse(saved) : seed();
    refresh(db);
    if (!saved) localStorage.setItem(key, JSON.stringify(db));
    return db;
  }
  async function change(update) {
    function write() {
      const db = read();
      const result = update(db);
      refresh(db);
      localStorage.setItem(key, JSON.stringify(db));
      return result;
    }
    return navigator.locks ? navigator.locks.request(key, write) : write();
  }
  const fail = (condition, message) => { if (condition) throw new Error(message); };
  const overdue = rental => rental.status === 'Picked Up' && rental.return_due_date < date();
  return { id, record, stamp, date, days, nextCode, lines, bookable, available, physical, read, change, fail, overdue };
})();
