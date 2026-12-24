const inputField = document.getElementById('terminal-input');
const terminalBody = document.getElementById('terminal-body');
const cliLog = document.getElementById('cli-output-log');

// Experiments shown in the lab/ section and by the `lab` command
const LAB_ITEMS = [
  { file: '/snowman/', name: 'Build a Snowman', desc: 'Roll snowballs, stack them, dress them up', icon: 'fa-snowman' },
  { file: '/lab/room/', name: '3D Room', desc: 'A small winter room; its computer runs the snowman game', icon: 'fa-cube' },
  { file: '/lab/viewer/', name: '3D Model Viewer', desc: 'Xiaojie the owl and open glTF models, or your own file', icon: 'fa-shapes' },
];
document.getElementById('lab-list').innerHTML = LAB_ITEMS.map(item => `
  <a href="${item.file}" class="group flex items-center gap-3 px-4 py-2.5 hover:bg-xline transition">
    <i class="fa-solid ${item.icon} text-xorange w-4 text-center"></i>
    <span class="font-semibold text-xink group-hover:text-xorange transition shrink-0">${item.name}</span>
    <span class="text-xmute text-xs truncate hidden sm:inline">${item.desc}</span>
    <i class="fa-solid fa-arrow-right ml-auto text-xdim group-hover:text-xorange group-hover:translate-x-1 transition"></i>
  </a>`).join('');

// ---------- Works section (academic + dev), data from works.js ----------
const WORKS = window.WORKS || { academic: [], dev: [] };
const WORK_GROUPS = [
  { key: 'academic', label: 'Academic', color: 'rgb(var(--xblue))' },
  { key: 'dev', label: 'Dev Projects', color: 'rgb(var(--xgreen))' },
];

function safeUrl(url) {
  // allow http(s), mailto, relative paths and anchors; block javascript:/data:/vbscript:
  const u = String(url || '').trim();
  return u && !/^(javascript|data|vbscript):/i.test(u.replace(/\s/g, '')) ? u : '';
}

// Another site opens in a tab of its own, a page of this one does not
const away = url => (/^https?:/i.test(url) ? ' target="_blank" rel="noopener"' : '');

function renderWorkItem(item, color) {
  const title = escapeHTML(String(item.title || 'Untitled'));
  const url = safeUrl(item.url);
  const titleHtml = url
    ? `<a href="${escapeHTML(url)}"${away(url)} class="hover:underline decoration-1 underline-offset-4" style="text-decoration-color:${color}">${title}</a>`
    : title;
  const img = safeUrl(item.image);
  const tags = (item.tags || []).map(t => `<span class="text-xmute">#${escapeHTML(String(t))}</span>`).join(' ');
  const links = (item.links || [])
    .filter(l => safeUrl(l.url))
    .map(l => `<a href="${escapeHTML(safeUrl(l.url))}"${away(l.url)} class="hover:text-xink transition" style="color:${color}">[${escapeHTML(String(l.label || 'link'))}]</a>`)
    .join(' ');
  return `
    <li class="flex gap-4 py-3">
      ${img ? `<img src="${escapeHTML(img)}" alt="" loading="lazy" class="w-20 h-14 sm:w-28 sm:h-20 object-cover rounded border border-xline shrink-0 bg-xpanel">` : ''}
      <div class="min-w-0 flex-1 space-y-1">
        <div class="flex items-baseline justify-between gap-3">
          <h3 class="font-semibold text-xink text-sm leading-snug">${titleHtml}</h3>
          ${item.year ? `<span class="text-xs text-xdim shrink-0">${escapeHTML(String(item.year))}</span>` : ''}
        </div>
        ${item.meta ? `<p class="text-xs text-xsoft">${escapeHTML(String(item.meta))}</p>` : ''}
        ${item.desc ? `<p class="text-xs text-xmute leading-relaxed">${escapeHTML(String(item.desc))}</p>` : ''}
        ${(tags || links) ? `<p class="text-xs flex flex-wrap gap-x-3 gap-y-1 pt-0.5">${links}${links && tags ? '<span class="text-xedge">·</span>' : ''}${tags}</p>` : ''}
      </div>
    </li>`;
}

function renderWorks(filter = 'all') {
  const list = document.getElementById('works-list');
  list.innerHTML = WORK_GROUPS
    .filter(g => filter === 'all' || filter === g.key)
    .map(g => {
      const items = WORKS[g.key] || [];
      return `
        <div>
          <h2 class="text-xs uppercase tracking-widest font-semibold pb-1 border-b border-xline" style="color:${g.color}">
            ${g.label} <span class="text-xdim normal-case tracking-normal">(${items.length})</span>
          </h2>
          ${items.length
            ? `<ul class="divide-y divide-xline/60">${items.map(i => renderWorkItem(i, g.color)).join('')}</ul>`
            : `<p class="py-3 text-xs text-xdim italic">Coming soon.</p>`}
        </div>`;
    }).join('');
  document.querySelectorAll('#works-filter button').forEach(b => {
    const on = b.dataset.filter === filter;
    b.classList.toggle('text-xink', on);
    b.classList.toggle('underline', on);
    b.classList.toggle('underline-offset-4', on);
  });
}
document.querySelectorAll('#works-filter button').forEach(b =>
  b.addEventListener('click', () => renderWorks(b.dataset.filter)));
renderWorks();

// Focus the input when clicking empty terminal space (desktop only,
// never while selecting text or clicking a link/button)
const isTouch = window.matchMedia('(hover: none)').matches;
terminalBody.addEventListener('click', (e) => {
  if (isTouch) return;
  if (e.target.closest('a, button, input, pre, code')) return;
  if (window.getSelection().toString()) return;
  inputField.focus({ preventScroll: true });
});

// Command history + Tab completion
const COMMANDS = ['help', 'shovel', 'snowman', 'projects', 'ls', 'works', 'lab', 'neofetch', 'about', 'whoami', 'github', 'python', 'quote', 'date', 'history', 'clear', 'cd'];
const typed = [];
let historyIndex = 0;

inputField.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    const command = inputField.value.trim();
    if (command) {
      typed.push(command);
      historyIndex = typed.length;
      executeCommand(command);
      inputField.value = '';
    }
  } else if (e.key === 'ArrowUp') {
    if (!typed.length) return;
    e.preventDefault();
    historyIndex = Math.max(0, historyIndex - 1);
    inputField.value = typed[historyIndex];
  } else if (e.key === 'ArrowDown') {
    if (!typed.length) return;
    e.preventDefault();
    historyIndex = Math.min(typed.length, historyIndex + 1);
    inputField.value = typed[historyIndex] || '';
  } else if (e.key === 'Tab') {
    const partial = inputField.value.trim().toLowerCase();
    if (!partial) return;
    e.preventDefault();
    const matches = COMMANDS.filter(c => c.startsWith(partial));
    if (matches.length === 1) {
      inputField.value = matches[0];
    } else if (matches.length > 1) {
      showToast(matches.join('  '));
    }
  }
});

// Command Interpreter
function executeCommand(cmd) {
  let lowerCmd = cmd.toLowerCase().trim().replace(/\s+/g, ' ');
  // `cd projects` / `cd lab` / `cd ~` behave like tab switches
  const cdMap = { 'cd projects': 'projects', 'cd apps': 'projects', 'cd lab': 'lab', 'cd works': 'works', 'cd ~': 'home', 'cd': 'home', 'cd about': 'about' };
  let cdTarget = null;
  let keepScroll = false; // commands that jump to a section shouldn't auto-scroll to bottom
  if (lowerCmd === 'cd' || lowerCmd.startsWith('cd ')) {
    cdTarget = cdMap[lowerCmd] || null;
    lowerCmd = 'cd';
  }

  // Create command prompt line log
  const logItem = document.createElement('div');
  logItem.className = 'space-y-2 my-3';

  const promptLine = document.createElement('div');
  promptLine.className = 'flex items-center gap-2 text-xs sm:text-sm';
  promptLine.innerHTML = `
    <span class="text-xgreen font-semibold">changlin@github</span>
    <span class="text-xdim">:</span>
    <span class="text-xblue font-semibold">~</span>
    <span class="text-xgold font-semibold">$</span>
    <span class="text-xbright">${escapeHTML(cmd)}</span>
  `;
  logItem.appendChild(promptLine);

  const response = document.createElement('div');
  response.className = 'text-xs sm:text-sm text-xink pl-2 border-l-2 border-xline';

  switch (lowerCmd) {
    case 'help':
      response.innerHTML = `
        <div class="space-y-1 py-1 text-xbody">
          <p class="text-xteal font-semibold">Available Commands:</p>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-xs">
            <div><span class="text-xgreen font-mono">projects</span> / <span class="text-xgreen font-mono">ls</span> : List mini-apps</div>
            <div><span class="text-xgreen font-mono">works</span> : Academic work &amp; dev projects</div>
            <div><span class="text-xgreen font-mono">lab</span> : List experiments</div>
            <div><span class="text-xgreen font-mono">neofetch</span> / <span class="text-xgreen font-mono">about</span> : Display system info</div>
            <div><span class="text-xgreen font-mono">whoami</span> : Who runs this place</div>
            <div><span class="text-xgreen font-mono">cd</span> &lt;projects|works|lab|about|~&gt; : Jump to section</div>
            <div><span class="text-xgreen font-mono">github</span> : Open GitHub Profile</div>
            <div><span class="text-xgreen font-mono">python</span> : Run Python script sample</div>
            <div><span class="text-xgreen font-mono">quote</span> : Display favorite motto</div>
            <div><span class="text-xgreen font-mono">date</span> : Show current system time</div>
            <div><span class="text-xgreen font-mono">history</span> : Show typed commands</div>
            <div><span class="text-xgreen font-mono">shovel</span> : Clear the snow off this page</div>
            <div><span class="text-xgreen font-mono">snowman</span> : Build one down there</div>
            <div><span class="text-xgreen font-mono">clear</span> : Clear terminal history</div>
          </div>
          <p class="text-[11px] text-xmute pt-1">Tip: ↑/↓ recall previous commands, Tab autocompletes.</p>
        </div>
      `;
      break;

    case 'projects':
    case 'ls':
      response.innerHTML = `
        <div class="py-1 space-y-2 text-xs">
          <p class="text-xsun font-semibold">Hosted Applications:</p>
          <ul class="space-y-1.5 font-mono">
            <li>1. <a href="/weather/" class="text-xteal hover:underline">Singapore Time</a> - Weather, forecasts and holidays in a terminal</li>
            <li>2. <a href="/python/" class="text-xsun hover:underline">Py3 Practice</a> - Online Python IDLE Platform</li>
            <li>3. <a href="/guestbook/" class="text-xgold hover:underline">Chat Board</a> - GitHub Issues Guestbook</li>
          </ul>
          <p class="text-xmute">More experiments: type <span class="text-xorange">lab</span></p>
        </div>
      `;
      break;

    case 'shovel':
      window.xmas?.shovel();
      response.innerHTML = `<span class="text-xgreen">${window.xmas ? 'Path cleared. It is still snowing, though.' : 'No snow to clear today.'}</span>`;
      break;

    case 'snowman':
      response.innerHTML = `<span class="text-xblue">${window.xmas ? 'Drag on the snow below to roll a ball. Drop one on another, then add a hat. ' : ''}</span><a href="/snowman/" class="text-xorange hover:underline">Open the snow yard</a>`;
      break;

    case 'lab':
      response.innerHTML = `
        <div class="py-1 space-y-2 text-xs">
          <p class="text-xorange font-semibold">Experiments (./lab/):</p>
          <ul class="space-y-1.5 font-mono">
            ${LAB_ITEMS.map((item, i) => `<li>${i + 1}. <a href="${item.file}" class="text-xorange hover:underline">${item.name}</a> - ${item.desc}</li>`).join('')}
          </ul>
        </div>
      `;
      break;

    case 'works':
      switchTab('works');
      keepScroll = true;
      response.innerHTML = `<span class="text-xblue">${(WORKS.academic || []).length} academic · ${(WORKS.dev || []).length} dev projects</span> <span class="text-xmute">— scrolled to works.md</span>`;
      break;

    case 'whoami':
      response.innerHTML = `<span class="text-xblue">changlin</span> <span class="text-xmute">— WU Changlin, builder of small web things. Try <span class="text-xgreen">neofetch</span> for details.</span>`;
      break;

    case 'cd':
      if (cdTarget) {
        switchTab(cdTarget);
        keepScroll = true;
        response.innerHTML = `<span class="text-xgreen">Moved to ${cdTarget === 'home' ? '~' : '~/' + cdTarget}</span>`;
      } else {
        response.innerHTML = `<span class="text-xred">cd: no such directory: ${escapeHTML(cmd.slice(2).trim())}. Try projects, lab, about or ~</span>`;
      }
      break;

    case 'history':
      response.innerHTML = typed.length
        ? `<ol class="font-mono text-xs space-y-0.5">${typed.map((h, i) => `<li><span class="text-xdim">${String(i + 1).padStart(3, ' ')}</span>  ${escapeHTML(h)}</li>`).join('')}</ol>`
        : `<span class="text-xmute">No commands typed yet.</span>`;
      break;

    case 'neofetch':
    case 'about':
      document.getElementById('section-neofetch').scrollIntoView({ behavior: 'smooth' });
      keepScroll = true;
      response.innerHTML = `<span class="text-xgreen">Scrolled to neofetch details card above.</span>`;
      break;

    case 'github':
      window.open('https://github.com/ChanglinWu', '_blank');
      response.innerHTML = `<span class="text-xteal">Opening https://github.com/ChanglinWu in a new tab...</span>`;
      break;

    case 'python':
    case 'python3':
      runPythonDemo();
      response.innerHTML = `<span class="text-xgreen">Executed main.py block above!</span>`;
      break;

    case 'quote':
      response.innerHTML = `<span class="text-xbright italic">"Wish the best for the world!"</span>`;
      break;

    case 'date':
      const now = new Date();
      response.innerHTML = `<span class="text-xred">${now.toString()}</span>`;
      break;

    case 'clear':
      cliLog.innerHTML = '';
      showToast("Terminal screen cleared");
      return;

    default:
      response.innerHTML = `<span class="text-xred">zsh: command not found: ${escapeHTML(cmd)}. Type '<span class="text-xteal">help</span>' for available options.</span>`;
      break;
  }

  logItem.appendChild(response);
  cliLog.appendChild(logItem);

  // Auto scroll to bottom
  if (!keepScroll) terminalBody.scrollTop = terminalBody.scrollHeight;
}

// Switch Tabs Logic
function switchTab(tab) {
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.classList.remove('bg-xbg', 'text-xink', 'border', 'border-xline');
    btn.classList.add('text-xsoft');
  });

  const targetTab = document.getElementById(`tab-${tab}`);
  if (targetTab) {
    targetTab.classList.add('bg-xbg', 'text-xink', 'border', 'border-xline');
    targetTab.classList.remove('text-xsoft');
  }

  if (tab === 'home') terminalBody.scrollTo({ top: 0, behavior: 'smooth' });
  else document.getElementById(`section-${tab === 'about' ? 'neofetch' : tab}`).scrollIntoView({ behavior: 'smooth' });
}

// Python Execution Simulation
function runPythonDemo() {
  const outputText = document.getElementById('py-output-text');
  outputText.innerHTML = '<span class="animate-pulse text-xsun">Executing...</span>';
  setTimeout(() => {
    outputText.innerHTML = 'Welcome to my GitHub page!';
    showToast("Python script executed successfully!");
  }, 400);
}

// Copy to Clipboard Utility
async function copyToClipboard(text, message) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(message);
  } catch {
    showToast('Could not copy');
  }
}

// Toast Notification Display
let toastTimer;
function showToast(message) {
  const toast = document.getElementById('toast');
  const toastMsg = document.getElementById('toast-message');
  toastMsg.innerText = message;
  toast.classList.remove('opacity-0', 'pointer-events-none');
  toast.classList.add('opacity-100');

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove('opacity-100');
    toast.classList.add('opacity-0', 'pointer-events-none');
  }, 2500);
}

// Escape HTML Helper
function escapeHTML(str) {
  return str.replace(/[&<>'"]/g, 
    tag => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;'
    }[tag] || tag)
  );
}

// Window control buttons
document.getElementById('btn-close').addEventListener('click', () => {
  executeCommand('clear');
});
document.getElementById('btn-minimize').addEventListener('click', () => {
  switchTab('home');
});
document.getElementById('btn-maximize').addEventListener('click', () => {
  const win = document.getElementById('terminal-window');
  const max = win.classList.toggle('is-max');
  showToast(max ? "Terminal window maximized" : "Terminal window restored");
});

// Everything on the page that types a command, goes to a section or does one small thing
document.querySelectorAll('[data-cmd]').forEach(b => b.addEventListener('click', () => executeCommand(b.dataset.cmd)));
document.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => switchTab(b.dataset.tab)));
document.getElementById('run-python').addEventListener('click', runPythonDemo);
document.getElementById('copy-url').addEventListener('click', () => copyToClipboard('https://github.com/ChanglinWu', 'Profile URL copied!'));
