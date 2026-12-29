/* SKMT Analytics - all data below is generated sample data, not real business data */
const $ = s => document.querySelector(s);
const save = (k, v) => { try { localStorage.setItem('skmt-' + k, v) } catch (e) {} };
const read = k => { try { return localStorage.getItem('skmt-' + k) } catch (e) { return null } };
const icons = () => window.lucide && lucide.createIcons();
const money = n => '₹' + Math.round(n).toLocaleString('en-IN');
const num = n => Math.round(n).toLocaleString('en-IN');
const DAY = 864e5, TODAY = Date.UTC(2026, 11, 29);
const dateText = t => new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

/* ---------- Sample data (the same on every load) ---------- */
let seed = 42;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = list => list[Math.floor(random() * list.length)];

const PRODUCTS = [
  ['Insight Pro', 'Software', 4999], ['Team Suite', 'Software', 8999], ['Starter Plan', 'Software', 1499],
  ['Data Audit', 'Services', 12999], ['Onboarding', 'Services', 6499], ['Training Day', 'Services', 9999],
  ['Sensor Kit', 'Hardware', 3499], ['Edge Gateway', 'Hardware', 7499], ['POS Scanner', 'Hardware', 2299],
  ['API Pack', 'Add-ons', 999], ['Extra Storage', 'Add-ons', 699], ['Priority Support', 'Add-ons', 1999]
].map(([name, category, price]) => ({ name, category, price }));
const CHANNELS = ['Organic Search', 'Paid Advertising', 'Direct', 'Referral', 'Social Media'];
const FIRST = 'Aarav,Diya,Vihaan,Ananya,Arjun,Ishita,Kabir,Meera,Rohan,Sara,Aditya,Kavya,Nikhil,Priya,Rahul,Sneha,Varun,Neha,Karthik,Pooja,Aman,Lakshmi,Farhan,Tanvi,Manoj'.split(',');
const LAST = 'Sharma,Reddy,Rao,Iyer,Nair,Das,Khan,Pillai,Gupta,Thomas,Verma,Menon,Joshi,Singh,Bose,Kulkarni,Shetty,Kapoor,Raja,Hegde,Jain,Ali,Desai,Naidu'.split(',');
const CUSTOMERS = FIRST.flatMap(f => LAST.map(l => ({ name: f + ' ' + l, email: (f + '.' + l).toLowerCase() + '@example.com' })));
CUSTOMERS.forEach((c, i) => c.status = i % 9 === 0 ? 'VIP' : i % 5 === 1 ? 'New' : 'Active');

const SALES = [];
for (let age = 729; age >= 0; age--) {
  const orders = Math.floor(random() * 3 + (729 - age) / 320);   // slow growth
  for (let i = 0; i < orders; i++) {
    const product = pick(PRODUCTS), qty = 1 + Math.floor(random() * 3), r = random();
    SALES.push({ id: 'TXN-' + (10001 + SALES.length), time: TODAY - age * DAY, product, qty, amount: product.price * qty,
      customer: CUSTOMERS[Math.floor(Math.pow(random(), 1.6) * CUSTOMERS.length) * 97 % CUSTOMERS.length], channel: CHANNELS[Math.floor(random() * random() * 5)], status: r < .86 ? 'Paid' : r < .95 ? 'Pending' : 'Refunded' });
  }
}

/* ---------- Filtering and totals ---------- */
let rowsPerPage = Number(read('rows')) || 8;
const days = () => Number($('#range').value);
function sales(offset = 0) {
  const end = TODAY - offset * days() * DAY, start = end - days() * DAY;
  return SALES.filter(s => s.time > start && s.time <= end &&
    (!$('#category').value || s.product.category === $('#category').value) &&
    (!$('#segment').value || s.customer.status === $('#segment').value));
}
const paid = list => list.filter(s => s.status === 'Paid');
const total = list => list.reduce((sum, s) => sum + s.amount, 0);
function groupBy(list, key) {
  const map = new Map();
  list.forEach(s => { const k = key(s); if (!map.has(k)) map.set(k, []); map.get(k).push(s) });
  return map;
}
// Visitors are sample numbers that move with the orders
function funnel(list) {
  const paying = new Set(paid(list).map(s => s.customer)).size;
  const active = new Set(list.map(s => s.customer)).size;
  return [['Website visitors', list.length * 34], ['Sign-ups', Math.round(list.length * 6.2)], ['Active customers', active], ['Paying customers', paying]];
}
const conversion = list => list.length ? paid(list).length / (list.length * 34) * 100 : 0;
const change = (now, before) => before ? (now - before) / before * 100 : 0;

function el(tag, text = '', cls = '') {
  const e = document.createElement(tag);
  e.textContent = text;
  e.className = cls;
  return e;
}

/* ---------- KPI cards ---------- */
// Split the selected period into 12 parts for the small charts
function parts(list, measure) {
  const size = days() * DAY / 12, start = TODAY - days() * DAY;
  return Array.from({ length: 12 }, (_, i) => measure(list.filter(s => Math.min(11, Math.floor((s.time - start - 1) / size)) === i)));
}
function sparkline(values) {
  const max = Math.max(...values, 1), min = Math.min(...values);
  const points = values.map((v, i) => `${i * 100 / 11},${36 - (v - min) / (max - min || 1) * 32}`).join(' ');
  return `<svg class="spark" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><polyline points="${points}" fill="none" stroke="var(--cyan)" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`;
}
function animate(node, value, format) {
  const start = performance.now();
  node.textContent = format(0);
  requestAnimationFrame(function step(now) {
    const p = Math.max(0, Math.min((now - start) / 700, 1));
    node.textContent = format(value * (1 - Math.pow(1 - p, 3)));
    if (p < 1) requestAnimationFrame(step);
  });
}
function renderKpis(now, before) {
  const customers = list => new Set(list.map(s => s.customer)).size;
  const fresh = new Set(now.filter(s => s.customer.status === 'New').map(s => s.customer)).size;
  const cards = [
    ['Total revenue', 'indian-rupee', total(paid(now)), total(paid(before)), money, l => total(paid(l)), 'from paid orders'],
    ['Total orders', 'shopping-cart', now.length, before.length, num, l => l.length, 'vs previous period'],
    ['Active customers', 'users', customers(now), customers(before), num, customers, fresh + ' new customers'],
    ['Conversion rate', 'target', conversion(now), conversion(before), v => v.toFixed(2) + '%', conversion, 'was ' + conversion(before).toFixed(2) + '%']
  ];
  $('#kpis').replaceChildren(...cards.map(([title, icon, value, previous, format, measure, note]) => {
    const card = el('article', '', 'kpi'), top = el('div', '', 'row'), mark = el('i'), big = el('b');
    mark.dataset.lucide = icon;
    top.append(el('span', title), mark);
    const diff = change(value, previous);
    card.append(top, big, el('span', `${diff >= 0 ? '▲' : '▼'} ${Math.abs(diff).toFixed(1)}% `, diff >= 0 ? 'up' : 'down'), el('small', note));
    card.insertAdjacentHTML('beforeend', sparkline(parts(now, measure)));
    animate(big, value, format);
    return card;
  }));
}

/* ---------- Charts ---------- */
const charts = {};
function chart(id, type, data, options = {}) {
  if (!window.Chart) { $('#' + id).parentElement.textContent = 'Charts could not load. Check your internet connection.'; return }
  charts[id]?.destroy();
  const css = getComputedStyle(document.documentElement);
  Chart.defaults.color = css.getPropertyValue('--muted').trim();
  Chart.defaults.borderColor = css.getPropertyValue('--line').trim();
  charts[id] = new Chart($('#' + id), { type, data, options: { responsive: true, maintainAspectRatio: false, interaction: { mode: 'index', intersect: false }, ...options } });
}
const COLORS = ['#2563eb', '#06d6f0', '#7957f5', '#22c55e'];

function renderCharts(now, before) {
  // Months (or 5-day steps for 30 days) for the current and previous period
  const count = days() === 30 ? 6 : Math.round(days() / 30), size = days() * DAY / count;
  const start = TODAY - days() * DAY;
  const bucket = (list, offset) => Array.from({ length: count }, (_, i) => list.filter(s => Math.min(count - 1, Math.floor((s.time - (start - offset) - 1) / size)) === i));
  const current = bucket(now, 0), previous = bucket(before, days() * DAY);
  const labels = current.map((_, i) => {
    const date = new Date(start + (i + 1) * size);
    return date.toLocaleDateString('en-IN', days() <= 90 ? { day: 'numeric', month: 'short', timeZone: 'UTC' } : { month: 'short', timeZone: 'UTC' });
  });
  const rupees = { callbacks: { label: c => `${c.dataset.label}: ${money(c.raw)}` } };
  const short = { ticks: { callback: v => v >= 1e5 ? '₹' + (v / 1e5).toFixed(1) + 'L' : '₹' + v / 1000 + 'k' }, beginAtZero: true };

  const gradient = context => {
    const area = context.chart.chartArea;
    if (!area) return 'transparent';
    const g = context.chart.ctx.createLinearGradient(0, area.top, 0, area.bottom);
    g.addColorStop(0, 'rgba(37,99,235,.55)');
    g.addColorStop(1, 'rgba(6,214,240,0)');
    return g;
  };
  chart('revenue', 'line', { labels, datasets: [
    { label: 'Current period', data: current.map(l => total(paid(l))), borderColor: '#06d6f0', backgroundColor: gradient, fill: true, tension: .35 },
    { label: 'Previous period', data: previous.map(l => total(paid(l))), borderColor: '#7957f5', borderDash: [6, 5], tension: .35 }
  ] }, { plugins: { tooltip: rupees }, scales: { y: short } });

  const compare = (measure) => ({ labels, datasets: [
    { label: 'Current', data: current.map(measure), backgroundColor: '#2563eb', borderRadius: 4 },
    { label: 'Previous', data: previous.map(measure), backgroundColor: '#7957f5', borderRadius: 4 }] });
  chart('monthRevenue', 'bar', compare(l => total(paid(l))), { plugins: { tooltip: rupees }, scales: { y: short } });
  chart('monthOrders', 'bar', compare(l => l.length));

  const categories = [...groupBy(paid(now), s => s.product.category)].map(([name, l]) => [name, total(l)]).sort((a, b) => b[1] - a[1]);
  const sum = total(paid(now));
  const colorOf = name => COLORS[['Software', 'Services', 'Hardware', 'Add-ons'].indexOf(name)];
  chart('products', 'doughnut', { labels: categories.map(c => c[0]), datasets: [{ data: categories.map(c => c[1]), backgroundColor: categories.map(c => colorOf(c[0])), borderWidth: 0 }] },
    { cutout: '74%', interaction: { mode: 'nearest', intersect: true }, plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => money(c.raw) } } } });
  $('#donutTotal').textContent = money(sum);
  $('#legend').replaceChildren(...categories.map(([name, value]) => {
    const li = el('li'), dot = el('i');
    dot.style.background = colorOf(name);
    li.append(dot, el('span', name), el('b', (value / sum * 100).toFixed(1) + '%'));
    return li;
  }));

  chart('channels', 'bar', { labels: CHANNELS, datasets: [{ label: 'Sales', data: CHANNELS.map(c => total(paid(now).filter(s => s.channel === c))), backgroundColor: '#06b6d4', borderRadius: 5 }] },
    { indexAxis: 'y', interaction: { mode: 'nearest', axis: 'y', intersect: false }, plugins: { legend: { display: false }, tooltip: rupees }, scales: { x: short } });

  const steps = funnel(now);
  $('#funnel').replaceChildren(...steps.map(([name, value], i) => {
    const step = el('div', name, 'step');
    step.style.width = 100 - i * 17 + '%';
    step.append(el('b', num(value)));
    if (i) step.title = (value / (steps[i - 1][1] || 1) * 100).toFixed(1) + '% of the previous step';
    if (i) step.append(el('span', ` · ${(value / (steps[i - 1][1] || 1) * 100).toFixed(1)}%`));
    return step;
  }));
}

/* ---------- Tables: search, sort, pages, CSV ---------- */
const state = {};   // page and sort order for each table
function table(id, columns, rows) {
  const s = state[id] ||= { page: 0, sort: null, down: true };
  const q = $('#search').value.trim().toLowerCase();
  let list = rows.filter(r => !q || columns.some(c => String(c.value(r)).toLowerCase().includes(q)));
  if (s.sort !== null) {
    const get = columns[s.sort].value;
    list = [...list].sort((a, b) => (get(a) > get(b) ? 1 : get(a) < get(b) ? -1 : 0) * (s.down ? -1 : 1));
  }
  s.columns = columns;
  s.list = list;   // used by the CSV export
  const pages = Math.max(1, Math.ceil(list.length / rowsPerPage));
  s.page = Math.min(s.page, pages - 1);

  const head = el('tr');
  columns.forEach((c, i) => {
    const th = el('th'), b = el('button', c.title + (s.sort === i ? (s.down ? ' ↓' : ' ↑') : ''));
    b.onclick = () => { s.down = s.sort === i ? !s.down : true; s.sort = i; table(id, columns, rows) };
    th.append(b);
    head.append(th);
  });
  if (id === 'transactions') head.append(el('th'));
  const body = el('tbody');
  list.slice(s.page * rowsPerPage, (s.page + 1) * rowsPerPage).forEach(r => {
    const tr = el('tr');
    columns.forEach(c => {
      const td = el('td');
      if (c.cell) td.append(c.cell(r)); else td.textContent = c.format ? c.format(c.value(r)) : c.value(r);
      tr.append(td);
    });
    if (id === 'transactions') {
      const td = el('td'), view = el('button', 'View');
      view.onclick = () => showDetail(r);
      td.append(view);
      tr.append(td);
    }
    body.append(tr);
  });
  if (!list.length) { const td = el('td', 'No results found'); td.colSpan = columns.length + 1; const tr = el('tr'); tr.append(td); body.append(tr) }

  const t = el('table'), thead = el('thead'), scroll = el('div', '', 'scroll'), pager = el('div', '', 'pager');
  thead.append(head); t.append(thead, body); scroll.append(t);
  const prev = el('button', '‹ Previous'), next = el('button', 'Next ›');
  prev.disabled = s.page === 0; next.disabled = s.page >= pages - 1;
  prev.onclick = () => { s.page--; table(id, columns, rows) };
  next.onclick = () => { s.page++; table(id, columns, rows) };
  pager.append(el('small', `Page ${s.page + 1} of ${pages}`), prev, next);
  $('#' + id).replaceChildren(scroll, pager);
}

const badge = text => el('span', text, 'badge ' + text);
function renderTables(now) {
  table('transactions', [
    { title: 'Transaction ID', value: s => s.id },
    { title: 'Customer', value: s => s.customer.name },
    { title: 'Product', value: s => s.product.name },
    { title: 'Date', value: s => s.time, format: dateText },
    { title: 'Amount', value: s => s.amount, format: money },
    { title: 'Payment status', value: s => s.status, cell: s => badge(s.status) }
  ], [...now].reverse());

  const products = [...groupBy(paid(now), s => s.product)].map(([p, l]) => ({ ...p, units: l.reduce((n, s) => n + s.qty, 0), revenue: total(l) })).sort((a, b) => b.revenue - a.revenue);
  products.forEach((p, i) => p.rank = i + 1);
  const best = products[0]?.revenue || 1;
  table('top', [
    { title: 'Rank', value: p => p.rank },
    { title: 'Product', value: p => p.name },
    { title: 'Category', value: p => p.category },
    { title: 'Units', value: p => p.units },
    { title: 'Revenue', value: p => p.revenue, format: money },
    { title: 'Performance', value: p => Math.round(p.revenue / best * 100), cell: p => {
      const bar = el('div', '', 'meter'), fill = el('i');
      fill.style.width = p.revenue / best * 100 + '%';
      bar.title = Math.round(p.revenue / best * 100) + '% of the top product';
      bar.append(fill);
      return bar;
    } }
  ], products);

  const customers = [...groupBy(paid(now), s => s.customer)].map(([c, l]) => ({ ...c, orders: l.length, spent: total(l) })).sort((a, b) => b.spent - a.spent);
  table('customers', [
    { title: 'Customer', value: c => c.name },
    { title: 'Email', value: c => c.email },
    { title: 'Purchases', value: c => c.orders },
    { title: 'Spending', value: c => c.spent, format: money },
    { title: 'Status', value: c => c.status, cell: c => badge(c.status) }
  ], customers);
}

function showDetail(s) {
  const fields = [['ID', s.id], ['Customer', s.customer.name], ['Email', s.customer.email], ['Product', s.product.name], ['Quantity', s.qty],
    ['Unit price', money(s.product.price)], ['Amount', money(s.amount)], ['Channel', s.channel], ['Date', dateText(s.time)], ['Status', s.status]];
  $('#detailList').replaceChildren(...fields.flatMap(([k, v]) => [el('dt', k), el('dd', v)]));
  $('#detail').showModal();
}

function download(name, rows) {
  const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
  const link = el('a');
  link.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv' }));
  link.download = name + '.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
function exportTable(id) {
  const { columns, list } = state[id];
  download('skmt-' + id, [columns.map(c => c.title), ...list.map(r => columns.map(c => c.title === 'Date' ? dateText(c.value(r)) : c.value(r)))]);
}
function summaryRows() {
  const now = sales(), sum = total(paid(now));
  return [['Period', $('#period').textContent], ['Product filter', $('#category').value || 'All'], ['Customer filter', $('#segment').value || 'All'],
    ['Revenue (₹)', sum], ['Orders', now.length], ['Paid orders', paid(now).length], ['Average paid order (₹)', Math.round(sum / (paid(now).length || 1))],
    ['Conversion rate (%)', conversion(now).toFixed(2)], ['Note', 'Sample data for demonstration']];
}

function renderNotes(now) {
  const pending = now.filter(s => s.status === 'Pending'), refunds = now.filter(s => s.status === 'Refunded');
  const notes = [`${pending.length} payments are pending (${money(total(pending))})`, `${refunds.length} orders were refunded`, `Latest order: ${now.at(-1)?.id || 'none'}`];
  $('#notes').replaceChildren(...notes.map(n => el('p', n)));
}

/* ---------- Views (sidebar navigation) ---------- */
const NAV = [['Analytics', [['overview', 'Overview', 'layout-dashboard'], ['sales', 'Sales Analytics', 'bar-chart-3'], ['revenue', 'Revenue', 'indian-rupee']]],
  ['Business', [['products', 'Products', 'package'], ['customers', 'Customers', 'users'], ['orders', 'Orders', 'shopping-cart'], ['marketing', 'Marketing', 'megaphone']]],
  ['System', [['reports', 'Reports', 'file-text'], ['settings', 'Settings', 'settings']]]];
NAV.forEach(([group, links]) => {
  $('#nav').append(el('p', group, 'group'));
  links.forEach(([id, name, icon]) => {
    const a = el('a'), mark = el('i');
    a.href = '#' + id;
    a.title = name;   // tooltip when the sidebar is collapsed
    mark.dataset.lucide = icon;
    a.append(mark, el('span', name));
    $('#nav').append(a);
  });
});
const view = () => location.hash.slice(1) || 'overview';

function render() {
  const current = view();
  document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('on', a.hash === '#' + current));
  document.querySelectorAll('[data-views]').forEach(s => s.hidden = !s.dataset.views.split(' ').includes(current));
  const now = sales(), before = sales(1);
  $('#period').textContent = `${dateText(TODAY - (days() - 1) * DAY)} to ${dateText(TODAY)}`;
  renderKpis(now, before);
  renderCharts(now, before);
  renderTables(now);
  renderNotes(now);
  const summary = el('dl');
  summary.append(...summaryRows().flatMap(([k, v]) => [el('dt', k), el('dd', v)]));
  $('#summary').replaceChildren(summary);
  icons();
}

/* ---------- Controls ---------- */
function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  save('theme', theme);
  $('#themeSelect').value = theme;
  const mark = el('i');
  mark.dataset.lucide = theme === 'dark' ? 'sun' : 'moon';
  $('#theme').replaceChildren(mark);
  render();   // redraw charts in the new colours
}
function resetPreferences() {
  ['theme', 'rows', 'mini'].forEach(k => { try { localStorage.removeItem('skmt-' + k) } catch (e) {} });
  rowsPerPage = 8; $('#rows').value = 8;
  document.body.classList.remove('mini');
  setTheme('dark');
}

[...new Set(PRODUCTS.map(p => p.category))].forEach(c => $('#category').add(new Option(c)));
['range', 'category', 'segment'].forEach(id => $('#' + id).onchange = render);
$('#search').oninput = () => { Object.values(state).forEach(s => s.page = 0); renderTables(sales()) };
$('#search').onkeydown = e => { if (e.key === 'Enter') $('#transactions').closest('section').hidden ? location.hash = 'orders' : $('#transactions').scrollIntoView({ behavior: 'smooth' }) };
$('#theme').onclick = () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
$('#themeSelect').onchange = () => setTheme($('#themeSelect').value);
$('#rows').value = rowsPerPage;
$('#rows').onchange = () => { rowsPerPage = Number($('#rows').value); save('rows', rowsPerPage); render() };
$('#reset').onclick = $('#signReset').onclick = resetPreferences;
$('#refresh').onclick = () => {
  document.body.classList.add('loading');
  setTimeout(() => { render(); document.body.classList.remove('loading') }, 600);
};
$('#export').onclick = $('#reportCsv').onclick = () => download('skmt-report', summaryRows());
$('#print').onclick = () => window.print();
document.querySelectorAll('[data-csv]').forEach(b => b.onclick = () => exportTable(b.dataset.csv));
$('#collapse').onclick = () => save('mini', document.body.classList.toggle('mini') ? '1' : '');
$('#menu').onclick = () => document.body.classList.add('open');
$('#shade').onclick = () => document.body.classList.remove('open');
document.addEventListener('click', e => document.querySelectorAll('.drop[open]').forEach(d => { if (!d.contains(e.target) || e.target.closest('a,button')) d.open = false }));
window.addEventListener('hashchange', () => { document.body.classList.remove('open'); window.scrollTo(0, 0); render() });
if (read('mini')) document.body.classList.add('mini');
setTheme(read('theme') || 'dark');
