/** Inclusive reservation occupancy; rental billing uses elapsed days instead. */
export function availableQuantity(item, rentals, rentalItems, start, end, today) {
  const events = [];
  for (const rental of rentals) {
    if (!['Confirmed', 'Picked Up'].includes(rental.status)) continue;
    const effectiveEnd = rental.status === 'Picked Up' && rental.return_due_date < today ? end : rental.return_due_date;
    if (rental.pickup_date > end || effectiveEnd < start) continue;
    const qty = rentalItems.filter(i => i.rental_id === rental.id && i.equipment_id === item.id).reduce ( (n, i) => n + i.quantity, 0);
    if (!qty) continue;
    events.push([rental.pickup_date < start ? start : rental.pickup_date, 1, qty]);
    events.push([effectiveEnd > end ? end : effectiveEnd, 2, -qty]);
  }
  events.sort((a,b) => a[0].localeCompare(b[0]) || a[1]-b[1]);
  let used = 0, maximum = 0;
  for (const [, , delta] of events) { used += delta; maximum = Math.max(maximum, used); }
  return Math.max(0, item.total_stock - item.company_hold_stock - item.damaged_stock - maximum);
}
export function rentalDays(start, end) {
  const pattern = /^\d{4}-\d{2}-\d{2}$/;
  if (!pattern.test(start) || !pattern.test(end)) throw new Error('Invalid date');
  const a = Date.parse(start + 'T00:00:00Z'), b = Date.parse(end + 'T00:00:00Z');
  if (!Number.isFinite(a) || !Number.isFinite(b) || new Date(a).toISOString().slice(0,10) !== start || new Date(b).toISOString().slice(0,10) !== end || b < a) throw new Error('Invalid date range');
  return Math.max(1, (b-a)/86400000);
}
