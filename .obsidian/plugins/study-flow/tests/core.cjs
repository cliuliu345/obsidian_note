const test = require('node:test'),
  assert = require('node:assert/strict')
const { buildSync } = require('esbuild')
const core = {}
new Function(
  'module',
  buildSync({
    entryPoints: ['src/core.ts'],
    platform: 'node',
    format: 'cjs',
    write: false,
  }).outputFiles[0].text,
)(core)
const {
  area,
  meaningful,
  added,
  defaults: c,
  ledger,
  state,
  summary,
  plus,
  score,
  reminder,
  body,
} = core.exports
const seed = { date: '2026-12-19', version: 1, notes: [{ path: 'a', due: '2026-12-18' }] }
const day = seed.date
const event = (id, kind = '继续学习', date = day) => ({
  id: String(id),
  note: 'a',
  path: 'a',
  at: id,
  date,
  kind,
  before: {},
  after: {},
})
test('有效文字、代码、标题、排版与模板', () => {
  const text =
    '通过互斥锁来保护临界区，同一时刻只允许一个线程访问受保护的对象，以此来保证线程安全。'
  assert.ok(added('', text, c))
  assert.ok(added('旧知识', '旧知识\n' + text, c))
  assert.ok(
    added(
      '',
      '\x60\x60\x60cpp\nvoid clear_buffer(void){\n  lock_guard<mutex> g(lock);\n  buffer.clear();\n}\n\x60\x60\x60',
      c,
    ),
  )
  for (const s of [
    '---\n复习日期: 2026-12-20\ntags: [八股, 知识点]\n---\n' + text,
    '# 新标题\n' + text,
    text.replace('保护', '保户'),
    '**' + text + '**\n![[示例.png]]',
  ])
    assert.ok(!added(text, s, c))
  assert.ok(!meaningful('---\n创建日期: "{{date}}"\n---\n# 只有标题\n[[链接]]'))
  assert.ok(!added('第一段\n第二段', '第二段\n第一段', c))
})
test('范围、标签和排除规则', () => {
  for (const path of [
    'C++/目录.md',
    '模板/示例.md',
    '.obsidian/test.md',
    '附件/图片.png',
    '学习管理/学习管理首页.md',
  ])
    assert.equal(area(path, ['知识点'], c), '')
  assert.equal(area('C++/函数.md', [], c), 'C++')
  assert.equal(area('abc/函数.md', ['知识点'], c), '其他')
  assert.equal(area('linux/函数.md', ['不统计'], c), '')
})
test('两端合并、同日去重与跨天继续学习', () => {
  const a = event(1, '首次学习'),
    b = event(2),
    d = event(3, '继续学习', plus(day, 1)),
    r = event(4, '完成复习')
  const book = ledger(seed, [b, r, d, a, a])
  const s = summary(book, day)
  assert.deepEqual([s.first, s.today.length, s.done], [1, 1, 1])
  assert.deepEqual(summary(book, d.date).month, [2, 1])
  assert.equal(summary(book, d.date).first, 0)
  assert.equal(state(book, 'a', {}).due, '2026-12-18')
  assert.equal(
    ledger(seed, [a, b, d, { ...event(5, '撤销'), targets: ['1', '2'] }]).learn.length,
    1,
  )
})
test('五级评分、跨年、连续就绪、闰日和从实际复习日起算', () => {
  for (const [i, n] of [1, 3, 7, 14, 30].entries()) {
    const x = score({ 复习次数: 1, 复习日期: '2026-01-01' }, i, day, 0, c)
    assert.equal(x.after.复习日期, plus(day, n))
    assert.equal(x.after.复习次数, 2)
  }
  assert.equal(score({}, 4, day, 1, c).after.复习间隔, 60)
  assert.equal(score({}, 0, day, 3, c).streak, 0)
  assert.equal(plus('2026-12-31', 1), '2027-01-01')
  assert.equal(plus('2028-02-28', 1), '2028-02-29')
})
test('计划恢复、改名移动、重复评分冲突和撤销', () => {
  const a = { ...event(1, '完成复习'), parent: '初始', after: { 复习日期: plus(day, 7) } }
  const b = { ...a, id: 'b' },
    m = { ...event(2, '移动'), from: 'a', path: 'x/b' }
  const book = ledger(seed, [m, b, a])
  assert.equal(book.ids.get('x/b'), 'a')
  assert.notEqual(core.exports.identity(book, 'a'), 'a')
  assert.equal(state(book, 'a', a.after).problem, '评分冲突')
  const resolved = ledger(seed, [m, b, a, { ...event(3, '撤销'), targets: ['b'] }])
  assert.equal(state(resolved, 'a', a.after).problem, '')
  assert.equal(state(resolved, 'a', {}).problem, '属性待核对')
})
test('定时、错过补提醒、无任务不提醒和跨日', () => {
  const conf = { ...c, time: '08:30' }
  assert.equal(reminder(day, '08:00', '', 1, conf), false)
  assert.equal(reminder(day, '10:00', '', 1, conf), true)
  assert.equal(reminder(day, '11:00', day, 1, conf), false)
  assert.equal(reminder(plus(day, 1), '09:00', day, 1, conf), true)
  assert.equal(reminder(day, '09:00', '', 0, conf), false)
})
