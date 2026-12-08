/* Keep all practice data in this browser. No account is required. */
const KEY = 'economics-practice-v1';
const $ = (id) => document.getElementById(id);
let bank, questions, page = 1;
const pageSize = 10;
let records = {};
try { records = JSON.parse(localStorage.getItem(KEY) || '{}'); }
catch { $('notice').textContent = '无法读取本机记录，本次仍可继续练习。'; }

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(records)); }
  catch { $('notice').textContent = '浏览器无法保存进度；关闭页面后本次记录可能丢失。'; }
  updateSummary();
}

function updateSummary() {
  const entries = Object.values(records);
  const done = entries.filter(r => r.result).length;
  const correct = entries.filter(r => r.result === 'correct').length;
  $('summary').textContent = `已完成 ${done} / 214　·　已掌握 ${correct}　·　待复习 ${entries.filter(r => r.result === 'wrong').length}`;
}

function filtered() {
  const term = $('search').value.trim().toLowerCase();
  return questions.filter(q => {
    const r = records[q.id] || {};
    const status = $('status').value;
    return (!$('group').value || q.group === $('group').value)
      && (!term || (/^\d+$/.test(term) ? String(q.number) === term : (q.title + q.text).toLowerCase().includes(term)))
      && (!status || (status === 'new' && !r.result) || (status === 'wrong' && r.result === 'wrong') || (status === 'star' && r.star) || (status === 'done' && r.result === 'correct'));
  });
}

function imageBlock(images, description) {
  const button = document.createElement('button');
  button.className = 'source-images';
  button.type = 'button';
  button.setAttribute('aria-label', `放大查看${description}`);
  images.forEach((im, i) => {
    const img = document.createElement('img');
    img.src = im.src; img.width = im.width; img.height = im.height;
    img.loading = 'lazy'; img.alt = `${description}（第 ${i+1} 段）`;
    button.append(img);
  });
  button.onclick = () => openViewer(images, description);
  return button;
}

function openViewer(images, title) {
  $('viewer-title').textContent = title;
  $('viewer-content').replaceChildren(...images.map(im => {
    const img = document.createElement('img'); img.src = im.src; img.alt = title; return img;
  }));
  $('viewer').showModal();
}

function renderCard(q) {
  const r = records[q.id] || {};
  const card = document.createElement('article');
  card.className = 'card'; card.id = `question-${q.id}`;
  const head = document.createElement('div'); head.className = 'cardhead';
  const heading = document.createElement('h2');
  heading.textContent = q.kind === 'choice' ? `第 ${q.number} 题` : `${q.number}. ${q.title}`;
  const meta = document.createElement('span'); meta.className = 'meta'; meta.textContent = `${q.group} · 原册第 ${q.page} 页`;
  heading.append(meta);
  const star = document.createElement('button'); star.className = 'star'; star.textContent = r.star ? '已收藏' : '收藏'; star.setAttribute('aria-pressed', !!r.star);
  star.onclick = () => { const record = records[q.id] ||= {}; record.star = !record.star; save(); star.textContent = record.star ? '已收藏' : '收藏'; star.setAttribute('aria-pressed', record.star); };
  head.append(heading, star); card.append(head);
  if (q.context || q.contextQuestion) {
    const ctx = document.createElement('details'); ctx.className = 'context';
    const summary = document.createElement('summary'); summary.textContent = q.context === 'appendix' ? '查看附录 A · 偏好排序表' : '查看本题共用条件';
    ctx.append(summary, imageBlock(q.context ? bank.contexts[q.context].images : bank.questions.find(p => p.id === q.contextQuestion).images, '共用条件'));
    card.append(ctx);
  }
  // Use reflow text for concept questions that contain no complex formula.
  const reflow = q.kind === 'choice' && ((q.number <= 32 && ![19,27].includes(q.number)) || (q.number >= 110 && q.number <= 146));
  if (reflow) {
    const parts = q.text.split(/\n(?=[ABCD]\.\s)/);
    const content = document.createElement('div'); content.className = 'question-text';
    parts.forEach((part, index) => {
      const p = document.createElement('p');
      p.textContent = part.replace(/\n/g, '').replace(index === 0 ? /^\d+\.\s*/ : /^$/, '');
      if (index > 0) p.className = 'text-option';
      content.append(p);
    });
    card.append(content);
  } else card.append(imageBlock(q.images, q.text));
  const feedback = document.createElement('p'); feedback.className = 'feedback'; feedback.setAttribute('role', 'status');
  const showResult = () => {
    const record = records[q.id] || {};
    feedback.className = `feedback ${record.result || ''}`;
    feedback.textContent = record.result ? (record.result === 'correct' ? (q.kind === 'choice' ? `回答正确 · 你的答案 ${record.answer}` : '已标记为掌握') : (q.kind === 'choice' ? `回答有误 · 你的答案 ${record.answer}，可重试或查看解析` : '已加入待复习')) : '';
  };
  if (q.kind === 'choice') {
    const form = document.createElement('form'); form.className = 'answerrow';
    const input = document.createElement('input'); input.className = 'answer-input'; input.maxLength = 1; input.placeholder = 'A～D'; input.value = r.answer || ''; input.setAttribute('aria-label', `第 ${q.number} 题答案`); input.autocomplete = 'off';
    const options = 'ABCD'.split('').map(letter => {
      const button = document.createElement('button'); button.type = 'button'; button.className = 'option'; button.textContent = letter;
      button.onclick = () => { input.value = letter; syncOptions(); input.focus(); };
      form.append(button); return button;
    });
    function syncOptions() { options.forEach(b => b.setAttribute('aria-pressed', b.textContent === input.value.toUpperCase())); }
    input.oninput = syncOptions; syncOptions();
    const submit = document.createElement('button'); submit.className = 'check'; submit.textContent = '判断答案'; submit.type = 'submit';
    form.append(input, submit);
    form.onsubmit = e => {
      e.preventDefault();
      const answer = input.value.normalize('NFKC').trim().toUpperCase();
      if (!/^[ABCD]$/.test(answer)) { feedback.textContent = '请输入 A、B、C 或 D。'; feedback.className = 'feedback wrong'; input.focus(); return; }
      const record = records[q.id] ||= {}; record.answer = answer; record.result = answer === q.answer ? 'correct' : 'wrong'; save(); showResult();
    };
    card.append(form, feedback);
  } else {
    const label = document.createElement('label'); label.className = 'draft-label'; label.textContent = '我的推导草稿（自动保存）';
    const draft = document.createElement('textarea'); draft.value = r.draft || ''; draft.placeholder = '写下思路、公式或结论，再展开原册解析。';
    draft.oninput = () => { (records[q.id] ||= {}).draft = draft.value; save(); };
    label.append(draft); card.append(label, feedback);
  }
  const details = document.createElement('details');
  const summary = document.createElement('summary'); summary.textContent = '显示答案与解析';
  details.append(summary);
  // Load long source answers only when the learner opens the explanation.
  details.addEventListener('toggle', () => {
    summary.textContent = details.open ? '收起答案与解析' : '显示答案与解析';
    if (details.open && details.children.length === 1) {
      if (q.kind === 'choice') { const answer = document.createElement('p'); answer.textContent = `参考答案：${q.answer}`; details.append(answer); }
      details.append(imageBlock(q.explanation, q.answerText));
      if (q.kind === 'essay') {
        const row = document.createElement('div'); row.className = 'answerrow';
        for (const [text, result] of [['我已掌握','correct'],['需要复习','wrong']]) {
          const button = document.createElement('button'); button.textContent = text;
          button.onclick = () => { (records[q.id] ||= {}).result = result; save(); showResult(); };
          row.append(button);
        }
        details.append(row);
      }
    }
  });
  card.append(details); showResult(); return card;
}

function render() {
  const list = filtered();
  const pages = Math.max(1, Math.ceil(list.length / pageSize));
  page = Math.min(page, pages);
  $('count').textContent = `共 ${list.length} 题`;
  $('questions').replaceChildren(...list.slice((page-1)*pageSize, page*pageSize).map(renderCard));
  if (!list.length) {
    const empty = document.createElement('div'); empty.className = 'empty';
    const title = document.createElement('h2'); title.textContent = '没有符合条件的题目';
    const text = document.createElement('p'); text.textContent = '换个关键词，或调整分组和练习状态。'; empty.append(title,text); $('questions').append(empty);
  }
  $('page-info').textContent = `${page} / ${pages}`;
  $('prev').disabled = page === 1; $('next').disabled = page === pages;
}

for (const id of ['search','group','status']) $(id).addEventListener(id === 'search' ? 'input' : 'change', () => {page = 1; render();});
for (const [id, delta] of [['prev',-1],['next',1]]) $(id).onclick = () => {page += delta; render(); $('questions').scrollIntoView({block:'start'});};
$('shuffle').onclick = () => {
  for (let i=questions.length-1;i>0;i--) {const j=Math.floor(Math.random()*(i+1)); [questions[i],questions[j]]=[questions[j],questions[i]];}
  page=1;render();
};
$('reset-order').onclick = () => {questions = [...bank.questions];page=1;render();};
$('close-viewer').onclick = () => $('viewer').close();
$('help').onclick = () => openViewer([...bank.contexts.intro1.images,...bank.contexts.intro2.images], '原册题目约定');
$('clear').onclick = () => {$('clear-confirm').hidden = false;};
$('clear-no').onclick = () => {$('clear-confirm').hidden = true;};
$('clear-yes').onclick = () => {records={};save();render();$('clear-confirm').hidden=true;};
fetch('questions.json').then(response => {if(!response.ok) throw new Error('题库请求失败'); return response.json();}).then(data => {bank=data;questions=[...bank.questions];updateSummary();render();}).catch(() => {$('questions').textContent='题库加载失败，请刷新页面重试。';$('summary').textContent='暂时无法载入题库';});
