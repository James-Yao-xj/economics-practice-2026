/* Keep all practice data in this browser. No account is required. */
const KEY = 'economics-practice-v1';
const $ = (id) => document.getElementById(id);
let bank, questions, current, page = 1;
const pageSize = 1;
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
  $('summary').textContent = `已完成 ${done} / ${bank.questions.length}　·　已掌握 ${correct}　·　待复习 ${entries.filter(r => r.result === 'wrong').length}`;
}

function numberSearch() {
  const value = $('search').value.trim().normalize('NFKC');
  return /^\d+$/.test(value) ? value : '';
}

function filtered() {
  const term = numberSearch() ? '' : $('search').value.trim().toLowerCase();
  return questions.filter(q => {
    const r = records[q.id] || {};
    const status = $('status').value;
    return (!$('group').value || q.group.startsWith($('group').value))
      && (!term || (q.title + q.text).toLowerCase().includes(term))
      && (!status || (status === 'new' && !r.result) || (status === 'wrong' && r.result === 'wrong') || (status === 'star' && r.star) || (status === 'done' && r.result === 'correct'));
  });
}

/** Create selectable text and render only delimited LaTeX with KaTeX. */
function textBlock(text, className = 'rich-text') {
  const block = document.createElement('div'); block.className = className;
  const pieces = text.split(/(\$\$[\s\S]*?\$\$|\$[^$]*?\$)/g);
  for (const piece of pieces) {
    if (piece.startsWith('$')) {
      const display = piece.startsWith('$$');
      const math = document.createElement(display ? 'div' : 'span');
      math.className = display ? 'math-block' : 'math-inline';
      const tex = piece.slice(display ? 2 : 1, display ? -2 : -1);
      katex.render((display ? '' : '\\displaystyle ') + tex, math, {
        displayMode: display, throwOnError: false, trust: false, strict: 'ignore',
      });
      block.append(math);
    } else piece.split(/\n\s*\n/).forEach((part, i) => {
      if (i) block.append(document.createElement('br'), document.createElement('br'));
      block.append(document.createTextNode(part.replace(/\n/g, '')));
    });
  }
  return block;
}

function contextBlock(context) {
  const block = textBlock(context.body);
  if (context.table) {
    const wrapper = document.createElement('div'); wrapper.className = 'table-wrap';
    const table = document.createElement('table');
    const caption = document.createElement('caption'); caption.textContent = '离散交换案例偏好排序'; table.append(caption);
    const thead = document.createElement('thead'); const headings = document.createElement('tr');
    context.table.headers.forEach(text => {const th = document.createElement('th'); th.scope = 'col'; th.textContent = text; headings.append(th);});
    thead.append(headings); table.append(thead);
    const tbody = document.createElement('tbody');
    context.table.rows.forEach(row => {const tr = document.createElement('tr'); row.forEach(text => {const td = document.createElement('td'); td.textContent = text; tr.append(td);}); tbody.append(tr);});
    table.append(tbody); wrapper.append(table); block.append(wrapper);
  }
  return block;
}

function renderCard(q) {
  const r = records[q.id] || {};
  const card = document.createElement('article');
  card.className = 'card'; card.id = `question-${q.kind === "choice" ? q.number : q.id}`;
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
    ctx.append(summary, contextBlock(q.context ? bank.contexts[q.context] : {body: bank.questions.find(p => p.id === q.contextQuestion).body}));
    card.append(ctx);
  }
  card.append(textBlock(q.body, 'rich-text question-body'));
  const choices = document.createElement('div'); choices.className = 'choices';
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
      const button = document.createElement('button'); button.type = 'button'; button.className = 'choice-option';
      const key = document.createElement('span'); key.className = 'choice-key'; key.textContent = letter;
      button.append(key, textBlock(q.options['ABCD'.indexOf(letter)]));
      button.onclick = () => { input.value = letter; syncOptions(); };
      choices.append(button); return button;
    });
    function syncOptions() { options.forEach((b, i) => b.setAttribute('aria-pressed', 'ABCD'[i] === input.value.normalize('NFKC').trim().toUpperCase())); }
    input.oninput = syncOptions; syncOptions();
    const submit = document.createElement('button'); submit.className = 'check'; submit.textContent = '判断答案'; submit.type = 'submit';
    form.append(input, submit);
    form.onsubmit = e => {
      e.preventDefault();
      const answer = input.value.normalize('NFKC').trim().toUpperCase();
      if (!/^[ABCD]$/.test(answer)) { feedback.textContent = '请输入 A、B、C 或 D。'; feedback.className = 'feedback wrong'; input.focus(); return; }
      const record = records[q.id] ||= {}; record.answer = answer; record.result = answer === q.answer ? 'correct' : 'wrong'; save(); showResult();
    };
    card.append(choices, form, feedback);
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
      details.append(textBlock(q.solution.replace('交叉价格弹性为零不代表希克斯需求与 $p_y$ 无关，后者仍包含 $p_y$。','这里马歇尔需求的交叉价格弹性为零，希克斯需求仍随 $p_y$ 变化。')));
      const notes = document.createElement('div');
      details.append(notes);
      loadGuide(notes, q);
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
  if (!questions) return;
  let list = filtered();
  const number = numberSearch();
  if (number) {
    const index = list.findIndex(q => q.number === Number(number));
    if (index < 0) list = [];
    else page = index + 1;
  }
  const pages = Math.max(1, Math.ceil(list.length / pageSize));
  page = Math.max(1, Math.min(page, pages));
  current = list[page-1];
  $('count').textContent = `共 ${list.length} 题`;
  $('questions').replaceChildren(...list.slice((page-1)*pageSize, page*pageSize).map(renderCard));
  if (!list.length) {
    const empty = document.createElement('div'); empty.className = 'empty';
    const title = document.createElement('h2'); title.textContent = '没有符合条件的题目';
    const text = document.createElement('p'); text.textContent = '换个关键词，或调整分组和练习状态。'; empty.append(title,text); $('questions').append(empty);
  }
  $('page-info').textContent = `${page} / ${pages}`;
  $('prev').disabled = page === 1; $('next').disabled = page === pages;
  $('jump').max = pages; $('jump').value = page; $('jump').disabled = !list.length;
  if (list.length) history.replaceState(null, '', `#q=${list[page-1].kind === 'choice' ? list[page-1].number : list[page-1].id}`);
}

for (const id of ['search','group','status']) $(id).addEventListener(id === 'search' ? 'input' : 'change', () => {page = 1; render();});
function goTo(target) {
  if (numberSearch()) $('search').value = '';
  page = target;
  render();
  $('questions').scrollIntoView({block:'start'});
}

for (const [id, delta] of [['prev',-1],['next',1]]) {
  $(id).onclick = () => {
    if (!current) return;
    // Grading or un-starring may remove the card from the filtered list.
    const list = filtered();
    const index = list.indexOf(current);
    if (index >= 0) goTo(index + 1 + delta);
    else {
      const position = questions.indexOf(current);
      const before = list.filter(q => questions.indexOf(q) < position).length;
      goTo(before + (delta > 0 ? 1 : 0));
    }
  };
}
$('jump-form').onsubmit = e => {e.preventDefault();goTo(Number($('jump').value));};
$('shuffle').onclick = () => {
  for (let i=questions.length-1;i>0;i--) {const j=Math.floor(Math.random()*(i+1)); [questions[i],questions[j]]=[questions[j],questions[i]];}
  page=1;render();
};
$('reset-order').onclick = () => {questions = [...bank.questions];page=1;render();};
$('close-viewer').onclick = () => $('viewer').close();
$('help').onclick = () => {$('viewer-title').textContent='使用说明';$('viewer-content').replaceChildren(textBlock('上册单选第 1～205 题，下册单选第 206～398 题。两册计算题分别编号，可在分组中选择。\n\n点选答案后提交，或输入字母按回车。计算题展开解析后可自评。展开解析可查看概念、推导和读图题的图解。\n\n跳转按当前筛选结果的顺序定位，搜索可直接输入原题号。'));$('viewer').showModal();};
$('clear').onclick = () => {$('clear-confirm').hidden = false;};
$('clear-no').onclick = () => {$('clear-confirm').hidden = true;};
$('clear-yes').onclick = () => {records={};save();render();$('clear-confirm').hidden=true;};
fetch('questions.json?v=both-1').then(response => {if(!response.ok) throw new Error('题库请求失败'); return response.json();}).then(data => {
  bank=data;questions=[...bank.questions];
  questions.forEach((q,i) => { q.guideFile = 'abc'[Math.floor(i / 138)]; });
  const requested=location.hash.match(/^#q=([a-z0-9]+)$/)?.[1];
  if(requested) page=Math.max(1,questions.findIndex(q=>String(q.kind === 'choice' ? q.number : q.id)===requested)+1);
  updateSummary();render();
}).catch(() => {$('questions').textContent='题库加载失败，请刷新页面重试。';$('summary').textContent='暂时无法载入题库';});
