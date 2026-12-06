'use strict';
const Reports = (() => {
  function pdf(title, lines, headers, rows, filename) {
    if (!window.jspdf?.jsPDF) throw new Error('The PDF library could not load. Check your internet connection.');
    const document = new window.jspdf.jsPDF({ orientation: headers.length > 6 ? 'landscape' : 'portrait' });
    if (typeof document.autoTable !== 'function') throw new Error('The PDF table library could not load.');
    const width = document.internal.pageSize.getWidth();
    document.setFontSize(19);
    document.setTextColor(22, 101, 52);
    document.text('PeakGear Rent', 14, 18);
    document.setFontSize(14);
    document.setTextColor(31, 41, 55);
    document.text(title, 14, 27);
    document.setFontSize(10);
    let y = 35;
    for (const message of lines) {
      const wrapped = document.splitTextToSize(String(message), width - 28);
      for (const line of wrapped) {
        if (y > document.internal.pageSize.getHeight() - 20) { document.addPage(); y = 18; }
        document.text(line, 14, y);
        y += 5;
      }
    }
    document.autoTable({ head: [headers], body: rows.map(row => row.map(String)), startY: y + 3, headStyles: { fillColor: [22,101,52] }, styles: { fontSize: 9, overflow: 'linebreak' }, margin: { bottom: 16 } });
    const pages = document.getNumberOfPages();
    for (let i = 1; i <= pages; i++) {
      document.setPage(i);
      document.setFontSize(9);
      document.text('Page ' + i + ' of ' + pages, width - 14, document.internal.pageSize.getHeight() - 9, { align: 'right' });
    }
    document.save(filename);
  }
  function slip(db, rental) {
    const hiker = Rentals.customer(db, rental);
    pdf('Rental slip ' + rental.rental_code, [
      'Hiker: ' + hiker.name, 'Email: ' + hiker.email, 'Phone: ' + hiker.phone,
      'Pickup: ' + UI.date(rental.pickup_date) + '   Expected return: ' + UI.date(rental.return_due_date),
      'Rental duration: ' + rental.rental_days + ' day(s)', 'Status: ' + rental.status + (rental.status === 'Pending' ? ' (unconfirmed request)' : ''),
      'Rental total: ' + UI.money(rental.total_amount) + '   Deposit: ' + UI.money(rental.deposit_amount),
      'Administrator remarks: ' + (rental.admin_remarks || 'None')
    ], ['Equipment','Quantity','Daily rate','Subtotal'], DB.lines(db, rental).map(line => [Rentals.itemName(db, line), line.quantity, UI.money(line.daily_rate), UI.money(line.subtotal)]), rental.rental_code + '.pdf');
  }
  function page(db) {
    return UI.heading('Reports', 'Preview and download filtered inventory or rental records.') +
      `<section id="report-controls"><div class="surface p-3 mb-3">${UI.select('Report type', 'report_type', [['inventory','Equipment inventory'], ['rentals','Rental records']])}</div><div id="report-filters"></div><div class="result-toolbar"><p id="report-count" class="mb-0"></p><button id="download-report" class="btn btn-primary"><i aria-hidden="true" class="bi bi-download"></i> Download PDF</button></div><div id="report-results"></div></section>`;
  }
  function bind() {
    const type = document.querySelector('[name="report_type"]');
    const host = document.querySelector('#report-filters');
    function render() {
      const db = DB.read(), inventory = type.value === 'inventory';
      const form = host.querySelector('form');
      const values = UI.values(form);
      const rows = inventory ? Equipment.filtered(db, values, true) : Rentals.filtered(db, values);
      document.querySelector('#report-count').textContent = rows.length + ' matching records';
      const headers = inventory ? ['Code','Equipment','Category','Daily rate','Usable stock','Available today','Condition','Status'] : ['Reference','Hiker','Pickup','Due','Units','Amount','Status'];
      const data = inventory ? rows.map(i => [i.item_code,i.name,Equipment.category(db,i),UI.money(i.daily_rate),i.total_stock,i.available_stock,i.condition_status,i.is_active ? 'Active' : 'Inactive']) :
        rows.map(r => [r.rental_code,Rentals.customer(db,r)?.name ?? '',UI.date(r.pickup_date),UI.date(r.return_due_date),DB.lines(db,r).reduce((sum,l) => sum + l.quantity, 0),UI.money(r.total_amount),r.status]);
      document.querySelector('#report-results').innerHTML = UI.table(headers, data.map(row => row.map(UI.e)), 'No records match these filters.');
      document.querySelector('#download-report').onclick = () => {
        const filters = [...form.elements].filter(input => input.name && input.value.trim()).map(input => {
          const label = input.closest('label')?.querySelector('span')?.textContent ?? input.name;
          return label + ': ' + (input.tagName === 'SELECT' ? input.selectedOptions[0].textContent : input.value);
        });
        const summary = inventory ? 'Available units today: ' + rows.reduce((sum, i) => sum + i.available_stock, 0) :
          'Completed rental value: ' + UI.money(rows.filter(r => r.status === 'Returned').reduce((sum, r) => sum + r.total_amount, 0));
        try {
          pdf(inventory ? 'Equipment inventory report' : 'Rental records report', ['Generated: ' + new Date().toLocaleString('en-MY', { timeZone: 'Asia/Kuala_Lumpur' }), 'Filters: ' + (filters.join(', ') || 'All records'), 'Matching records: ' + rows.length, summary], headers, data, type.value + '-report.pdf');
        } catch (error) { UI.message(error.message, 'error'); }
      };
    }
    function setup() {
      host.innerHTML = type.value === 'inventory' ? Equipment.filterForm(DB.read()) : Rentals.filters(true);
      UI.bindFilters(host.querySelector('form'), render);
    }
    type.onchange = setup;
    setup();
  }
  return { page, bind, slip };
})();
