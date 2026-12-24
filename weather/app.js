// Singapore time, weather and holidays as a small terminal.
// Weather: data.gov.sg real-time services (no key; about six calls in ten seconds), so answers are kept for two minutes.
(() => {
  const API = 'https://api-open.data.gov.sg/v2/real-time/api/';
  const KEEP = 2 * 60 * 1000;
  const ZONE = 'Asia/Singapore';
  const REGIONS = ['north', 'south', 'east', 'west', 'central'];

  // Ministry of Manpower, read 2026-12-24. A holiday on a Sunday is followed by the Monday in `monday`.
  const HOLIDAYS = [
    { date: '2026-12-25', name: 'Christmas Day' },
    { date: '2027-01-01', name: "New Year's Day" },
    { date: '2027-02-06', name: 'Chinese New Year' },
    { date: '2027-02-07', name: 'Chinese New Year, second day', monday: '2027-02-08' },
    { date: '2027-03-10', name: 'Hari Raya Puasa' },
    { date: '2027-03-26', name: 'Good Friday' },
    { date: '2027-05-01', name: 'Labour Day' },
    { date: '2027-05-17', name: 'Hari Raya Haji' },
    { date: '2027-05-20', name: 'Vesak Day' },
    { date: '2027-08-09', name: 'National Day' },
    { date: '2027-10-28', name: 'Deepavali' },
    { date: '2027-12-25', name: 'Christmas Day' },
  ];

  const $ = id => document.getElementById(id);
  const output = $('output'), screen = $('screen'), input = $('input');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const time = iso => new Intl.DateTimeFormat('en-GB', { timeZone: ZONE, hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
  const day = (iso, extra = {}) => new Intl.DateTimeFormat('en-GB', { timeZone: ZONE, weekday: 'short', day: 'numeric', month: 'short', ...extra }).format(new Date(iso));
  const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: ZONE }).format(new Date()); // YYYY-MM-DD in Singapore, wherever the visitor is
  const title = s => s[0].toUpperCase() + s.slice(1);

  function print(html) {
    const block = document.createElement('div');
    block.innerHTML = html;
    output.append(block);
    screen.scrollTop = screen.scrollHeight;
    return block;
  }

  // ---- data
  const kept = new Map();
  const pause = ms => new Promise(done => setTimeout(done, ms));
  async function load(name) {
    const old = kept.get(name);
    if (old && Date.now() - old.at < KEEP) return old.data;
    for (let attempt = 0; ; attempt++) {
      try {
        const answer = await fetch(API + name);
        if (!answer.ok) throw new Error(`the service answered ${answer.status}`);
        const { code, data, errorMsg } = await answer.json();
        if (code !== 0) throw new Error(errorMsg || `the service answered with code ${code}`);
        kept.set(name, { at: Date.now(), data });
        return data;
      } catch (error) { // over the limit the browser is only told that the call failed: wait once, then say so
        if (attempt === 1) throw error;
        await pause(5000);
      }
    }
  }
  /** What could be read of several services; a missing one leaves its part out instead of failing the whole card. */
  const several = async names => Object.fromEntries((await Promise.allSettled(names.map(load))).map((r, i) => [names[i], r.status === 'fulfilled' ? r.value : null]));

  function stations(data) {
    const reading = data?.readings?.[0];
    if (!reading) return null;
    const names = new Map(data.stations.map(s => [s.id, s.name]));
    const rows = reading.data.map(r => ({ name: names.get(r.stationId) ?? r.stationId, value: r.value })).sort((a, b) => a.name.localeCompare(b.name));
    return { at: reading.timestamp, rows, mean: rows.reduce((sum, r) => sum + r.value, 0) / Math.max(1, rows.length) };
  }
  const cell = (label, value, note = '') => `<div class="cell">${esc(label)}<b>${esc(value)}</b>${esc(note)}</div>`;
  const row = (label, value) => `<div class="cell row"><span>${esc(label)}</span><b>${esc(value)}</b></div>`;
  const uvWord = v => (v < 3 ? 'low' : v < 6 ? 'moderate' : v < 8 ? 'high' : v < 11 ? 'very high' : 'extreme');
  const psiWord = v => (v <= 50 ? 'good' : v <= 100 ? 'moderate' : v <= 200 ? 'unhealthy' : v <= 300 ? 'very unhealthy' : 'hazardous');

  // ---- commands
  async function weather() {
    const got = await several(['air-temperature', 'relative-humidity', 'uv', 'two-hr-forecast']);
    const air = stations(got['air-temperature']), damp = stations(got['relative-humidity']);
    if (!air && !damp) throw new Error('no reading came back');
    const uv = got.uv?.records?.[0]?.index?.[0], soon = got['two-hr-forecast']?.items?.[0];
    const words = new Map();
    for (const f of soon?.forecasts ?? []) words.set(f.forecast, (words.get(f.forecast) ?? 0) + 1);
    const most = [...words].sort((a, b) => b[1] - a[1]);
    return `<div class="card"><h2>Singapore now <small>${air ? `${time(air.at)} SGT` : ''}</small></h2>
      <div class="cells">
        ${air ? cell('Temperature', `${air.mean.toFixed(1)}°C`, `average of ${air.rows.length} stations`) : ''}
        ${damp ? cell('Humidity', `${Math.round(damp.mean)}%`, `average of ${damp.rows.length} stations`) : ''}
        ${uv ? cell('UV index', uv.value, uvWord(uv.value)) : ''}
      </div>
      ${most.length ? `<h3>Next two hours, ${esc(soon.valid_period.text)}</h3><div class="cells">${most.map(([w, n]) => row(w, `${n} areas`)).join('')}</div><p class="text-xs mt-2">One area: <button type="button" class="link" data-cmd="area bedok">area bedok</button></p>` : ''}
      ${air ? `<h3>Temperature by station</h3><div class="cells" style="grid-template-columns:repeat(auto-fit,minmax(220px,1fr))">${air.rows.map(r => row(r.name, `${r.value.toFixed(1)}°C`)).join('')}</div>` : ''}
    </div>`;
  }

  async function area(wanted) {
    const item = (await load('two-hr-forecast')).items[0];
    const hits = wanted ? item.forecasts.filter(f => f.area.toLowerCase().includes(wanted)) : item.forecasts;
    if (!hits.length) return `<p class="error">No area called “${esc(wanted)}”. <button type="button" class="link" data-cmd="area">area</button> lists all of them.</p>`;
    return `<div class="card"><h2>Next two hours <small>${esc(item.valid_period.text)}</small></h2>
      <div class="cells" style="grid-template-columns:repeat(auto-fit,minmax(230px,1fr))">${hits.map(f => row(f.area, f.forecast)).join('')}</div></div>`;
  }

  async function forecast() {
    const got = await several(['twenty-four-hr-forecast', 'four-day-outlook']);
    const near = got['twenty-four-hr-forecast']?.records?.[0], far = got['four-day-outlook']?.records?.[0];
    if (!near && !far) throw new Error('no forecast came back');
    const span = (r, unit) => `${r.low}–${r.high}${unit}`;
    return `<div class="card">
      ${near ? `<h2>Next 24 hours <small>${esc(near.general.validPeriod.text)}</small></h2>
      <div class="cells">${cell('Outlook', near.general.forecast.text)}${cell('Temperature', span(near.general.temperature, '°C'))}${cell('Humidity', span(near.general.relativeHumidity, '%'))}${cell('Wind', span(near.general.wind.speed, ' km/h'), near.general.wind.direction)}</div>
      ${near.periods.map(p => `<h3>${esc(p.timePeriod.text)}</h3><div class="cells">${REGIONS.map(r => row(title(r), p.regions[r]?.text ?? '–')).join('')}</div>`).join('')}` : ''}
      ${far ? `<h2 class="mt-5">Four-day outlook <small>issued ${time(far.updatedTimestamp)} SGT</small></h2>
      <div class="cells" style="grid-template-columns:repeat(auto-fit,minmax(210px,1fr))">${far.forecasts.map(f => cell(day(f.timestamp), span(f.temperature, '°C'), f.forecast.summary)).join('')}</div>` : ''}
    </div>`;
  }

  async function alert() {
    const got = await several(['weather?api=lightning', 'weather?api=wbgt']);
    const flash = got['weather?api=lightning']?.records?.[0], heat = got['weather?api=wbgt']?.records?.[0];
    if (!flash && !heat) throw new Error('no observation came back');
    const strikes = (flash?.item.readings ?? []).length;
    const hot = (heat?.item.readings ?? []).filter(r => /moderate|high/i.test(r.heatStress)).sort((a, b) => b.wbgt - a.wbgt);
    return `<div class="card"><h2>Lightning and heat stress <small>observations, not official warnings</small></h2>
      ${flash ? `<h3>Lightning, ${time(flash.datetime)} SGT</h3><p>${strikes ? `${strikes} strikes observed. Stay indoors or under proper shelter.` : 'No strike observed.'}</p>` : ''}
      ${heat ? `<h3>Heat stress (WBGT), ${time(heat.datetime)} SGT</h3>${hot.length
        ? `<div class="cells" style="grid-template-columns:repeat(auto-fit,minmax(260px,1fr))">${hot.map(r => row(r.station.townCenter || r.station.name, `${r.wbgt}°C ${r.heatStress.toLowerCase()}`)).join('')}</div>`
        : '<p>Low at every station.</p>'}` : ''}
      <p class="mt-3">Official warnings: <a class="underline" href="https://www.weather.gov.sg" target="_blank" rel="noopener">weather.gov.sg</a></p></div>`;
  }

  async function airQuality() {
    const item = (await load('psi')).items[0], psi = item.readings.psi_twenty_four_hourly, pm = item.readings.pm25_twenty_four_hourly;
    return `<div class="card"><h2>Air quality, 24-hour PSI <small>${time(item.timestamp)} SGT</small></h2>
      <div class="cells">${REGIONS.map(r => cell(title(r), psi[r], `${psiWord(psi[r])}, PM2.5 ${pm[r]} µg/m³`)).join('')}</div></div>`;
  }

  function date() {
    const now = new Date();
    return `<div class="card"><h2>Singapore time</h2><div class="cells" style="grid-template-columns:repeat(auto-fit,minmax(230px,1fr))">
      ${cell(new Intl.DateTimeFormat('en-GB', { timeZone: ZONE, dateStyle: 'full' }).format(now), new Intl.DateTimeFormat('en-GB', { timeZone: ZONE, timeStyle: 'medium' }).format(now), 'Asia/Singapore, UTC+8')}
      ${cell('Unix time', Math.floor(now / 1000), now.toUTCString())}</div></div>`;
  }

  function holiday() {
    const from = today(), next = HOLIDAYS.filter(h => (h.monday ?? h.date) >= from);
    if (!next.length) return '<p class="error">The holiday list on this page has run out. See mom.gov.sg.</p>';
    const days = Math.round((Date.parse(next[0].date) - Date.parse(from)) / 86400000);
    const noon = d => `${d}T12:00:00+08:00`;
    return `<div class="card"><h2>Public holidays</h2>
      <div class="cells">${cell('Next', next[0].name, `${day(noon(next[0].date))}, ${days < 0 ? 'day off on Monday' : days === 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${days} days`}`)}</div>
      <h3>Coming up</h3><div class="cells" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr))">${next.slice(0, 8).map(h => row(h.name, day(noon(h.date), { year: 'numeric' }) + (h.monday ? ', Monday off' : ''))).join('')}</div></div>`;
  }

  const banner = () => `<pre class="banner" aria-hidden="true">
███████╗ ██████╗      ██████╗██╗     ██╗
██╔════╝██╔════╝     ██╔════╝██║     ██║
███████╗██║  ███╗    ██║     ██║     ██║
╚════██║██║   ██║    ██║     ██║     ██║
███████║╚██████╔╝    ╚██████╗███████╗██║
╚══════╝ ╚═════╝      ╚═════╝╚══════╝╚═╝</pre>
    <p class="mt-3">Singapore time and weather. Type a command or press one above.</p>`;

  function theme(name) {
    if (![...$('theme').options].some(o => o.value === name)) return '<p class="error">Themes: matrix, amber, cyberpunk, dark. For example: theme amber</p>';
    $('theme').value = document.documentElement.dataset.theme = name;
    try { localStorage.setItem('weather-theme', name); } catch { /* not kept */ }
    return `<p>Theme: ${esc(name)}</p>`;
  }

  const COMMANDS = {
    weather: { short: ['w', 'now'], about: 'Temperature, humidity, UV and the next two hours', run: weather },
    area: { short: [], about: 'The next two hours in one area, such as area bedok', run: area },
    forecast: { short: ['f'], about: 'The next 24 hours and four days', run: forecast },
    alert: { short: ['a', 'warn', 'warning'], about: 'Lightning and heat stress', run: alert },
    air: { short: ['psi'], about: 'Air quality by region', run: airQuality },
    date: { short: ['d', 'time'], about: 'Singapore time', run: date },
    holiday: { short: ['h', 'holidays'], about: 'Public holidays', run: holiday },
    theme: { short: [], about: 'theme matrix, amber, cyberpunk or dark', run: theme },
    banner: { short: [], about: 'Show the banner again', run: banner },
    clear: { short: ['cls'], about: 'Clear the screen', run: () => { output.replaceChildren(); return ''; } },
    help: { short: ['?'], about: 'This list', run: () => `<div class="card"><h2>Commands</h2><div class="cells" style="grid-template-columns:repeat(auto-fit,minmax(320px,1fr))">${Object.entries(COMMANDS).map(([n, c]) => `<div class="cell"><b style="font-size:13px">${[n, ...c.short].join(', ')}</b>${esc(c.about)}</div>`).join('')}</div></div>` },
  };
  const find = word => Object.keys(COMMANDS).find(n => n === word || COMMANDS[n].short.includes(word));

  async function run(line) {
    const [word, ...rest] = line.trim().toLowerCase().split(/[\s:]+/);
    const name = find(word);
    if (name !== 'clear') print(`<p class="border-t border-theme/20 pt-3"><span class="text-accent font-bold">sg@mss:~$</span> ${esc(line)}</p>`);
    if (!name) return void print(`<p class="error">${esc(word)}: command not found. <button type="button" class="link" data-cmd="help">help</button></p>`);
    const block = name === 'clear' ? null : print('<p class="wait">Loading</p>');
    try {
      const html = await COMMANDS[name].run(rest.join(' '));
      if (block) block.innerHTML = html;
    } catch (error) {
      block.innerHTML = `<p class="error">Could not get the data (${esc(error.message)}). The service allows only a few calls at a time; try again in ten seconds.</p>`;
    }
    // A long answer is read from its beginning.
    if (block && block.offsetHeight > screen.clientHeight - 60) screen.scrollTop += block.previousSibling.getBoundingClientRect().top - screen.getBoundingClientRect().top - 8;
    else screen.scrollTop = screen.scrollHeight;
  }

  // ---- the page
  const history = [];
  let at = 0;
  $('prompt').addEventListener('submit', e => {
    e.preventDefault();
    const line = input.value.trim();
    input.value = '';
    if (!line) return;
    history.push(line);
    at = history.length;
    run(line);
  });
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      at = Math.max(0, Math.min(history.length, at + (e.key === 'ArrowUp' ? -1 : 1)));
      input.value = history[at] ?? '';
    } else if (e.key === 'Tab' && input.value.trim() && !e.shiftKey) {
      const match = Object.keys(COMMANDS).find(n => n.startsWith(input.value.trim().toLowerCase()));
      if (match) { e.preventDefault(); input.value = match; }
    }
  });
  document.addEventListener('click', e => {
    const button = e.target.closest('[data-cmd]');
    if (button) run(button.dataset.cmd);
    else if (screen.contains(e.target) && !e.target.closest('a, input') && !getSelection().toString() && matchMedia('(hover: hover)').matches) input.focus({ preventScroll: true });
  });
  $('theme').addEventListener('change', e => theme(e.target.value));
  $('crt').addEventListener('change', e => { $('scanlines').hidden = !e.target.checked; });

  const tick = () => { $('clock').textContent = new Intl.DateTimeFormat('en-GB', { timeZone: ZONE, timeStyle: 'medium' }).format(new Date()); };
  tick();
  setInterval(tick, 1000);
  try { if (localStorage.getItem('weather-theme')) theme(localStorage.getItem('weather-theme')); } catch { /* the usual theme */ }
  print(banner());
  run('weather');
  if (matchMedia('(hover: hover)').matches) input.focus({ preventScroll: true });
})();
