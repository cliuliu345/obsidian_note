import {
  App,
  ItemView,
  MarkdownRenderChild,
  PluginSettingTab,
  Setting,
  WorkspaceLeaf,
  Notice,
} from 'obsidian'
import type StudyFlow from '../main'
import type { Row } from '../main'
import { day, plus, grades, summary, distance, type Settings } from './core'
export const viewType = 'study-flow-home'
const tabs = ['今日待复习', '今日学习', '逾期复习', '全部知识点', '复习日历', '学习统计']
const levels = ['学习中', ...grades]
const button = (el: HTMLElement, label: string, action: () => unknown, active = false) => {
  const b = el.createEl('button', { text: label, cls: active ? 'sf-active' : '' })
  b.onclick = (ev) => {
    ev.preventDefault()
    action()
  }
  return b
}
const box = (el: HTMLElement, cls = 'sf-row') => el.createDiv({ cls })
const hint = (el: HTMLElement, text: string) => el.createSpan({ text, cls: 'sf-muted' })
function dropdown(el: HTMLElement, items: string[], v: string, change: (s: string) => void) {
  const s = el.createEl('select')
  s.setAttribute('aria-label', items[0])
  for (const i of items) s.createEl('option', { value: i, text: i })
  s.value = v
  s.onchange = () => change(s.value)
}
export class Board extends ItemView {
  panel?: Panel
  constructor(
    leaf: WorkspaceLeaf,
    private p: StudyFlow,
  ) {
    super(leaf)
  }
  getViewType() {
    return viewType
  }
  getDisplayText() {
    return '秋招学习管理'
  }
  getIcon() {
    return 'graduation-cap'
  }
  async onOpen() {
    this.panel = new Panel(this.contentEl, this.p)
    this.addChild(this.panel)
  }
  async onClose() {
    if (this.panel) this.removeChild(this.panel)
  }
}
export class Panel extends MarkdownRenderChild {
  tab = tabs[0]
  range = 7
  date = day()
  query = ''
  zone = '全部领域'
  level = '全部状态'
  priority = '全部重要程度'
  sort = '到期优先'
  history = ''
  private list!: HTMLElement
  constructor(
    el: HTMLElement,
    private p: StudyFlow,
  ) {
    super(el)
  }
  onload() {
    this.p.panels.add(this)
    this.render()
  }
  onunload() {
    this.p.panels.delete(this)
  }
  select(tab: string) {
    this.tab = tab
    this.history = ''
    this.render()
  }
  render() {
    const p = this.p,
      root = this.containerEl
    root.empty()
    const ui = box(root, 'sf'),
      today = day()
    const head = box(ui, 'sf-row sf-header')
    head.createEl('strong', { text: '秋招  /  学习管理' })
    hint(head, today)
    if (!p.ready) {
      hint(ui, p.status)
      button(ui, '重新读取', () => p.run(() => p.start(true)))
      return
    }
    const rows = [...p.rows.values()],
      s = summary(p.book, today)
    const due = rows.filter((r) => r.due && r.due <= today)
    const cards = box(ui, 'sf-cards')
    for (const [name, n, tab] of [
      ['首次学习', s.first, 1],
      ['继续学习', s.today.length - s.first, 1],
      ['今日学习', s.today.length, 1],
      ['今日待复习', due.length, 0],
      ['今日已复习', s.done, 5],
      ['逾期未复习', due.filter((r) => r.due < today).length, 2],
      ['知识点总数', rows.length, 3],
      ['面试就绪', rows.filter((r) => r.level === grades[4]).length, 3],
    ] as const) {
      const b = button(cards, '', () => {
        this.zone = '全部领域'
        this.priority = '全部重要程度'
        this.level = name === '面试就绪' ? grades[4] : '全部状态'
        this.query = ''
        this.select(tabs[tab])
      })
      b.createSpan({ text: name })
      b.createEl('strong', { text: String(n) })
    }
    const count = rows.filter((r) => r.problem).length
    if (count)
      button(ui, count + ' 篇需核对 · 查看全部', () => {
        this.query = ''
        this.zone = '全部领域'
        this.priority = '全部重要程度'
        this.level = '全部状态'
        this.sort = '到期优先'
        this.select(tabs[3])
      })
    const nav = box(ui, 'sf-row sf-nav')
    for (const tab of tabs) button(nav, tab, () => this.select(tab), tab === this.tab)
    if (this.tab === tabs[4]) this.calendar(ui, rows)
    if (this.tab === tabs[5]) {
      ui.createEl('strong', {
        text:
          '本周 ' +
          s.week[0] +
          ' 篇次 / ' +
          s.week[1] +
          ' 篇 · 本月 ' +
          s.month[0] +
          ' 篇次 / ' +
          s.month[1] +
          ' 篇',
      })
      this.trend(ui)
      this.progress(ui, rows)
      const future = box(ui, 'sf-block')
      future.createEl('strong', { text: '未来复习计划' })
      for (const n of [7, 30])
        hint(
          future,
          '未来 ' +
            n +
            ' 天共 ' +
            rows.filter((r) => r.due > today && r.due <= plus(today, n)).length +
            ' 篇',
        )
      const hist = box(ui, 'sf-block')
      hist.createEl('strong', { text: '今日已复习' })
      for (const e of p.book.review.filter((e) => e.date === today)) {
        const r = rows.find((x) => x.id === e.note)
        if (r) button(hist, r.file.basename + ' · ' + e.after.掌握状态, () => this.go(r))
        else hint(hist, e.path)
      }
      return
    }
    const tools = box(ui)
    const q = tools.createEl('input', { type: 'search', placeholder: '搜索知识点或路径…' })
    q.value = this.query
    q.oninput = () => {
      this.query = q.value
      this.draw()
    }
    dropdown(
      tools,
      ['全部领域', ...new Set([...p.cfg.areas, ...rows.map((r) => r.area)])],
      this.zone,
      (v) => {
        this.zone = v
        this.draw()
      },
    )
    dropdown(
      tools,
      ['全部状态', ...new Set([...levels, ...rows.map((r) => r.level)])],
      this.level,
      (v) => {
        this.level = v
        this.draw()
      },
    )
    dropdown(
      tools,
      [
        '全部重要程度',
        ...new Set(['5', '4', '3', '2', '1', ...rows.map((r) => String(r.priority))]),
      ],
      this.priority,
      (v) => {
        this.priority = v
        this.draw()
      },
    )
    dropdown(
      tools,
      ['到期优先', '领域排序', '掌握程度', '重要优先', '名称排序'],
      this.sort,
      (v) => {
        this.sort = v
        this.draw()
      },
    )
    this.list = box(ui, 'sf-list')
    this.draw()
    if (this.tab === tabs[0]) {
      this.trend(ui)
      this.calendar(ui, rows)
      this.progress(ui, rows)
    }
  }
  go(r: Row) {
    return this.p.app.workspace.getLeaf('tab').openFile(r.file)
  }
  draw() {
    const p = this.p,
      today = day(),
      list = this.list
    list.empty()
    const learned = new Map(summary(p.book, today).today.map((e) => [e.note, e]))
    const rows = [...p.rows.values()].filter((r) => {
      const match = [
        !!r.due && r.due <= today,
        learned.has(r.id),
        !!r.due && r.due < today,
        true,
        r.due === this.date,
      ][tabs.indexOf(this.tab)]
      return (
        match &&
        r.file.path.toLowerCase().includes(this.query.toLowerCase()) &&
        (this.zone === '全部领域' || r.area === this.zone) &&
        (this.level === '全部状态' || r.level === this.level) &&
        (this.priority === '全部重要程度' || String(r.priority) === this.priority)
      )
    })
    rows.sort((a, b) => {
      const diff =
        this.sort === '领域排序'
          ? a.area.localeCompare(b.area, 'zh')
          : this.sort === '掌握程度'
            ? levels.indexOf(a.level) - levels.indexOf(b.level)
            : this.sort === '重要优先'
              ? b.priority - a.priority
              : this.sort === '名称排序'
                ? 0
                : Number(!!b.problem) - Number(!!a.problem) ||
                  (a.due || '9999').localeCompare(b.due || '9999') ||
                  b.priority - a.priority
      return diff || a.file.basename.localeCompare(b.file.basename, 'zh')
    })
    hint(
      list,
      (this.tab === tabs[0] ? '含逾期 · ' : this.tab === tabs[4] ? this.date + ' · ' : '') +
        '共 ' +
        rows.length +
        ' 篇',
    )
    if (!rows.length) hint(list, '当前条件下没有知识点')
    for (const r of rows) {
      const card = box(list, 'sf-note'),
        line = box(card)
      button(line, r.file.basename, () => this.go(r)).addClass('sf-link')
      const overdue = r.due && r.due < today
      line.createSpan({
        text: overdue ? '逾期 ' + distance(today, r.due) + ' 天' : r.due || '未排期',
        cls: overdue ? 'sf-late' : 'sf-muted',
      })
      const le = learned.get(r.id)
      hint(card, [r.area, r.level, '重要程度 ' + r.priority, le?.kind].filter(Boolean).join(' · '))
      const actions = box(card)
      if (r.problem) {
        actions.createSpan({ text: r.problem, cls: 'sf-late' })
        if (r.problem !== '日期无效') {
          if (!r.forks.length)
            button(actions, '用笔记复习属性并恢复学习日期', () => p.reconcile(r.file))
          for (const e of r.forks.length ? r.forks : r.tip ? [r.tip] : [])
            button(actions, '采用记录 · ' + e.after.掌握状态 + ' ' + e.after.复习日期, () =>
              p.reconcile(r.file, e),
            )
        }
      } else {
        if (r.due && r.due <= today)
          grades.forEach((g, i) =>
            button(actions, g, () => p.rate(r, i)).setAttribute('data-grade', String(i)),
          )
        if (!r.due) button(actions, '安排复习', () => p.reconcile(r.file))
        if (!le) button(actions, '补记学习', () => p.learn(r.file))
        else if (r.last) button(actions, '撤销学习', () => p.undo(r.file, r.last!))
      }
      button(actions, this.history === r.id ? '收起' : '历史', () => {
        this.history = this.history === r.id ? '' : r.id
        this.draw()
      })
      if (this.history === r.id) {
        const h = box(card, 'sf-block')
        if (!r.problem && r.tip?.kind === '完成复习')
          button(h, '撤销最近评分', () => p.undo(r.file, r.tip!))
        if (!r.problem && !le && r.last) button(h, '撤销最近学习', () => p.undo(r.file, r.last!))
        const records = p.book.all.filter((e) => e.note === r.id).reverse()
        if (p.book.plans.has(r.id)) hint(h, '初始排期 ' + p.book.plans.get(r.id))
        if (!records.length) hint(h, '还没有学习或复习记录')
        for (const e of records)
          hint(
            h,
            e.date +
              ' · ' +
              e.kind +
              (e.kind === '完成复习' ? ' · ' + e.after.掌握状态 + ' → ' + e.after.复习日期 : ''),
          )
      }
    }
  }
  private trend(ui: HTMLElement) {
    const block = box(ui, 'sf-block'),
      line = box(block)
    line.createEl('strong', { text: '学习趋势' })
    for (const n of [7, 30])
      button(
        line,
        n + ' 天',
        () => {
          this.range = n
          this.render()
        },
        this.range === n,
      )
    const book = this.p.book
    const points = Array.from({ length: this.range }, (_, i) => {
      const d = plus(day(), i + 1 - this.range)
      return {
        d,
        a: book.learn.filter((e) => e.date === d).length,
        b: book.review.filter((e) => e.date === d).length,
      }
    })
    const max = Math.max(1, ...points.flatMap((x) => [x.a, x.b]))
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('viewBox', '0 0 360 88')
    svg.setAttribute('aria-label', '每天学习及复习数量')
    const w = 360 / this.range
    points.forEach(({ d, a, b }, i) => {
      for (const [j, n] of [a, b].entries()) {
        const rect = document.createElementNS(svg.namespaceURI, 'rect')
        const h = (80 * n) / max
        for (const [key, value] of Object.entries({
          x: w * (i + 0.14 + j * 0.38),
          y: 84 - h,
          width: w * 0.34,
          height: h || 1,
          rx: 1,
          fill: j ? 'var(--color-green)' : 'var(--interactive-accent)',
        }))
          rect.setAttribute(key, String(value))
        const title = document.createElementNS(svg.namespaceURI, 'title')
        title.textContent = d + ' 学习 ' + a + ' · 复习 ' + b
        rect.appendChild(title)
        svg.appendChild(rect)
      }
    })
    block.appendChild(svg)
    hint(
      block,
      points[0].d.slice(5) +
        ' 至 ' +
        day().slice(5) +
        ' · 主题色 学习 ' +
        points.reduce((t, x) => t + x.a, 0) +
        ' · 绿色 复习 ' +
        points.reduce((t, x) => t + x.b, 0),
    )
  }
  private calendar(ui: HTMLElement, rows: Row[]) {
    const block = box(ui, 'sf-block'),
      line = box(block)
    const first = this.date.slice(0, 8) + '01'
    const shift = (n: number) => {
      const d = new Date(first + 'T12:00:00')
      d.setMonth(d.getMonth() + n)
      this.date = day(d)
      this.select(tabs[4])
    }
    button(line, '上月', () => shift(-1))
    line.createEl('strong', { text: first.slice(0, 7) + ' 复习日历' })
    button(line, '下月', () => shift(1))
    button(line, '今天', () => {
      this.date = day()
      this.select(tabs[4])
    })
    const grid = box(block, 'sf-grid')
    for (const s of '一二三四五六日') hint(grid, s)
    for (let i = 0; i < (new Date(first + 'T12:00:00').getDay() + 6) % 7; i++) grid.createSpan()
    for (let d = first; d.slice(0, 7) === first.slice(0, 7); d = plus(d, 1)) {
      const date = d,
        n = rows.filter((r) => r.due === date).length
      const b = button(
        grid,
        String(Number(date.slice(-2))),
        () => {
          this.date = date
          this.select(tabs[4])
        },
        date === this.date,
      )
      if (n) b.createEl('small', { text: String(n) })
      b.title = date + ' · 计划 ' + n + ' 篇'
    }
    hint(block, '下方小数字为计划篇数，点击日期查看任务')
  }
  private progress(ui: HTMLElement, rows: Row[]) {
    const block = box(ui, 'sf-block')
    block.createEl('strong', { text: '各领域掌握情况' })
    for (const a of new Set([...this.p.cfg.areas, ...rows.map((r) => r.area)])) {
      const items = rows.filter((r) => r.area === a),
        ready = items.filter((r) => r.level === grades[4]).length
      const list = this.p.book.learn.filter((e) => e.area === a),
        s = summary({ ...this.p.book, learn: list }, day())
      const line = box(block, 'sf-block')
      line.createSpan({ text: a + ' · 面试就绪 ' + ready + '/' + items.length })
      const bar = box(line, 'sf-track')
      for (const level of new Set([...levels, ...items.map((r) => r.level)])) {
        const count = items.filter((r) => r.level === level).length
        if (!count) continue
        const el = bar.createSpan()
        el.style.width = (100 * count) / items.length + '%'
        el.setAttribute('data-grade', String(grades.indexOf(level)))
        el.title = level + ' ' + count
      }
      if (items.length)
        hint(
          line,
          [...new Set(items.map((r) => r.level))]
            .map((l) => l + ' ' + items.filter((r) => r.level === l).length)
            .join(' · '),
        )
      hint(
        line,
        '今日 ' + s.today.length + ' · 本周 ' + s.week[0] + ' · 本月 ' + s.month[0] + ' 篇次',
      )
    }
  }
}
export class Options extends PluginSettingTab {
  constructor(
    app: App,
    private p: StudyFlow,
  ) {
    super(app, p)
  }
  display() {
    const el = this.containerEl,
      p = this.p
    el.empty()
    el.createEl('h2', { text: '秋招学习助手' })
    if (!p.ready) {
      hint(el, p.status)
      return
    }
    const c = structuredClone(p.cfg)
    for (const [key, label] of [
      ['auto', '自动记录学习'],
      ['schedule', '自动安排首次复习'],
      ['notify', '开启每日提醒'],
    ] as const)
      new Setting(el).setName(label).addToggle((t) =>
        t.setValue(c[key]).onChange((v) => {
          c[key] = v
        }),
      )
    const values: Record<string, string> = {}
    for (const [key, label] of Object.entries({
      time: '提醒时间（小时:分钟，留空为打开时）',
      first: '首次复习天数',
      intervals: '忘记、模糊、熟悉、掌握、面试就绪、连续就绪（天）',
      streak: '延长间隔所需连续就绪次数',
      areas: '知识目录',
      exclude: '排除目录',
      ignore: '排除标签',
      chars: '最少新增文字字符',
      code: '最少新增代码字符（至少三行）',
      delay: '检测等待秒数',
    })) {
      values[key] = String(c[key as keyof Settings])
      new Setting(el).setName(label).addText((t) =>
        t.setValue(values[key]).onChange((v) => {
          values[key] = v.trim()
        }),
      )
    }
    el.createEl('p', { text: '多个值用逗号分隔。保存后同步到其他电脑，已有排期不变。' })
    new Setting(el).addButton((b) =>
      b
        .setButtonText('保存设置')
        .setCta()
        .onClick(async () => {
          const split = (v: string) =>
            v
              .split(/[,，]/)
              .map((s) => s.trim().replace(/\/+$/, ''))
              .filter(Boolean)
          for (const k of ['areas', 'ignore', 'exclude'] as const) c[k] = split(values[k])
          for (const k of ['chars', 'code', 'delay', 'first', 'streak'] as const)
            c[k] = Number(values[k])
          c.intervals = split(values.intervals).map(Number)
          c.time = values.time
          if (
            !c.areas.length ||
            c.intervals.length !== 6 ||
            [...c.intervals, c.chars, c.code, c.delay, c.first, c.streak].some(
              (n) => !Number.isInteger(n) || n < 1 || n > 9999,
            ) ||
            (c.time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(c.time))
          ) {
            new Notice('请检查目录、正整数、六个间隔或时间格式（如 08:30）')
            return
          }
          await p.run(async () => {
            await p.saveData(c)
            await p.start(true)
            new Notice('设置已保存')
          })
        }),
    )
  }
}
