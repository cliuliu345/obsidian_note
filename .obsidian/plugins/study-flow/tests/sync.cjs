const test = require('node:test'),
  assert = require('node:assert/strict')
const fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os'),
  yaml = require('yaml')
const { execFileSync } = require('node:child_process')
const { JSDOM } = require('jsdom')
const dom = new JSDOM('<body></body>')
global.document = dom.window.document
for (const proto of [dom.window.DocumentFragment.prototype, dom.window.HTMLElement.prototype]) {
  proto.createEl = function (name, opt = {}) {
    const el = document.createElement(name)
    el.textContent = opt.text || ''
    this.appendChild(el)
    return el
  }
  proto.createSpan = function (opt) {
    return this.createEl('span', opt)
  }
}
const notices = []
class TFile {
  constructor(file) {
    this.path = file
    this.extension = 'md'
    this.basename = path.basename(file, '.md')
  }
}
function parse(s) {
  const m = s.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/)
  return { exists: !!m, frontmatter: m?.[1], content: s.slice(m?.[0].length || 0) }
}
const api = {
  TFile,
  getFrontMatterInfo: parse,
  parseYaml: yaml.parse,
  getAllTags: () => [],
  normalizePath: (s) => s,
  Plugin: class {},
  ItemView: class {},
  MarkdownRenderChild: class {},
  PluginSettingTab: class {},
  Notice: class {
    constructor(s) {
      notices.push(s)
    }
  },
}
const mod = { exports: {} }
new Function('require', 'module', 'exports', fs.readFileSync('main.js', 'utf8'))(
  (s) => (s === 'obsidian' ? api : require(s)),
  mod,
  mod.exports,
)
const Plugin = mod.exports.default
const local = new Map()
function device(dir) {
  const at = (f) => path.join(dir, f),
    read = (f) => fs.readFileSync(at(f), 'utf8'),
    write = (f, s) => fs.writeFileSync(at(f), s)
  const files = new Map(fs.readdirSync(at('C++')).map((s) => ['C++/' + s, new TFile('C++/' + s)]))
  const adapter = {
    read,
    write,
    mkdir: (d) => fs.mkdirSync(at(d), { recursive: true }),
    exists: (f) => fs.existsSync(at(f)),
    list: (d) => {
      const list = { folders: [], files: [] }
      for (const item of fs.readdirSync(at(d), { withFileTypes: true }))
        list[item.isDirectory() ? 'folders' : 'files'].push(d + '/' + item.name)
      return list
    },
  }
  const p = new Plugin()
  p.app = {
    vault: {
      adapter,
      getMarkdownFiles: () => [...files.values()],
      getAbstractFileByPath: (s) => files.get(s),
      read: (f) => read(f.path),
      cachedRead: (f) => read(f.path),
    },
    metadataCache: { getFileCache: () => null },
    fileManager: {
      processFrontMatter: async (f, fn) => {
        const parsed = parse(read(f.path)),
          obj = yaml.parse(parsed.frontmatter || '') || {}
        fn(obj)
        write(f.path, '---\n' + yaml.stringify(obj) + '---\n' + parsed.content)
      },
    },
    loadLocalStorage: (k) => local.get(dir + k),
    saveLocalStorage: (k, v) => local.set(dir + k, v),
  }
  p.bar = {}
  p.loadData = () => JSON.parse(read('.obsidian/plugins/study-flow/data.json'))
  return { p, files, read, write }
}
function git(cwd, ...args) {
  return execFileSync(
    'git',
    [
      '-c',
      'user.name=StudyFlowTest',
      '-c',
      'user.email=test@localhost',
      '-c',
      'commit.gpgsign=false',
      '-c',
      'core.autocrlf=false',
      ...args,
    ],
    { cwd, stdio: 'pipe' },
  )
}
function push(d) {
  git(d, 'add', '.')
  git(d, 'commit', '-m', 'fixture')
  git(d, 'push', 'origin', 'HEAD')
}
test('隔离 Git 双工作区交替学习、评分、重启、移动、撤销与中断恢复', async (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'study-flow-sync-'))
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }))
  const a = path.join(tmp, 'a'),
    b = path.join(tmp, 'b'),
    remote = path.join(tmp, 'shared.git')
  git(tmp, 'init', '--bare', remote)
  git(tmp, 'clone', remote, a)
  for (const d of ['学习管理/数据', 'C++', '.obsidian/plugins/study-flow'])
    fs.mkdirSync(path.join(a, d), { recursive: true })
  const file = 'C++/旧笔记.md',
    newFile = 'C++/新知识.md',
    src = '正文内容 [[双链]] ![[图片.png]] $x$ \n\x60\x60\x60c\nint x;\n\x60\x60\x60'
  const put = (f, s) => fs.writeFileSync(path.join(a, f), s)
  for (const name of ['main.js', 'styles.css', 'manifest.json'])
    fs.copyFileSync(name, path.join(a, '.obsidian/plugins/study-flow', name))
  put('.obsidian/plugins/study-flow/data.json', '{"delay":6}')
  put(file, '---\ntags: [八股]\n首次学习日期: 2020-01-01\n复习日期: 2020-01-02\n---\n' + src)
  put(newFile, src)
  put(
    '学习管理/数据/初始排期.json',
    JSON.stringify({ version: 1, date: '2020-01-01', notes: [{ path: file, due: '2020-01-02' }] }),
  )
  push(a)
  let A = device(a)
  await A.p.start(true)
  assert.equal(A.p.waiting(), 1)
  await A.p.learn(A.files.get(file))
  await A.p.learn(A.files.get(newFile))
  assert.equal(A.p.book.learn.length, 2)
  assert.equal(A.p.rows.get(file).f.首次学习日期, '2020-01-01')
  assert.equal(A.p.rows.get(file).due, '2020-01-02')
  assert.equal(A.p.book.learn[0].kind, '继续学习')
  assert.equal(A.p.book.learn[1].kind, '首次学习')
  push(a)
  git(tmp, 'clone', remote, b)
  let B = device(b)
  await B.p.start(true)
  await B.p.start(true)
  assert.equal(B.p.cfg.delay, 6)
  assert.equal(B.p.events.size, 2)
  assert.equal(B.p.book.plans.size, 1)
  assert.equal(git(b, 'status', '--porcelain').length, 0)
  await B.p.learn(B.files.get(file))
  assert.equal(B.p.events.size, 2)
  const stale = B.p.rows.get(file)
  await Promise.all([B.p.rate(stale, 3), B.p.rate(stale, 3)])
  assert.equal(B.p.book.review.length, 1)
  assert.equal(B.p.waiting(), 0)
  assert.equal(parse(B.read(file)).content, src)
  push(b)
  git(a, 'pull', '--ff-only')
  await A.p.start(false)
  assert.equal(A.p.book.learn.length, 2)
  assert.equal(A.p.waiting(), 0)
  const review = A.p.rows.get(file).tip
  await A.p.undo(A.files.get(file), review)
  assert.equal(A.p.waiting(), 1)
  assert.equal(A.p.rows.get(file).due, '2020-01-02')
  const f = A.files.get(file),
    moved = 'C++/移动.md'
  fs.renameSync(path.join(a, file), path.join(a, moved))
  A.files.delete(file)
  f.path = moved
  A.files.set(moved, f)
  await A.p.move(f, file)
  push(a)
  git(b, 'pull', '--ff-only')
  B = device(b)
  await B.p.start(true)
  assert.equal(B.p.rows.get(moved).id, file)
  await B.p.undo(B.files.get(moved), B.p.rows.get(moved).last)
  assert.equal(B.p.book.learn.length, 1)
  const latest = B.p.book.all.at(-1)
  fs.unlinkSync(path.join(b, '学习管理/数据/events', latest.date.slice(0, 7), latest.id + '.json'))
  B.p.app.saveLocalStorage('study-flow:pending', latest)
  const restarted = device(b)
  await restarted.p.start(true)
  assert.ok(restarted.p.ready)
  assert.equal(restarted.p.book.learn.length, 1)
  assert.equal(restarted.p.app.loadLocalStorage('study-flow:pending'), null)
  assert.equal(parse(restarted.read(moved)).content, src)
})
