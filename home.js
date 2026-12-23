const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
// Never make navigation or keyboard focus wait for the opening sequence.
if (document.documentElement.classList.contains('opening')) {
  const introEvents = new AbortController();
  const finishIntro = () => {
    document.documentElement.classList.remove('opening');
    introEvents.abort();
  };
  for (const event of ['pointerdown', 'keydown', 'wheel', 'focusin']) {
    window.addEventListener(event, finishIntro, {signal: introEvents.signal, passive:true});
  }
  document.querySelector('.wordmark').addEventListener('animationend', finishIntro, {signal: introEvents.signal});
  if (reducedMotion.matches) finishIntro();
}
const sectionLinks = [...document.querySelectorAll('.nav-links a')];
const sections = sectionLinks.map(link => document.getElementById(link.hash.slice(1))).filter(Boolean);

function highlightSection(hash) {
  for (const link of sectionLinks) {
    if (link.hash === hash) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}

function visibleSection() {
  if (window.scrollY > 0 && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) {
    return '#contact';
  }
  const readingLine = 105;
  let current = '#top';
  let closest = -Infinity;
  for (const section of sections) {
    const top = section.getBoundingClientRect().top;
    if (top <= readingLine && top >= closest) {
      current = '#' + section.id;
      closest = top;
    }
  }
  return current;
}

let scrollFrame;
let scrollSettled;
window.addEventListener('scroll', () => {
  if (!scrollFrame) {
    scrollFrame = requestAnimationFrame(() => {
      scrollFrame = undefined;
      highlightSection(visibleSection());
    });
  }
  clearTimeout(scrollSettled);
  scrollSettled = setTimeout(() => {
    const current = visibleSection();
    const hash = current === '#top' ? '' : current;
    if (hash !== location.hash) {
      history.replaceState(history.state, '', location.pathname + location.search + hash);
    }
  }, 160);
}, { passive: true });

highlightSection(location.hash || '#top');
window.addEventListener('hashchange', () => highlightSection(location.hash || '#top'));
window.addEventListener('pageshow', () => highlightSection(visibleSection()));
const records = [...document.querySelectorAll('.record-spine')];
const projectFilter = document.querySelector('#project-filter');

const position = document.querySelector('#record-position');
const steps = document.querySelectorAll('[data-step]');
const recordPanels = document.querySelector('.record-panels');
const visibleRecords = () => records.filter(record => !record.hidden);
const recordRevealTargets = '.record-copy, .record-action, .record-visual';
let revealObserver;
let pendingRecord;
let returningVinyl;
let recordFade;
let recordResize;
let filterSpineFades = [];
let positionAnimation;

const activeRecord = () => records.find(record => record.getAttribute('aria-pressed') === 'true');
const recordPanel = record => document.getElementById(record.getAttribute('aria-controls'));

function selectRecord(selected, crossfade = false) {
  const visible = visibleRecords();
  for (const button of steps) button.disabled = visible.length < 2;
  const previousLabel = position.getAttribute('aria-label');
  const previousCount = position.textContent;
  position.textContent = selected ? (visible.indexOf(selected) + 1) + ' / ' + visible.length : '';
  const nextLabel = selected ? selected.textContent + ', ' + position.textContent : 'No projects';
  position.setAttribute('aria-label', nextLabel);
  if (previousLabel !== nextLabel) {
    positionAnimation?.cancel();
    if (previousCount && selected && !reducedMotion.matches && position.animate) {
      positionAnimation = position.animate([
        {opacity: .4, translate: '0 5px'},
        {opacity: 1, translate: '0 0'}
      ], {duration: 260, easing: 'ease-out'});
    }
  }
  for (const record of records) {
    const active = record === selected;
    record.setAttribute('aria-pressed', String(active));
    const panel = recordPanel(record);
    panel.classList.toggle('record-crossfade', active && crossfade);
    if (!active && !panel.hidden && revealObserver) {
      // Let the record enter again when a visitor returns to this project.
      for (const target of panel.querySelectorAll(recordRevealTargets)) {
        target.classList.remove('revealed');
        revealObserver.observe(target);
      }
    }
    panel.hidden = !active;
  }
}

async function chooseRecord(selected, scrollToWall = false) {
  const current = activeRecord();
  pendingRecord = {selected, scrollToWall};
  if (returningVinyl) return;

  const outgoing = current && recordPanel(current);
  const vinyl = outgoing?.querySelector('.vinyl');
  if (current !== selected && vinyl?.animate && !reducedMotion.matches) {
    const returnAnimation = vinyl.animate([
      {transform: getComputedStyle(vinyl).transform},
      {transform: 'translateX(0) rotate(-12deg)'}
    ], {duration: 300, easing: 'ease-in-out', fill: 'forwards'});
    const fadeOut = outgoing.animate([{opacity: 0, offset: 1}], {
      delay: 120, duration: 180, easing: 'ease-in-out', fill: 'forwards'
    });
    returningVinyl = returnAnimation;
    recordFade = fadeOut;
    try {
      await Promise.all([returnAnimation.finished, fadeOut.finished]);
    } catch {
      // Filtering cancels the return so the filtered result can appear immediately.
      return;
    }
    returningVinyl = undefined;
    ({selected, scrollToWall} = pendingRecord);
    const previousHeight = recordPanels.getBoundingClientRect().height;
    recordResize?.cancel();
    selectRecord(selected, true);
    const nextHeight = recordPanels.getBoundingClientRect().height;
    const incoming = recordPanel(selected);
    fadeOut.cancel();
    returnAnimation.cancel();
    recordFade = incoming.animate([{opacity: 0}, {opacity: 1}], {
      duration: 320, easing: 'ease-in-out'
    });
    if (previousHeight !== nextHeight) {
      recordResize = recordPanels.animate([
        {height: previousHeight + 'px', overflow: 'clip'},
        {height: nextHeight + 'px', overflow: 'clip'}
      ], {duration: 320, easing: 'ease-in-out'});
    }
  } else if (current !== selected) {
    selectRecord(selected);
  }
  pendingRecord = undefined;

  const wall = selected.closest('.record-wall');
  if (scrollToWall && wall.getBoundingClientRect().top < document.querySelector('.header').offsetHeight) {
    wall.scrollIntoView({block:'start'});
  }
}

for (const button of steps) {
  button.addEventListener('click', () => {
    const list = visibleRecords();
    const current = list.indexOf(pendingRecord?.selected || activeRecord());
    chooseRecord(list[(current + Number(button.dataset.step) + list.length) % list.length]);
  });
}
for (const record of records) {
  record.addEventListener('click', () => chooseRecord(record, true));
}
function applyFilter(animate = false) {
  returningVinyl?.cancel();
  recordFade?.cancel();
  recordResize?.cancel();
  for (const fade of filterSpineFades) fade.cancel();
  filterSpineFades = [];
  returningVinyl = pendingRecord = undefined;
  for (const record of records) record.hidden = Boolean(projectFilter.value && record.dataset.project !== projectFilter.value);
  const options = visibleRecords();
  document.querySelector('#empty').hidden = options.length > 0;
  const selected = options.find(record => record.getAttribute('aria-pressed') === 'true') || options[0];
  const fadeResults = Boolean(animate && selected && !reducedMotion.matches && projectFilter.animate);
  selectRecord(selected, fadeResults);
  if (fadeResults) {
    const frames = [{opacity: 0}, {opacity: 1}];
    recordFade = recordPanel(selected).animate(frames, {duration: 320, easing: 'ease-in-out'});
    filterSpineFades = options.map((record, index) => record.animate(frames, {
      duration: 280, delay: index * 45, easing: 'ease-out', fill: 'backwards'
    }));
  }
}
projectFilter.addEventListener('change', () => applyFilter(true));
applyFilter();

const menu = document.querySelector('.menu');
const links = document.querySelector('.nav-links');
function toggleMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  menu.textContent = open ? 'Close' : 'Menu';
  links.classList.toggle('open', open);
}
menu.addEventListener('click', () => toggleMenu(!links.classList.contains('open')));
document.addEventListener('click', e => {
  if (!menu.contains(e.target)) toggleMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && links.classList.contains('open')) {
    toggleMenu(false);
    menu.focus();
  }
});
document.addEventListener('focusin', e => {
  if (!e.target.closest('.nav')) toggleMenu(false);
});

const form = document.querySelector('#contact-form');
const statusText = document.querySelector('#contact-status');
const contactSubmit = form.querySelector('button[type="submit"]');
const fields = [...form.querySelectorAll('[required]')];
form.noValidate = true;
function validate(field) {
  const error = document.getElementById(field.name + '-error');
  error.textContent = !field.value.trim() ? 'Please enter your ' + field.name + '.' :
    field.validity.valid ? '' : 'Enter a valid email address, such as name@example.com.';
  field.setAttribute('aria-invalid', String(Boolean(error.textContent)));
  return !error.textContent;
}
for (const field of fields) {
  const error = document.createElement('small');
  error.id = field.name + '-error';
  field.after(error);
  field.setAttribute('aria-describedby', error.id);
  field.oninput = () => {
    statusText.textContent = '';
    if (field.hasAttribute('aria-invalid')) validate(field);
  };
}
form.onsubmit = async event => {
  event.preventDefault();
  if (contactSubmit.disabled) return;
  const errors = fields.filter(field => !validate(field));
  if (errors.length) {
    errors[0].focus();
    statusText.textContent = 'Check the highlighted fields.';
    return;
  }
  const values = new FormData(form);
  contactSubmit.disabled = true;
  contactSubmit.textContent = 'Sending…';
  statusText.textContent = 'Sending your message.';
  fields.forEach(field => { field.readOnly = true; });
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(form.action, {
      method: 'POST',
      headers: {Accept: 'application/json'},
      body: values,
      signal: controller.signal
    });
    if (response.status === 429) {
      statusText.textContent = 'Too many submissions. Please wait and try again, or use the email address above.';
      return;
    }
    const result = await response.json();
    if (!response.ok || result.ok !== true) throw new Error('Submission was not confirmed');
    form.reset();
    fields.forEach(field => field.removeAttribute('aria-invalid'));
    statusText.textContent = 'Message submitted. Thanks for getting in touch.';
  } catch {
    statusText.textContent = 'Submission couldn’t be confirmed. Your message is still here. Try again or use the email address above.';
  } finally {
    clearTimeout(timeout);
    contactSubmit.disabled = false;
    contactSubmit.textContent = 'Send message';
    fields.forEach(field => { field.readOnly = false; });
  }
};
form.hidden = false;

if (!reducedMotion.matches && 'IntersectionObserver' in window) {
  revealObserver = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue;
      target.classList.add('revealed');
      revealObserver.unobserve(target);
    }
  }, {rootMargin: '0px 0px 16px'});
  const revealTargets = [
    '.section h2', '.work-filter', '.player-nav', recordRevealTargets, '.record-spine',
    '.about-story > *', '.education-history li', '.portfolio-list li', '.portfolio-detail > :is(div, details, p)',
    '.contact-content > *', '.footer'
  ];
  for (const target of document.querySelectorAll(revealTargets.join(', '))) {
    revealObserver.observe(target);
  }
}

const swatches = document.querySelectorAll('[data-tone]');
function setPalette(tone) {
  document.documentElement.dataset.palette = tone;
  for (const swatch of swatches) {
    swatch.setAttribute('aria-pressed', String(swatch.dataset.tone === tone));
  }
  document.querySelector('meta[name="theme-color"]').content =
    getComputedStyle(document.documentElement).getPropertyValue('--page').trim();
}
setPalette(document.documentElement.dataset.palette || 'jade');
for (const swatch of swatches) {
  swatch.addEventListener('click', () => {
    setPalette(swatch.dataset.tone);
    try { localStorage.setItem('asjid-frame-palette', swatch.dataset.tone); } catch {}
  });
}

