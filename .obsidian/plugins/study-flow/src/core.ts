export const grades = ['忘记', '模糊', '熟悉', '掌握', '面试就绪']
export const defaults = {
  areas: ['C++', 'C语言', 'linux', '操作系统', '计算机网络', 'RTOS', '数据结构与算法'],
  exclude: ['模板', '附件', '学习管理', 'copilot', '一些碎碎念', '杂七杂八'],
  ignore: ['不统计', '导航', 'MOC'],
  auto: true,
  schedule: true,
  notify: true,
  time: '',
  chars: 30,
  code: 40,
  delay: 8,
  intervals: [1, 3, 7, 14, 30, 60],
  streak: 2,
  first: 1,
}
export type Settings = typeof defaults
export const day = (d = new Date()) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-')
export function plus(s: string, n: number) {
  const d = new Date(s + 'T12:00:00')
  d.setDate(d.getDate() + n)
  return day(d)
}
export const valid = (s: unknown): s is string =>
  typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && plus(s, 0) === s
export const distance = (a: string, b: string) => (Date.parse(a) - Date.parse(b)) / 86400000
export function area(path: string, tags: string[], cfg: Settings) {
  const parts = path.split('/'),
    name = parts.pop()!.replace(/\.md$/i, '')
  const inDir = (d: string) => path.toLowerCase().startsWith(d.toLowerCase() + '/')
  if (
    !path.endsWith('.md') ||
    parts.some((s) => s.startsWith('.')) ||
    cfg.exclude.some(inDir) ||
    inDir('学习管理') ||
    /^(首页|导航页?|目录|索引|index|readme|moc|知识点模板)$|(?:导航页?|目录|MOC)$/i.test(name) ||
    cfg.ignore.some((t) => tags.includes(t))
  )
    return ''
  return cfg.areas.find(inDir) || (tags.includes('知识点') ? '其他' : '')
}
// Compare normalized prose and code separately. Reordered blocks cancel out.
export function body(raw: string) {
  return raw
    .replace(/^\uFEFF?---[ \t]*\r?\n[\s\S]*?\r?\n---[ \t]*(?:\r?\n|$)/, '')
    .replace(/\r/g, '')
    .trim()
}
export function units(raw: string) {
  const text: string[] = [],
    code: string[] = []
  let fence = ''
  for (const line of body(raw)
    .replace(/%%[\s\S]*?%%|<!--[\s\S]*?-->/g, '')
    .split('\n')) {
    const l = line.trim()
    if (/^(?:```|~~~)/.test(l)) {
      fence = fence ? '' : l.slice(0, 3)
      continue
    }
    if (fence) {
      const c = l.replace(/\s/g, '')
      if (c) code.push(c)
      continue
    }
    if (/^#{1,6}\s/.test(l)) continue
    const s = l
      .replace(
        /!?\[\[.*?\]\]|!?\[.*?\]\(.*?\)|https?:\/\/\S+|\{\{.*?\}\}|(?:^|\s)#[\p{L}\d/_-]+/gu,
        '',
      )
      .replace(/[^\p{L}\p{N}]/gu, '')
    if (s) text.push(s)
  }
  return { text, code }
}
export function meaningful(raw: string) {
  const u = units(raw)
  return u.text.join('').length >= 4 || u.code.join('').length >= 6
}
function delta(a: string[], b: string[]) {
  const counts = new Map<string, number>()
  for (const s of a.join('')) counts.set(s, (counts.get(s) || 0) + 1)
  let chars = 0,
    lines = 0
  for (const l of b) {
    let extra = 0
    for (const s of l) {
      const n = counts.get(s) || 0
      if (n) counts.set(s, n - 1)
      else extra++
    }
    chars += extra
    if (extra > 0) lines++
  }
  return { chars, lines }
}
export function added(a: string, b: string, c: Settings) {
  const x = units(a),
    y = units(b),
    code = delta(x.code, y.code)
  return delta(x.text, y.text).chars >= c.chars || (code.lines >= 3 && code.chars >= c.code)
}
export type Fields = Record<string, string | number | null>
export const reviewKeys = ['掌握状态', '最近复习日期', '复习日期', '复习次数', '复习间隔']
export const learningKeys = ['首次学习日期', '最近学习日期']
export const keys = [...reviewKeys, ...learningKeys]
export function pick(f: Fields, names = keys): Fields {
  return Object.fromEntries(names.map((k) => [k, f[k] ?? null]))
}
export const same = (a: Fields, b: Fields, names = keys) =>
  names.every((k) => (a[k] ?? null) === (b[k] ?? null))
export type Seed = { version: 1; date: string; notes: { path: string; due: string }[] }
export type Entry = {
  id: string
  note: string
  path: string
  area: string
  date: string
  at: number
  kind: '首次学习' | '继续学习' | '完成复习' | '撤销' | '移动' | '校准' | '排期'
  before: Fields
  after: Fields
  parent?: string
  targets?: string[]
  from?: string
  streak?: number
}
export const isLearn = (e: Entry) => e.kind === '首次学习' || e.kind === '继续学习'
export const byTime = (a: Entry, b: Entry) => a.at - b.at || a.id.localeCompare(b.id)
export function ledger(seed: Seed, input: Entry[]) {
  const all = [...new Map(input.map((e) => [e.id, e])).values()].sort(byTime)
  const ids = new Map(seed.notes.map((n) => [n.path, n.path])),
    plans = new Map(seed.notes.map((n) => [n.path, n.due]))
  const removed = new Set(all.flatMap((e) => e.targets || []))
  const history = new Map<string, Entry[]>(),
    learn = new Map<string, Entry>(),
    review: Entry[] = []
  const moves = new Map<string, string>()
  for (const e of all) {
    if (e.kind === '移动' && e.from) {
      if (ids.get(e.from) === e.note) ids.delete(e.from)
      moves.set(e.note, e.path)
      ids.set(e.path, e.note)
    } else if (!moves.has(e.note)) ids.set(e.path, e.note)
    if (removed.has(e.id) || e.kind === '移动' || e.kind === '撤销') continue
    const list = history.get(e.note) || []
    list.push(e)
    history.set(e.note, list)
    if (isLearn(e)) {
      const k = e.date + '|' + e.note
      if (!learn.has(k) || e.kind === '首次学习') learn.set(k, e)
    }
    if (e.kind === '完成复习') review.push(e)
  }
  return { ids, plans, history, learn: [...learn.values()], review, all, moves }
}
export type Book = ReturnType<typeof ledger>
// A new file may reuse the original path of a previously moved note.
export function identity(book: Book, path: string) {
  const known = book.ids.get(path)
  if (known) return known
  let id = path
  while (book.moves.has(id)) id += ':新'
  return id
}
export function state(book: Book, id: string, f: Fields) {
  const list = book.history.get(id) || []
  const scores = list.filter((e) => ['完成复习', '校准', '排期'].includes(e.kind))
  const tip = scores.at(-1),
    last = list.filter(isLearn).at(-1)
  const base = book.plans.get(id) || ''
  const initial = list.find((e) => isLearn(e) && !e.before.复习日期 && e.after.复习日期)
  const due = String(f.复习日期 || (tip ? tip.after.复习日期 : initial?.after.复习日期) || base)
  const forks = scores.filter(
    (e) =>
      e.kind === '完成复习' &&
      scores.some((b) => b !== e && b.kind === '完成复习' && b.parent === e.parent),
  )
  const out = !!tip && !same(f, tip.after, reviewKeys)
  const mismatch = !!last && !same(f, last.after, learningKeys)
  const invalid = !!due && !valid(due)
  return {
    due: invalid ? '' : due,
    tip,
    last,
    forks,
    initial,
    problem: invalid
      ? '日期无效'
      : forks.length
        ? '评分冲突'
        : out || mismatch || (!tip && initial && !f.复习日期)
          ? '属性待核对'
          : '',
  }
}
export function score(f: Fields, choice: number, today: string, previous: number, c: Settings) {
  if (!grades[choice]) throw Error('评分无效')
  const streak = choice === 4 ? previous + 1 : 0,
    days = c.intervals[choice === 4 && streak >= c.streak ? 5 : choice]
  return {
    streak,
    after: {
      ...f,
      掌握状态: grades[choice],
      最近复习日期: today,
      复习日期: plus(today, days),
      复习次数: (Number(f.复习次数) || 0) + 1,
      复习间隔: days,
    },
  }
}
export function reminder(date: string, clock: string, last: string, n: number, c: Settings) {
  return c.notify && n > 0 && last !== date && (!c.time || clock >= c.time)
}
export function summary(book: Book, date: string) {
  const week = plus(date, -((new Date(date + 'T12:00:00').getDay() + 6) % 7))
  const range = (start: string) => {
    const a = book.learn.filter((e) => e.date >= start && e.date <= date)
    return [a.length, new Set(a.map((e) => e.note)).size]
  }
  const today = book.learn.filter((e) => e.date === date)
  return {
    today,
    first: today.filter((e) => e.kind === '首次学习').length,
    done: new Set(book.review.filter((e) => e.date === date).map((e) => e.note)).size,
    week: range(week),
    month: range(date.slice(0, 8) + '01'),
  }
}
