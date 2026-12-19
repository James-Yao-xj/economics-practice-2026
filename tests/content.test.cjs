const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const katex = require('../vendor/katex/katex.min.js');
const bank = JSON.parse(fs.readFileSync(path.join(__dirname, '../questions.json'), 'utf8'));

test('all source questions have text, explanations and valid choice options', () => {
  assert.equal(bank.questions.length, 414);
  assert.equal(new Set(bank.questions.map(q => q.id)).size, 414);
  let nextChoice = 1;
  for (const q of bank.questions) {
    assert.ok(q.body.trim(), q.id);
    assert.ok(q.solution.trim(), q.id);
    assert.ok(!('images' in q || 'explanation' in q), q.id);
    if (q.kind === 'choice') {
      assert.equal(q.number, nextChoice++);
      assert.equal(q.options.length, 4);
      assert.ok(q.options.every(option => option.trim()));
      assert.match(q.answer, /^[ABCD]$/);
    }
    if (q.contextQuestion) assert.ok(bank.questions.some(other => other.id === q.contextQuestion));
    if (q.context) assert.ok(bank.contexts[q.context]);
  }
});

test('all LaTeX expressions render and have paired delimiters', () => {
  let count = 0;
  const texts = bank.questions.flatMap(q => [q.body, q.solution, ...(q.options || [])]);
  texts.push(...Object.values(bank.contexts).map(c => c.body));
  for (const text of texts) {
    const pattern = /(\$\$[\s\S]*?\$\$|\$[^$]*?\$)/g;
    assert.ok(!text.replace(pattern, '').includes('$'), text);
    for (const match of text.matchAll(pattern)) {
      const display = match[0].startsWith('$$');
      const tex = match[0].slice(display ? 2 : 1, display ? -2 : -1);
      katex.renderToString((display ? '' : '\\displaystyle ') + tex, {displayMode: display, throwOnError: true, strict: 'ignore', trust: false});
      count++;
    }
  }
  assert.ok(count > 1500);
});

test('the appendix preserves all 25 rankings and the late rows', () => {
  const rows = bank.contexts.appendix.table.rows;
  assert.equal(rows.length, 25);
  assert.equal(new Set(rows.map(r => r[1])).size, 25);
  assert.equal(new Set(rows.map(r => r[2])).size, 25);
  assert.deepEqual(rows[17], [18, '(0, 4)', '(1, 1)']);
  assert.deepEqual(rows[20], [21, '(2, 0)', '(0, 4)']);
});
