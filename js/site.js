(() => {
  const data = JSON.parse(document.getElementById('site-data').textContent);
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  if (location.hash === '#appointment' && !$('#appointment')) {
    location.replace($('.nav-cta').href);
    return;
  }

  // Header and mobile menu
  const header = $('.site-header');
  const toggle = $('.menu-toggle');
  const nav = $('#site-nav');
  const setMenu = (open) => {
    nav.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };
  toggle.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  $$('a', nav).forEach((a) => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); toggle.focus(); }
  });
  document.addEventListener('click', (ev) => { if (!header.contains(ev.target)) setMenu(false); });

  const navLinks = $$('[data-nav]');
  const sections = navLinks.map((a) => document.getElementById(a.dataset.nav));
  const onScroll = () => {
    header.classList.toggle('scrolled', window.scrollY > 10);
    if (!sections[0]) return;
    let current = sections[0];
    for (const s of sections) if (s.getBoundingClientRect().top <= 140) current = s;
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) current = sections[sections.length - 1];
    navLinks.forEach((a) => (a.dataset.nav === current.id ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current')));
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Reveal on scroll
  const reveals = $$('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
    }), { rootMargin: '0px 0px -40px 0px' });
    reveals.forEach((el) => io.observe(el));
  } else reveals.forEach((el) => el.classList.add('in'));

  // Expandable service categories
  const toggles = $$('.service-toggle');
  const allBtn = $('#toggle-all-services');
  const syncAll = () => {
    if (allBtn) allBtn.textContent = toggles.every((t) => t.getAttribute('aria-expanded') === 'true') ? 'Collapse all' : 'Expand all';
  };
  const setOpen = (t, open) => {
    t.setAttribute('aria-expanded', String(open));
    document.getElementById(t.getAttribute('aria-controls')).hidden = !open;
    t.closest('.service-group').classList.toggle('open', open);
  };
  toggles.forEach((t) => {
    setOpen(t, false);
    t.addEventListener('click', () => { setOpen(t, t.getAttribute('aria-expanded') !== 'true'); syncAll(); });
  });
  if (allBtn) allBtn.addEventListener('click', () => {
    const open = !toggles.every((t) => t.getAttribute('aria-expanded') === 'true');
    toggles.forEach((t) => setOpen(t, open));
    syncAll();
  });

  // Gallery
  const items = $$('.gallery-item');
  const chips = $$('[data-filter]');
  chips.forEach((chip) => chip.addEventListener('click', () => {
    chips.forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
    items.forEach((it) => { it.hidden = !!chip.dataset.filter && it.dataset.category !== chip.dataset.filter; });
  }));

  const box = $('#lightbox');
  const media = $('.lb-media', box);
  let visible = [];
  let pos = 0;
  let opener = null;
  const photo = (src, alt, label) => {
    const wrap = document.createElement('div');
    const img = new Image();
    img.src = src;
    img.alt = alt;
    wrap.append(img);
    if (label) { const s = document.createElement('span'); s.textContent = label; wrap.append(s); }
    return wrap;
  };
  const show = () => {
    const g = data.gallery[visible[pos]];
    media.replaceChildren(...(g.before
      ? [photo(g.before, `Before: ${g.title}`, 'Before'), photo(g.src, `After: ${g.title}`, 'After')]
      : [photo(g.src, g.title)]));
    $('.lb-title', box).textContent = g.title;
    $('.lb-meta', box).textContent = `${g.category} · ${pos + 1} of ${visible.length}`;
    $('.lb-prev', box).hidden = $('.lb-next', box).hidden = visible.length < 2;
  };
  const step = (d) => { pos = (pos + d + visible.length) % visible.length; show(); };
  $$('.gallery-btn').forEach((btn) => btn.addEventListener('click', () => {
    visible = items.filter((it) => !it.hidden).map((it) => Number($('.gallery-btn', it).dataset.index));
    pos = visible.indexOf(Number(btn.dataset.index));
    opener = btn;
    show();
    box.showModal();
  }));
  $('.lb-close', box).addEventListener('click', () => box.close());
  $('.lb-prev', box).addEventListener('click', () => step(-1));
  $('.lb-next', box).addEventListener('click', () => step(1));
  box.addEventListener('click', (ev) => { if (ev.target === box) box.close(); });
  box.addEventListener('keydown', (ev) => {
    if (ev.key === 'ArrowLeft') step(-1);
    if (ev.key === 'ArrowRight') step(1);
  });
  box.addEventListener('close', () => opener && opener.focus({ preventScroll: true }));

  // Appointment form
  const form = $('#appointment-form');
  if (!form) return;
  const confirmation = $('#confirmation');
  const status = $('#form-status');
  const f = form.elements;

  const setError = (name, msg) => {
    const el = f[name];
    const out = document.getElementById(`${name}-error`);
    if (!el || !out) return;
    out.textContent = msg || '';
    if (msg) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
  };
  const clearErrors = () => { [...f].forEach((el) => el.name && setError(el.name, '')); status.textContent = ''; };

  const hourLabel = (h) => `${h % 12 || 12}:00 ${h >= 12 ? 'PM' : 'AM'}`;
  const fillTimes = () => {
    const value = f.date.value;
    f.time.replaceChildren();
    if (!value) {
      f.time.append(new Option('Choose a date first', ''));
      f.time.disabled = true;
      return;
    }
    const range = data.hours[new Date(`${value}T12:00:00Z`).getUTCDay()];
    if (!range) {
      f.time.append(new Option('Closed this day', ''));
      f.time.disabled = true;
      setError('date', 'The shop is closed that day. Choose another date.');
      return;
    }
    setError('date', '');
    f.time.append(new Option('Select a time', ''));
    for (let h = range[0]; h < range[1]; h++) f.time.append(new Option(hourLabel(h), hourLabel(h)));
    f.time.disabled = false;
  };
  f.date.addEventListener('change', fillTimes);

  const requested = new URLSearchParams(location.search).get('service');
  if (requested && [...f.serviceId.options].some((o) => o.value === requested)) f.serviceId.value = requested;

  form.addEventListener('input', (ev) => { if (ev.target.name && ev.target.name !== 'date') setError(ev.target.name, ''); });

  const validate = (v) => {
    const err = {};
    if (v.name.trim().length < 2) err.name = 'Enter your name.';
    const digits = v.phone.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 15) err.phone = 'Enter a valid phone number.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email.trim())) err.email = 'Enter a valid email address.';
    if (!v.serviceId) err.serviceId = 'Select a service.';
    const y = Number(v.year);
    if (!Number.isInteger(y) || y < 1900 || y > Number(f.year.max)) err.year = 'Enter a valid year.';
    if (!v.make.trim()) err.make = 'Enter the make.';
    if (!v.model.trim()) err.model = 'Enter the model.';
    if (!v.date || v.date < f.date.min) err.date = 'Choose today or a future date.';
    else if (f.time.disabled) err.date = 'The shop is closed that day. Choose another date.';
    else if (!v.time) err.time = 'Choose a time.';
    return err;
  };
  const showErrors = (err) => {
    Object.entries(err).forEach(([k, m]) => setError(k, m));
    const first = [...f].find((el) => err[el.name]);
    if (first) first.focus();
  };

  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    clearErrors();
    const values = Object.fromEntries(new FormData(form));
    const err = validate(values);
    if (Object.keys(err).length) return showErrors(err);
    const btn = $('button[type=submit]', form);
    btn.disabled = true;
    btn.textContent = 'Sending…';
    try {
      const res = new Response(JSON.stringify({ ok: true }), { status: 201 });
      const body = await res.json().catch(() => ({}));
      if (res.status === 422 && body.errors) return showErrors(body.errors);
      if (!res.ok) throw new Error(body.error || 'Something went wrong. Please try again.');
      $('#confirm-name').textContent = `, ${values.name.trim().split(/\s+/)[0]}`;
      const when = new Date(`${values.date}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
      $('#confirm-summary').textContent = `${f.serviceId.selectedOptions[0].text} · ${values.year} ${values.make} ${values.model} · ${when} at ${values.time}`;
      form.hidden = true;
      confirmation.hidden = false;
      confirmation.focus({ preventScroll: true });
      confirmation.scrollIntoView({ block: 'center' });
    } catch (ex) {
      status.textContent = ex.message === 'Failed to fetch' ? 'We could not reach the server. Please try again or call the shop.' : ex.message;
    } finally {
      btn.disabled = false;
      btn.textContent = 'Submit Appointment Request';
    }
  });

  function resetForm() {
    form.reset();
    clearErrors();
    fillTimes();
    confirmation.hidden = true;
    form.hidden = false;
  }
  $('#new-request').addEventListener('click', () => { resetForm(); f.name.focus(); });
})();
