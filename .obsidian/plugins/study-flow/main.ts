import {
  Plugin,
  TFile,
  MarkdownView,
  Notice,
  parseYaml,
  getFrontMatterInfo,
  getAllTags,
  normalizePath,
} from 'obsidian'
import {
  area,
  body,
  added,
  meaningful,
  day,
  plus,
  defaults,
  identity,
  pick,
  same,
  ledger,
  state,
  score,
  reminder,
  reviewKeys,
  learningKeys,
  isLearn,
  valid,
  type Fields,
  type Entry,
  type Seed,
} from './src/core'
import { Board, Panel, Options, viewType } from './src/ui'
const folder = '学习管理/数据',
  eventDir = folder + '/events'
const pending = 'study-flow:pending',
  noticeDay = 'study-flow:notice'
export type Row = {
  file: TFile
  id: string
  area: string
  f: Fields
  priority: number
  level: string
} & ReturnType<typeof state>
type Draft = { base: string; text: string; timer: number; date: string; retry?: number }
const clean = (f: Fields) => pick(f)
const names = (v: unknown) =>
  Array.isArray(v) ? v.map(String) : typeof v === 'string' ? v.split(/[,\s]+/) : []
function fields(raw: string): Fields {
  const info = getFrontMatterInfo(raw)
  if (!info.exists && /^---\s*\r?\n/.test(raw)) throw Error('属性区未闭合')
  const f = info.exists ? parseYaml(info.frontmatter) || {} : {}
  if (typeof f !== 'object' || Array.isArray(f)) throw Error('属性格式无效')
  return f
}
export default class StudyFlow extends Plugin {
  cfg = defaults
  seed!: Seed
  events = new Map<string, Entry>()
  book = ledger({ version: 1, date: '', notes: [] }, [])
  rows = new Map<string, Row>()
  panels = new Set<Panel>()
  drafts = new Map<TFile, Draft>()
  private recent = new WeakMap<TFile, { before: string; time: number }>()
  private editing = new Map<TFile, number>()
  private tail: Promise<unknown> = Promise.resolve()
  private bar!: HTMLElement
  private date = day()
  ready = false
  private closed = false
  private error = ''
  private warned = new Set<string>()
  private files = new Set<string>()
  private seedText = ''
  private refreshTimer = 0
  private tick = 0
  private warn(message: string) {
    if (!this.warned.has(message)) {
      this.warned.add(message)
      new Notice('秋招学习助手 · ' + message, 9000)
    }
  }
  run(fn: () => Promise<void>) {
    const result = this.tail.then(async () => {
      if (!this.closed) await fn()
    })
    this.tail = result.catch((e) => {
      console.error('StudyFlow', e)
      new Notice('操作未完成 · ' + String(e.message || e), 8500)
    })
    return this.tail
  }
  async onload() {
    this.registerView(viewType, (leaf) => new Board(leaf, this))
    this.registerMarkdownCodeBlockProcessor('study-flow', (_, el, ctx) =>
      ctx.addChild(new Panel(el, this)),
    )
    this.addRibbonIcon('graduation-cap', '打开学习管理首页', () => this.open())
    this.addCommand({ id: 'home', name: '打开学习管理首页', callback: () => this.open() })
    this.addCommand({ id: 'due', name: '打开今日待复习', callback: () => this.open('今日待复习') })
    this.addCommand({
      id: 'record',
      name: '记为今日学习',
      editorCallback: (_, v) => {
        if (v.file) this.learn(v.file)
      },
    })
    this.addCommand({
      id: 'reload',
      name: '重新读取同步记录',
      callback: () => this.run(() => this.start(true)),
    })
    this.addSettingTab(new Options(this.app, this))
    this.bar = this.addStatusBarItem()
    this.bar.onclick = () => this.open('今日待复习')
    this.bar.textContent = '学习助手 · 正在加载'
    this.app.workspace.onLayoutReady(() => {
      if (this.closed) return
      const { vault, workspace, metadataCache } = this.app
      this.run(() => this.start(true))
      const capture = (ev: Event) => {
        if (!ev.isTrusted || !this.ready || !this.cfg.auto) return
        const v = workspace.getActiveViewOfType(MarkdownView)
        if (
          v?.file &&
          ev.target instanceof Element &&
          ev.target.closest('.cm-content') &&
          v.containerEl.contains(ev.target)
        )
          this.recent.set(v.file, { before: v.editor.getValue(), time: Date.now() })
      }
      this.registerDomEvent(document, 'beforeinput', capture, true)
      this.registerDomEvent(document, 'paste', capture, true)
      this.registerDomEvent(
        document,
        'keydown',
        (ev) => {
          if (ev.key === 'Enter' || ev.key === 'Tab') capture(ev)
        },
        true,
      )
      this.registerEvent(
        workspace.on('editor-change', (ed, v) => {
          const f = v.file
          if (!f) return
          const hit = this.recent.get(f)
          if (!hit || Date.now() - hit.time > 1500) return
          this.recent.delete(f)
          this.input(f, hit.before, ed.getValue())
        }),
      )
      this.registerEvent(
        workspace.on('file-open', (f) => {
          for (const file of this.drafts.keys()) if (file !== f) this.flush(file)
        }),
      )
      const change = (f: TFile) => {
        if (!this.ready) return
        const timer = this.editing.get(f)
        if (timer) window.clearTimeout(timer)
        this.editing.set(
          f,
          window.setTimeout(() => {
            this.editing.delete(f)
            this.run(async () => {
              await this.index(f)
              this.paint()
            })
          }, 650),
        )
      }
      this.registerEvent(
        metadataCache.on('changed', (f) => {
          if (f.extension === 'md') change(f)
        }),
      )
      for (const name of ['create', 'modify', 'delete'] as const) {
        const handle = (f: unknown) => {
          if (!(f instanceof TFile)) return
          if (f.path.startsWith(folder + '/')) {
            this.syncSoon()
            return
          }
          if (f.extension !== 'md') return
          if (name === 'delete') {
            this.rows.delete(f.path)
            this.cancel(f)
            this.paint()
          } else change(f)
        }
        this.registerEvent(
          name === 'create'
            ? vault.on('create', handle)
            : name === 'modify'
              ? vault.on('modify', handle)
              : vault.on('delete', handle),
        )
      }
      this.registerEvent(
        vault.on('rename', (f, old) => {
          if (f instanceof TFile && f.extension === 'md') this.run(() => this.move(f, old))
        }),
      )
      this.registerInterval(
        window.setInterval(
          () =>
            this.run(async () => {
              if (++this.tick % 5 === 0 || !this.ready) await this.start(false)
              if (this.date !== day()) {
                this.date = day()
                this.paint()
              }
              this.check()
            }),
          12000,
        ),
      )
    })
  }
  onunload() {
    this.closed = true
    window.clearTimeout(this.refreshTimer)
    for (const f of this.drafts.keys()) this.cancel(f)
    for (const t of this.editing.values()) window.clearTimeout(t)
  }
  async open(tab = '今日待复习') {
    const w = this.app.workspace,
      leaf = w.getLeavesOfType(viewType)[0] || w.getLeaf('tab')
    await leaf.setViewState({ type: viewType, active: true })
    await w.revealLeaf(leaf)
    if (leaf.view instanceof Board) leaf.view.panel?.select(tab)
  }
  private syncSoon() {
    window.clearTimeout(this.refreshTimer)
    this.refreshTimer = window.setTimeout(() => this.run(() => this.start(false)), 1600)
  }
  private rebuild() {
    this.book = ledger(this.seed, [...this.events.values()])
  }
  private async readRecords(force: boolean) {
    const a = this.app.vault.adapter
    const raw = await a.read(folder + '/初始排期.json')
    const seed = JSON.parse(raw) as Seed
    if (
      seed.version !== 1 ||
      !valid(seed.date) ||
      !seed.notes.every((n) => n.path.endsWith('.md') && valid(n.due))
    )
      throw Error('初始排期无效，请检查同步')
    const opts = { ...defaults, ...(await this.loadData()) }
    if (
      !Array.isArray(opts.intervals) ||
      opts.intervals.length !== 6 ||
      opts.intervals.some((n: number) => !Number.isInteger(n) || n < 1)
    )
      throw Error('间隔设置无效')
    let changed =
      force || raw !== this.seedText || JSON.stringify(opts) !== JSON.stringify(this.cfg)
    const paths: string[] = []
    if (await a.exists(eventDir)) {
      for (const sub of (await a.list(eventDir)).folders)
        if (/\/\d{4}-\d\d$/.test(sub))
          paths.push(...(await a.list(sub)).files.filter((p) => p.endsWith('.json')))
    }
    const next = new Map<string, Entry>()
    for (const path of paths) {
      const id = path.split('/').pop()!.slice(0, -5)
      const e: Entry = (!force && this.events.get(id)) || JSON.parse(await a.read(path))
      if (
        e.id !== id ||
        !valid(e.date) ||
        !e.note ||
        !e.path ||
        !e.before ||
        !e.after ||
        !Number.isFinite(e.at)
      )
        throw Error('事件损坏或同步冲突 ' + path)
      if (!this.files.has(path)) changed = true
      next.set(id, e)
    }
    if (paths.length !== this.files.size) changed = true
    this.files = new Set(paths)
    this.events = next
    this.seed = seed
    this.cfg = opts
    this.seedText = raw
    if (changed) this.rebuild()
    return changed
  }
  async start(force: boolean) {
    try {
      const changed = await this.readRecords(force)
      const op = this.app.loadLocalStorage(pending) as Entry | null
      if (op) await this.recover(op)
      if (changed || op || !this.ready) {
        this.rows.clear()
        let n = 0
        for (const f of this.app.vault.getMarkdownFiles()) {
          await this.index(f)
          if (++n % 25 === 0) await new Promise((r) => window.setTimeout(r, 0))
        }
        this.ready = true
        this.error = ''
        this.paint()
        this.check()
      }
    } catch (e) {
      this.ready = false
      this.error = '同步或恢复未完成 · ' + String((e as Error).message)
      this.warn(this.error)
      this.paint()
    }
  }
  get status() {
    return this.error || '正在读取本地学习记录…'
  }
  private async recover(op: Entry) {
    if (!this.events.has(op.id)) {
      const f = this.app.vault.getAbstractFileByPath(op.path)
      if (!(f instanceof TFile)) throw Error('待恢复笔记已移动，请恢复原路径 ' + op.path)
      const current = fields(await this.app.vault.read(f))
      if (same(current, op.after)) await this.append(op)
      else if (!same(current, op.before))
        throw Error('写入被中断，请核对笔记并恢复操作前或操作后的属性 ' + op.path)
    }
    this.app.saveLocalStorage(pending, null)
  }
  async index(file: TFile, source?: string) {
    const path = file.path
    const cache = this.app.metadataCache.getFileCache(file)
    const tags = cache ? (getAllTags(cache) || []).map((t) => t.replace(/^#/, '')) : []
    const zone = area(path, tags, this.cfg)
    if (!zone || this.app.vault.getAbstractFileByPath(path) !== file) {
      this.rows.delete(path)
      return
    }
    try {
      const raw = source ?? (await this.app.vault.cachedRead(file))
      if (!meaningful(raw)) {
        this.rows.delete(path)
        return
      }
      const f = fields(raw)
      if (!area(path, [...tags, ...names(f.tags)], this.cfg)) {
        this.rows.delete(path)
        return
      }
      const id = identity(this.book, path)
      const s = state(this.book, id, f)
      this.rows.set(path, {
        file,
        id,
        area: zone,
        f: clean(f),
        priority: Number(f.重要程度) || 3,
        level: String(f.掌握状态 || '学习中'),
        ...s,
      })
    } catch {
      this.rows.delete(path)
      this.warn('请检查 YAML 或文件状态 ' + path)
    }
  }
  private make(file: TFile, kind: Entry['kind'], date = day()): Entry {
    const r = this.rows.get(file.path)
    const id = identity(this.book, file.path)
    return {
      id: crypto.randomUUID(),
      note: id,
      path: file.path,
      area: r?.area || '',
      date,
      at: Math.max(Date.now(), (this.book.all.at(-1)?.at || 0) + 1),
      kind,
      before: r?.f || {},
      after: r?.f || {},
    }
  }
  private async append(e: Entry) {
    const dir = eventDir + '/' + e.date.slice(0, 7),
      a = this.app.vault.adapter
    if (!(await a.exists(dir))) await a.mkdir(dir)
    const path = normalizePath(dir + '/' + e.id + '.json')
    if (!(await a.exists(path))) await a.write(path, JSON.stringify(e, null, 2) + '\n')
    if (JSON.stringify(JSON.parse(await a.read(path))) !== JSON.stringify(e))
      throw Error('事件写入校验失败')
    this.events.set(e.id, e)
    this.files.add(path)
    this.rebuild()
  }
  async move(file: TFile, old: string) {
    if (!this.ready) return
    const id = this.book.ids.get(old)
    this.rows.delete(old)
    if (id && !this.book.ids.has(file.path)) {
      const e = this.make(file, '移动')
      e.note = id
      e.from = old
      await this.append(e)
    }
    await this.index(file)
    this.paint()
  }
  input(f: TFile, before: string, text: string) {
    if (!this.ready || !this.cfg.auto || body(text) === body(before)) return
    const old = this.drafts.get(f)
    if (old) window.clearTimeout(old.timer)
    const d = {
      base: old && old.date === day() && body(old.text) === body(before) ? old.base : before,
      text,
      date: day(),
      timer: window.setTimeout(() => this.flush(f), this.cfg.delay * 1000),
    }
    this.drafts.set(f, d)
  }
  private cancel(f: TFile) {
    window.clearTimeout(this.drafts.get(f)?.timer)
    this.drafts.delete(f)
  }
  flush(f: TFile) {
    const d = this.drafts.get(f)
    if (!d) return
    window.clearTimeout(d.timer)
    if (!added(d.base, d.text, this.cfg)) return
    this.cancel(f)
    this.learn(f, d)
  }
  private async current(file: TFile) {
    if (!this.ready) throw Error(this.status)
    const raw = await this.app.vault.read(file)
    await this.index(file, raw)
    const r = this.rows.get(file.path)
    if (!r) throw Error('仅支持范围内有实际内容的笔记')
    return { r, raw }
  }
  private async commit(r: Row, e: Entry) {
    if (this.app.loadLocalStorage(pending)) throw Error('还有待恢复的操作，请重新读取同步记录')
    this.app.saveLocalStorage(pending, e)
    try {
      if (!same(e.before, e.after))
        await this.app.fileManager.processFrontMatter(r.file, (f) => {
          if (!same(f, e.before)) throw Error('笔记属性已变更，请刷新后再试')
          for (const k of Object.keys(e.after))
            if (e.after[k] !== e.before[k]) {
              if (e.after[k] == null) delete f[k]
              else f[k] = e.after[k]
            }
        })
      await this.append(e)
      this.app.saveLocalStorage(pending, null)
      await this.index(r.file, await this.app.vault.read(r.file))
      this.paint()
    } catch (err) {
      this.syncSoon()
      throw err
    }
  }
  private toast(e: Entry, file: TFile) {
    const el = document.createDocumentFragment()
    el.createSpan({
      text:
        e.kind +
        ' · ' +
        file.basename +
        (e.kind === '完成复习' ? '，下次 ' + e.after.复习日期 : '') +
        ' ',
    })
    const b = el.createEl('button', { text: '撤销' })
    const n = new Notice(el, 7000)
    b.onclick = () => {
      n.hide()
      this.undo(file, e)
    }
  }
  learn(file: TFile, d?: Draft) {
    return this.run(async () => {
      if (d) {
        if (!this.cfg.auto || this.drafts.has(file)) return
        if (body(await this.app.vault.read(file)) !== body(d.text)) {
          const open = this.app.workspace
            .getLeavesOfType('markdown')
            .some(
              (l) =>
                l.view instanceof MarkdownView &&
                l.view.file === file &&
                body(l.view.editor.getValue()) === body(d.text),
            )
          if (open && (d.retry || 0) < 5) {
            d.retry = (d.retry || 0) + 1
            d.timer = window.setTimeout(() => this.flush(file), 900)
            this.drafts.set(file, d)
          }
          return
        }
      }
      if (d) {
        await this.index(file)
        if (!this.rows.has(file.path)) return
      }
      const { r } = await this.current(file),
        date = d?.date || day()
      if (r.problem) throw Error(r.problem + '，请在全部知识点中处理')
      if (this.book.learn.some((e) => e.note === r.id && e.date === date)) {
        if (!d) new Notice('今天已计入学习')
        return
      }
      const first =
        !this.book.plans.has(r.id) &&
        !r.last &&
        !r.tip &&
        !r.f.首次学习日期 &&
        !r.f.最近学习日期 &&
        !r.f.最近复习日期 &&
        (!d || !meaningful(d.base))
      const e = this.make(file, first ? '首次学习' : '继续学习', date)
      e.after = { ...r.f, 最近学习日期: date }
      if (first) e.after.首次学习日期 = date
      if (!r.due && this.cfg.schedule && !r.tip) e.after.复习日期 = plus(date, this.cfg.first)
      await this.commit(r, e)
      this.toast(e, file)
    })
  }
  rate(row: Row, i: number) {
    return this.run(async () => {
      const { r } = await this.current(row.file)
      if (r.problem || r.tip?.id !== row.tip?.id || !r.due || r.due > day() || r.due !== row.due) {
        new Notice('计划已更新或需核对，请刷新')
        return
      }
      const e = this.make(r.file, '完成复习')
      Object.assign(e, score(r.f, i, day(), r.tip?.streak || 0, this.cfg), {
        parent: r.tip?.id || '初始',
      })
      await this.commit(r, e)
      this.toast(e, r.file)
    })
  }
  undo(file: TFile, target: Entry) {
    return this.run(async () => {
      const { r } = await this.current(file)
      const learning = isLearn(target)
      if (r.problem || (learning ? r.last : r.tip)?.id !== target.id)
        throw Error('只能撤销最近且无冲突的记录')
      const e = this.make(file, '撤销')
      const group = learning
        ? (this.book.history.get(r.id) || []).filter((a) => isLearn(a) && a.date === target.date)
        : [target]
      e.targets = group.map((a) => a.id)
      e.after = { ...r.f, ...pick(group[0].before, learning ? learningKeys : reviewKeys) }
      if (learning && !r.tip && !r.f.最近复习日期 && target.after.复习日期 === r.f.复习日期)
        e.after.复习日期 = group[0].before.复习日期
      await this.commit(r, e)
      new Notice('已撤销 · ' + file.basename)
    })
  }
  reconcile(file: TFile, use?: Entry) {
    return this.run(async () => {
      const { r } = await this.current(file)
      if (r.problem === '日期无效') throw Error('请先在笔记中修复复习日期')
      const e = this.make(file, r.problem ? '校准' : '排期')
      e.after = { ...r.f }
      if (!r.problem) e.after.复习日期 = plus(day(), this.cfg.first)
      else {
        if (use) Object.assign(e.after, pick(use.after, reviewKeys))
        else if (!e.after.复习日期 && r.initial) e.after.复习日期 = r.initial.after.复习日期
        if (r.last) Object.assign(e.after, pick(r.last.after, learningKeys))
        e.targets = r.forks.filter((f) => f.id !== use?.id).map((f) => f.id)
        e.streak = use?.streak || 0
      }
      await this.commit(r, e)
      new Notice('已更新 · ' + file.basename)
    })
  }
  paint() {
    if (this.closed) return
    const n = this.waiting()
    this.bar.textContent = this.ready ? '待复习 ' + n : '学习助手 · 待检查'
    for (const p of this.panels) p.render()
  }
  waiting() {
    return [...this.rows.values()].filter((r) => r.due && r.due <= day()).length
  }
  check() {
    if (!this.ready) return
    const now = new Date(),
      n = this.waiting()
    if (
      !reminder(
        day(now),
        now.toTimeString().slice(0, 5),
        this.app.loadLocalStorage(noticeDay),
        n,
        this.cfg,
      )
    )
      return
    const box = document.createDocumentFragment()
    box.createSpan({ text: '今天还有 ' + n + ' 篇待复习（含逾期） ' })
    const b = box.createEl('button', { text: '开始复习' })
    const notice = new Notice(box, 14000)
    b.onclick = () => {
      notice.hide()
      this.open()
    }
    this.app.saveLocalStorage(noticeDay, day())
  }
}
