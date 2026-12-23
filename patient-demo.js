const sampleRecords = [
  { id: 'DEMO-001', name: 'Mira Hale', status: 'Active', notes: 'Sample registration record.' },
  { id: 'DEMO-002', name: 'Evan Reed', status: 'Follow-up', notes: 'Practice follow-up entry.' },
  { id: 'DEMO-003', name: 'Lina Brooks', status: 'Closed', notes: 'Sample closed record.' },
];
const storageKey = 'asjid-patient-record-demo-v1';
const search = document.querySelector('#patient-search');
const list = document.querySelector('#patient-list');
const count = document.querySelector('#record-count');
const form = document.querySelector('#patient-form');
const editor = document.querySelector('#editor-title');
const feedback = document.querySelector('#patient-feedback');
let activeId = '';
let records = loadRecords();

function loadRecords() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(saved)) return saved;
  } catch { /* Use the defaults when storage is unavailable. */ }
  return sampleRecords.map(record => ({ ...record }));
}

function showRecords() {
  const query = search.value.trim().toLowerCase();
  const matches = records.filter(record => (record.name + ' ' + record.id).toLowerCase().includes(query));
  list.replaceChildren();
  for (const record of matches) {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = record.id + ' · ' + record.name + ' · ' + record.status;
    button.setAttribute('aria-pressed', String(record.id === activeId));
    button.addEventListener('click', () => {
      openEditor(record);
      form.elements.patientName.focus();
    });
    item.append(button);
    list.append(item);
  }
  count.textContent = matches.length === 0 ? 'No matching records.' : matches.length + (matches.length === 1 ? ' record' : ' records');
}

function openEditor(record) {
  activeId = record?.id || '';
  editor.textContent = activeId ? 'Edit ' + activeId : 'New record';
  form.reset();
  form.elements.patientName.setCustomValidity('');
  if (record) {
    form.elements.patientName.value = record.name;
    form.elements.recordStatus.value = record.status;
    form.elements.notes.value = record.notes;
  }
  feedback.textContent = '';
  showRecords();
}

form.elements.patientName.addEventListener('input', () => form.elements.patientName.setCustomValidity(''));
form.addEventListener('submit', event => {
  event.preventDefault();
  const name = form.elements.patientName.value.trim();
  if (!name) {
    form.elements.patientName.setCustomValidity('Enter a fictional patient name.');
    form.elements.patientName.reportValidity();
    return;
  }
  const next = Math.max(0, ...records.map(record => Number(record.id.split('-')[1]) || 0)) + 1;
  const record = { id: activeId || 'DEMO-' + String(next).padStart(3, '0'), name, status: form.elements.recordStatus.value, notes: form.elements.notes.value.trim() };
  records = activeId ? records.map(item => item.id === activeId ? record : item) : [...records, record];
  search.value = '';
  openEditor(record);
  try {
    localStorage.setItem(storageKey, JSON.stringify(records));
    feedback.textContent = record.id + ' saved in this browser.';
  } catch { feedback.textContent = record.id + ' updated for this visit. Browser storage is unavailable.'; }
});

search.addEventListener('input', showRecords);
document.querySelector('#new-patient').addEventListener('click', () => {
  openEditor();
  form.elements.patientName.focus();
});
document.querySelector('#reset-patients').addEventListener('click', () => {
  if (!confirm('Discard your practice changes and restore the fictional records?')) return;
  try { localStorage.removeItem(storageKey); }
  catch { feedback.textContent = 'Browser storage is unavailable. The demo could not reset.'; return; }
  records = sampleRecords.map(record => ({ ...record }));
  search.value = '';
  openEditor();
  feedback.textContent = 'Sample records restored.';
});
showRecords();
