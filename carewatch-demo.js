// Fictional facilities. Each monthly observation holds rating, citations,
// and total penalties in dollars, in January-to-March order.
const facilities = [
  { name: 'Alder Trace House', state: 'California', ownership: 'Nonprofit', months: [[4, 2, 0], [4, 1, 0], [5, 1, 0]] },
  { name: 'Brightwater Ridge', state: 'California', ownership: 'For-profit', months: [[2, 8, 12500], [3, 6, 7000], [3, 5, 4000]] },
  { name: 'Copper Lantern House', state: 'Illinois', ownership: 'Public', months: [[3, 4, 3500], [4, 2, 0], [4, 2, 0]] },
  { name: 'Juniper Quay Center', state: 'Illinois', ownership: 'Nonprofit', months: [[4, 2, 0], [4, 3, 1200], [4, 2, 0]] },
  { name: 'Maple Lantern Center', state: 'Texas', ownership: 'For-profit', months: [[3, 6, 6000], [2, 9, 11000], [3, 7, 8500]] },
  { name: 'Silver Lark Residence', state: 'Texas', ownership: 'Nonprofit', months: [[5, 1, 0], [5, 0, 0], [5, 1, 0]] },
];
const monthNames = ['January', 'February', 'March'];
const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const filters = document.querySelector('.warehouse-filters');
const state = document.querySelector('#state');
const ownership = document.querySelector('#ownership');
const period = document.querySelector('#period');
const rows = document.querySelector('#facility-rows');
const detail = document.querySelector('#facility-detail');
const trend = document.querySelector('#trend');
let selected = '';

function element(tag, label) {
  const node = document.createElement(tag);
  if (label !== undefined) node.textContent = label;
  return node;
}

function showFacility(facility, month) {
  const [rating, citations, penalties] = facility.months[month];
  detail.replaceChildren(
    element('h3', facility.name),
    element('p', `${monthNames[month]} 2026 · ${facility.state} · ${facility.ownership}`),
    element('p', `Rating: ${rating}/5 · Deficiencies: ${citations} · Penalties: ${currency.format(penalties)}`),
  );
  detail.hidden = false;
}

function render() {
  const month = Number(period.value);
  const matches = facilities.filter(facility =>
    (!state.value || facility.state === state.value) && (!ownership.value || facility.ownership === ownership.value)
  );
  const totals = matches.reduce(
    (sum, facility) => sum.map((value, index) => value + facility.months[month][index]), [0, 0, 0],
  );
  const metrics = {
    'facility-total': matches.length,
    'rating-total': matches.length ? (totals[0] / matches.length).toFixed(1) : '—',
    'deficiency-total': totals[1],
    'penalty-total': currency.format(totals[2]),
  };
  for (const [id, value] of Object.entries(metrics)) document.getElementById(id).textContent = value;
  document.querySelector('#summary-status').textContent = matches.length
    ? `${monthNames[month]} 2026 · ${matches.length} ${matches.length === 1 ? 'facility' : 'facilities'}`
    : 'No facilities match these filters.';

  const trendValues = monthNames.map((_, index) => matches.reduce((total, facility) => total + facility.months[index][1], 0));
  const scale = Math.max(1, ...trendValues);
  trend.replaceChildren();
  for (const [index, value] of trendValues.entries()) {
    const item = element('li');
    const track = element('div');
    track.className = 'trend-track';
    track.setAttribute('aria-hidden', 'true');
    const bar = element('span');
    bar.style.width = `${value / scale * 100}%`;
    track.append(bar);
    item.append(element('span', monthNames[index]), track, element('strong', String(value)));
    trend.append(item);
  }

  rows.replaceChildren();
  for (const facility of matches) {
    const row = element('tr');
    const linkCell = element('td');
    const button = element('button', facility.name);
    button.type = 'button';
    button.setAttribute('aria-controls', 'facility-detail');
    button.setAttribute('aria-expanded', String(facility.name === selected));
    button.addEventListener('click', () => {
      selected = selected === facility.name ? '' : facility.name;
      for (const control of rows.querySelectorAll('button')) control.setAttribute('aria-expanded', String(control.textContent === selected));
      if (selected) showFacility(facility, month);
      else detail.hidden = true;
    });
    linkCell.append(button);
    row.append(linkCell, element('td', facility.state), element('td', facility.ownership),
      element('td', facility.months[month][0] + '/5'), element('td', facility.months[month][1]));
    rows.append(row);
  }
  if (!matches.length) {
    const row = element('tr');
    const cell = element('td', 'Try a different state or ownership type.');
    cell.colSpan = 5;
    row.append(cell);
    rows.append(row);
  }
  const selectedFacility = matches.find(facility => facility.name === selected);
  if (selectedFacility) showFacility(selectedFacility, month);
  else {
    selected = '';
    detail.hidden = true;
  }
}

filters.addEventListener('change', render);
filters.addEventListener('submit', event => event.preventDefault());
filters.addEventListener('reset', () => {
  selected = '';
  requestAnimationFrame(render);
});
render();
