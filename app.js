'use strict';

const $ = id => document.getElementById(id);
const names = {report:'Markdown report', image:'Screenshot'};
const slots = {};
let policy = Checks.defaults;
let sample = false;
let sampleVersion = 0;
let previewURL;
const active = () => policy.image ? ['report','image'] : ['report'];
const line = (tag,text,style='') => {
  const element = document.createElement(tag);
  element.className = style;
  element.textContent = text;
  return element;
};
function action(parent, text, fn) {
  const button = line('button', text, 'outline');
  button.onclick = fn;
  parent.append(button);
}
function download(blob,name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
function clearReview() {
  $('read').checked = $('safe').checked = false;
}
function clearSlot(kind) {
  const slot = slots[kind];
  slot.version++;
  slot.file = slot.data = null;
  slot.loading = false;
  slot.root.querySelector('input').value = '';
  clearReview();
}
function reset() {
  sampleVersion++;
  sample = false;
  $('loadError').hidden = true;
  Object.keys(slots).forEach(clearSlot);
  render();
}

function reportLoadError() {
  $('loadError').textContent = 'Could not complete the file check. Clear the workspace and try again.';
  $('loadError').hidden = false;
}

async function load(kind,file) {
  if (!file) return;
  clearSlot(kind);
  const slot = slots[kind];
  const version = slot.version;
  slot.file = file;
  slot.loading = true;
  render();
  const data = {name:file.name, size:file.size};
  try {
    if (file.size <= policy.mb * 1e6) {
      data.bytes = new Uint8Array(await file.arrayBuffer());
      const result = Checks.inspect(kind,data,policy);
      if (kind === 'image' && !result.issues.length) {
        const url = URL.createObjectURL(file);
        try {
          const img = new Image();
          img.src = url;
          await img.decode();
        } catch {
          data.invalidImage = true;
        } finally {
          URL.revokeObjectURL(url);
        }
      }
    }
  } catch {
    data.bytes = null;
  }
  if (version !== slot.version) return;
  slot.data = data;
  slot.loading = false;
  render();
}

function showImage(file) {
  previewURL = URL.createObjectURL(file);
  $('picture').src = previewURL;
  $('preview').showModal();
}
$('close').onclick = () => $('preview').close();
$('preview').onclose = () => {
  $('picture').removeAttribute('src');
  URL.revokeObjectURL(previewURL);
};

function renderSlot(kind) {
  const slot = slots[kind];
  const {root,data,file,loading} = slot;
  const el = selector => root.querySelector(selector);
  el('.rule').textContent = (kind === 'report'
    ? policy.filename + ' · ' + policy.min + '–' + policy.max + ' words'
    : 'PNG or JPEG · At least ' + policy.width + ' px wide') + ' · Up to ' + policy.mb + ' MB';
  el('.details').hidden = !file;
  el('.drop').hidden = !!file;
  const result = Checks.inspect(kind,data,policy);
  if (data?.invalidImage) result.issues.push('The browser could not open this image. Export it again.');
  const status = loading ? 'Reading…' : !file ? 'Waiting' : result.issues.length ? 'Needs work' : 'Passed';
  const badge = el('.badge');
  badge.className = 'badge ' + (!file || loading ? '' : result.issues.length ? 'bad' : 'ok');
  badge.textContent = status;
  slot.result = result;
  slot.status = status;
  el('.name').textContent = file?.name || '';
  const stats = [];
  if (file) stats.push(file.size.toLocaleString('en') + ' bytes');
  if (result.words !== undefined) stats.push(result.words + ' words',result.raw + ' by spaces');
  if (result.width) stats.push(result.width + ' × ' + result.height + ' px');
  el('.stats').textContent = stats.join(' · ');
  const actions = el('.actions');
  actions.replaceChildren();
  el('.results').replaceChildren();
  if (!data) return;
  for (const issue of result.issues) el('.results').append(line('p',issue,'bad'));
  for (const note of result.reminders) el('.results').append(line('p',note,'bad'));
  if (result.rename) {
    action(actions,'Use corrected name', () => {
      const copy = new File([file], result.rename, {type:'text/markdown'});
      load(kind,copy).catch(reportLoadError);
    });
  }
  if (!result.issues.length) {
    if (kind === 'image') action(actions,'Inspect screenshot', () => showImage(file));
    action(actions,'Download copy', () => download(file,file.name));
  }
}

function render() {
  $('notice').hidden = !sample;
  $('notice').textContent = sample ? 'Practice only · Choosing a real file clears the sample. No originals are changed.' : '';
  $('image').hidden = !policy.image;
  $('readLabel').textContent = policy.image ? 'The report is final and the screenshot is readable.' : 'The report is final.';
  $('list').replaceChildren();
  let passed = 0;
  for (const kind of active()) {
    renderSlot(kind);
    const row = line('div','','item');
    const {status} = slots[kind];
    row.append(line('span',names[kind]),line('span',status));
    $('list').append(row);
    if (status === 'Passed') passed++;
  }
  const total = active().length;
  $('count').textContent = passed + ' / ' + total;
  $('progress').style.width = (100 * passed / total) + '%';
  const all = passed === total;
  $('safe').disabled = $('read').disabled = !all;
  $('reviewHint').textContent = all
    ? $('read').checked && $('safe').checked
      ? (sample ? 'Practice complete. Clear the workspace to check your own files.' : 'Review complete. Download any renamed copy before uploading it to your portal.')
      : 'Open your files and check both items.'
    : 'Finish the file checks to unlock these steps.';
  $('save').disabled = active().some(k => slots[k].loading);
  $('demo').hidden = sample;
}

for (const kind of Object.keys(names)) {
  const root = $('slot').content.firstElementChild.cloneNode(true);
  root.id = kind;
  root.querySelector('h2').textContent = names[kind];
  const icon = root.querySelector('.icon');
  icon.setAttribute('aria-hidden','true');
  if (kind === 'report') icon.textContent = 'MD';
  else icon.innerHTML = '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m3 18 5-5 3 3 5-6 5 6"/></svg>';
  const input = root.querySelector('input');
  input.id = kind + '-file';
  const label = root.querySelector('label');
  label.htmlFor = input.id;
  label.textContent = 'Choose file for ' + names[kind];
  input.accept = kind === 'report' ? '.md' : '.png,.jpg,.jpeg';
  const drop = root.querySelector('.drop');
  const pick = () => { input.value=''; input.click(); };
  drop.setAttribute('aria-label',label.textContent);
  drop.onclick = root.querySelector('.replace').onclick = pick;
  root.querySelector('.remove').onclick = () => {
    clearSlot(kind);
    if (sample && !slots.report.file && !slots.image.file) reset();
    else render();
    drop.focus();
  };
  const accept = files => {
    if (!files.length) return;
    if (files.length !== 1) return alert('Choose one file for this field.');
    if (sample) reset();
    load(kind,files[0]).catch(reportLoadError);
  };
  input.onchange = () => accept(Array.from(input.files));
  root.ondragover = e => { e.preventDefault(); root.classList.add('drag'); };
  root.ondragleave = () => root.classList.remove('drag');
  root.ondrop = e => {
    e.preventDefault();
    root.classList.remove('drag');
    accept(Array.from(e.dataTransfer.files));
  };
  slots[kind] = {root,version:0};
  $('slots').append(root);
}
for (const event of ['dragover','drop']) window.addEventListener(event,e => e.preventDefault());
$('safe').onchange = $('read').onchange = render;
$('reset').onclick = reset;

const fields = $('rules').elements;
function fillRules(r) {
  for (const [k,value] of Object.entries(r)) {
    if (k === 'image') fields.image.checked = value;
    else fields[k].value = value;
  }
  fields.width.disabled = !r.image;
  $('error').textContent = '';
}
fields.image.onchange = () => { fields.width.disabled = !fields.image.checked; };
$('edit').onclick = () => {fillRules(policy); $('settings').showModal();};
$('defaults').onclick = () => fillRules(Checks.defaults);
$('back').onclick = () => $('settings').close();
$('rules').onsubmit = event => {
  event.preventDefault();
  try {
    const next = Checks.rules({
      filename:fields.filename.value.trim(),min:+fields.min.value,max:+fields.max.value,
      mb:+fields.mb.value,image:fields.image.checked,width:fields.image.checked ? +fields.width.value : policy.width
    });
    policy = next;
    $('settings').close();
    clearReview();
    if (!policy.image) {
      clearSlot('image');
      renderSlot('image');
    }
    for (const key of active()) {
      if (slots[key].file) load(key,slots[key].file).catch(reportLoadError);
    }
    render();
  } catch (e) { $('error').textContent = e.message; }
};

$('save').onclick = () => {
  const lines = [sample ? 'SAMPLE · Handin Check' : 'Handin Check', new Date().toISOString(),
    'Local review only. Keep your portal confirmation separately.',JSON.stringify(policy)];
  for (const key of active()) {
    const {data,status,result} = slots[key];
    lines.push('',names[key] + ' — ' + status, data?.name.replace(/[\r\n]/g,' ') || '(missing)');
    if (data) lines.push(slots[key].root.querySelector('.stats').textContent);
    lines.push(...result.issues,...result.reminders);
  }
  for (const id of ['read','safe']) lines.push(($(id).checked ? '[x] ' : '[ ] ') + $(id).parentElement.textContent.trim());
  download(new Blob([lines.join('\n')],{type:'text/plain'}),'handin-review.txt');
};

async function loadDemo() {
  if ((slots.report.file || slots.image.file || policy !== Checks.defaults) &&
      !confirm('Load the sample with default rules? This clears the current selection and custom rules. Originals stay on your device.')) return;
  policy = Checks.defaults;
  reset();
  const version = sampleVersion;
  sample = true;
  render();
  const text = '# Sample report\n\n' + 'A student checks the final draft before sharing it. The checker keeps each file local and shows any formatting issues. '.repeat(10);
  await load('report',new File([text],'draft-copy.md',{type:'text/markdown'}));
  if (!policy.image || version !== sampleVersion) return;
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 680;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle='#164e41'; ctx.fillRect(0,0,1200,680);
  ctx.fillStyle='white'; ctx.font='bold 44px sans-serif'; ctx.fillText('Sample report',72,102);
  ctx.font='25px sans-serif';
  for (let i=0;i<10;i++) ctx.fillText('A student checks the final draft before sharing it.',72,175+i*45);
  const blob = await new Promise(resolve => canvas.toBlob(resolve));
  if (version !== sampleVersion || !policy.image || slots.image.file) return;
  if (!blob) throw Error('Could not generate the sample image.');
  await load('image',new File([blob],'sample.png',{type:'image/png'}));
}
$('demo').onclick = () => loadDemo().catch(reportLoadError);
render();
