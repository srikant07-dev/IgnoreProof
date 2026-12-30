// Browser adapter only. Path generation, matching and suggestions live in Blood.
const $ = id => document.getElementById(id);
const presets = [
  ['# Dependencies\nnode_modules/\n\n# Local secrets\n.env*\n!.env.example\n*.log', 'node_modules/\n.git/\ndist/\n*.log'],
  ['backup/\n*.sql\n*.db\n*.bak', '*.sql\n*.db'],
  ['logs/\n*.tmp\n!keep.tmp', '/logs/\n**/*.tmp'],
  ['', '']
];
const tabs = [...document.querySelectorAll('[data-view]')];
const fields = ['git', 'docker', 'path', 'extra'].map($);
let current, worker, timer, toast, tab = 'findings', moduleReady;

function node(tag, value = '', cls = '') {
  const el = document.createElement(tag);
  el.textContent = value;
  el.className = cls;
  return el;
}

function selectView(view) {
  tab = view;
  for (const btn of tabs) {
    btn.setAttribute('aria-pressed', btn.dataset.view === tab);
    if (current) btn.querySelector('b').textContent = current[btn.dataset.view].length;
  }
  if (!current) return;
  const list = $('list');
  list.replaceChildren();
  const rows = current[tab];
  if (!rows.length) {
    list.append(node('p', {
      findings: 'No findings in this sample. Other paths may still differ.',
      examples: 'No example paths were returned.',
      changes: $('extra').value ? 'No sampled Docker decisions changed.' : 'Preview a Docker rule to see which paths change.'
    }[tab]));
  } else if (tab === 'findings') {
    for (const f of rows) {
      const card = node('article', '', 'finding');
      const title = node('div', '', 'finding-head');
      title.append(node('span', f.severity + ' · ' + f.id, 'tag'));
      if (f.path) title.append(pathButton(f.path));
      if (f.source) title.append(node('small', f.source + (f.line ? ':' + f.line : '')));
      card.append(title, node('p', f.message));
      if (f.suggestion) {
        const btn = node('button', 'Preview  + ' + f.suggestion.replaceAll('\n', '  + '), 'suggest');
        btn.onclick = () => {
          $('extra').value = f.suggestion;
          $('extra').focus();
          tab = 'changes';
          analyze();
        };
        card.append(btn);
      }
      list.append(card);
    }
  } else {
    const preview = tab === 'changes';
    const table = node('table'), head = table.createTHead().insertRow(), body = table.createTBody();
    for (const title of preview ? ['Path','Before','After'] : ['Path','Git','Docker']) head.append(node('th', title));
    for (const r of rows) {
      const tr = body.insertRow();
      tr.insertCell().append(pathButton(r.path));
      tr.insertCell().textContent = verdict(preview ? r.before : r.git);
      tr.insertCell().textContent = verdict(preview ? r.after : r.docker);
    }
    list.append(table);
  }
}

const verdict = ignored => ignored ? 'Ignored' : 'Included';

function pathButton(path) {
  const btn = node('button', path, 'path');
  btn.title = 'Explain ' + path;
  btn.onclick = () => {
    $('path').value = path;
    $('path').focus();
    analyze();
  };
  return btn;
}

function show(report) {
  current = report;
  $('output').hidden = false;
  $('status').textContent = report.rules + ' rules · ' + report.tested + ' paths sampled';
  const scroll = $('list').scrollTop;
  selectView(tab);
  $('list').scrollTop = scroll;
  const x = report.explanation;
  $('path').placeholder = x.path || 'config/example.txt';
  $('details').replaceChildren();
  for (const [label, ignored, trace] of [['Git', x.git, x.git_trace], ['Docker', x.docker, x.docker_trace]]) {
    const d = node('div');
    d.append(node('strong', label + ' · ' + verdict(ignored)), node('pre', trace || 'No matching rule'));
    $('details').append(d);
  }
}

function error(message) {
  worker?.terminate();
  $('status').textContent = 'Paused';
  $('problem').textContent = message;
  $('problem').hidden = false;
  $('output').hidden = true;
  current = undefined;
}

function analyze() {
  clearTimeout(timer);
  worker?.terminate();
  $('problem').hidden = true;
  $('apply').disabled = !$('extra').value.trim();
  $('status').textContent = 'Analyzing…';
  timer = setTimeout(async () => {
    const own = worker = new Worker('./engine.js');
    try {
      moduleReady ??= fetch('./ignoreproof.wasm').then(async r => {
        if (!r.ok) throw Error('Build and serve ignoreproof.wasm beside this page.');
        return WebAssembly.compile(await r.arrayBuffer());
      });
      const module = await moduleReady;
      if (worker !== own) return;
      own.onmessage = ({data}) => {
        if (worker !== own) return;
        clearTimeout(timer);
        own.terminate();
        if (data.error) error(data.error);
        else show(data.report);
      };
      own.onerror = () => {
        if (worker === own) { clearTimeout(timer); error('Could not run the local engine.'); }
      };
      own.postMessage({module, values: fields.map(f => f.value)});
      timer = setTimeout(() => error('Analysis timed out. Try a smaller rule set.'), 7000);
    } catch (err) {
      moduleReady = undefined;
      if (worker === own) error(err.message);
    }
  }, 200);
}

function numbers(textbox) {
  const gutter = textbox.previousElementSibling;
  gutter.textContent = textbox.value.split('\n').map((_, i) => i + 1).join('\n');
  gutter.scrollTop = textbox.scrollTop;
}

function reset() {
  [$('git').value, $('docker').value] = presets[$('preset').selectedIndex];
  $('path').value = $('extra').value = '';
  numbers($('git'));
  numbers($('docker'));
  tab = 'findings';
  analyze();
}

tabs.forEach(btn => btn.onclick = () => { $('list').scrollTop = 0; selectView(btn.dataset.view); });
for (const el of fields) {
  el.oninput = () => {
    if (el.closest('.code')) numbers(el);
    if (el === $('extra')) tab = el.value ? 'changes' : 'findings';
    analyze();
  };
  if (el.closest('.code')) el.onscroll = () => el.previousElementSibling.scrollTop = el.scrollTop;
}
$('preset').onchange = $('reset').onclick = reset;
$('inspect').onclick = analyze;
$('path').onkeydown = e => { if (e.key === 'Enter') analyze(); };
$('apply').onclick = () => {
  const d = $('docker');
  const rule = $('extra').value;
  // Same placement as the engine: a block with exceptions goes first.
  const first = rule.includes('\n!');
  d.value = first ? rule + '\n' + d.value : d.value + (d.value && !d.value.endsWith('\n') ? '\n' : '') + rule;
  $('extra').value = '';
  tab = 'findings';
  d.scrollTop = first ? 0 : d.scrollHeight;
  numbers(d);
  analyze();
};

$('help').onclick = () => $('guide').showModal();
$('close').onclick = () => $('guide').close();
const theme = dark => {
  document.documentElement.classList.toggle('dark', dark);
  $('theme').querySelector('use').setAttribute('href', dark ? '#sun' : '#moon');
};
theme(matchMedia('(prefers-color-scheme: dark)').matches);
$('theme').onclick = () => theme(!document.documentElement.classList.contains('dark'));
for (const btn of document.querySelectorAll('[data-copy]')) btn.onclick = async () => {
  try {
    await navigator.clipboard.writeText($(btn.dataset.copy).value);
    $('message').textContent = 'Rules copied';
  } catch {
    $(btn.dataset.copy).select();
    $('message').textContent = 'Rules selected. Copy them manually.';
  }
  clearTimeout(toast);
  toast = setTimeout(() => $('message').textContent = '', 2500);
};
reset();
