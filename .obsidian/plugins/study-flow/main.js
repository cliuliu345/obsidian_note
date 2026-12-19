"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// main.ts
var main_exports = {};
__export(main_exports, {
  default: () => StudyFlow
});
module.exports = __toCommonJS(main_exports);
var import_obsidian2 = require("obsidian");

// src/core.ts
var grades = ["\u5FD8\u8BB0", "\u6A21\u7CCA", "\u719F\u6089", "\u638C\u63E1", "\u9762\u8BD5\u5C31\u7EEA"];
var defaults = {
  areas: ["C++", "C\u8BED\u8A00", "linux", "\u64CD\u4F5C\u7CFB\u7EDF", "\u8BA1\u7B97\u673A\u7F51\u7EDC", "RTOS", "\u6570\u636E\u7ED3\u6784\u4E0E\u7B97\u6CD5"],
  exclude: ["\u6A21\u677F", "\u9644\u4EF6", "\u5B66\u4E60\u7BA1\u7406", "copilot", "\u4E00\u4E9B\u788E\u788E\u5FF5", "\u6742\u4E03\u6742\u516B"],
  ignore: ["\u4E0D\u7EDF\u8BA1", "\u5BFC\u822A", "MOC"],
  auto: true,
  schedule: true,
  notify: true,
  time: "",
  chars: 30,
  code: 40,
  delay: 8,
  intervals: [1, 3, 7, 14, 30, 60],
  streak: 2,
  first: 1
};
var day = (d = /* @__PURE__ */ new Date()) => [
  d.getFullYear(),
  String(d.getMonth() + 1).padStart(2, "0"),
  String(d.getDate()).padStart(2, "0")
].join("-");
function plus(s, n) {
  const d = /* @__PURE__ */ new Date(s + "T12:00:00");
  d.setDate(d.getDate() + n);
  return day(d);
}
var valid = (s) => typeof s === "string" && /^\d{4}-\d\d-\d\d$/.test(s) && plus(s, 0) === s;
var distance = (a, b) => (Date.parse(a) - Date.parse(b)) / 864e5;
function area(path, tags, cfg) {
  const parts = path.split("/"), name = parts.pop().replace(/\.md$/i, "");
  const inDir = (d) => path.toLowerCase().startsWith(d.toLowerCase() + "/");
  if (!path.endsWith(".md") || parts.some((s) => s.startsWith(".")) || cfg.exclude.some(inDir) || inDir("\u5B66\u4E60\u7BA1\u7406") || /^(首页|导航页?|目录|索引|index|readme|moc|知识点模板)$|(?:导航页?|目录|MOC)$/i.test(name) || cfg.ignore.some((t) => tags.includes(t)))
    return "";
  return cfg.areas.find(inDir) || (tags.includes("\u77E5\u8BC6\u70B9") ? "\u5176\u4ED6" : "");
}
function body(raw) {
  return raw.replace(/^\uFEFF?---[ \t]*\r?\n[\s\S]*?\r?\n---[ \t]*(?:\r?\n|$)/, "").replace(/\r/g, "").trim();
}
function units(raw) {
  const text = [], code = [];
  let fence = "";
  for (const line of body(raw).replace(/%%[\s\S]*?%%|<!--[\s\S]*?-->/g, "").split("\n")) {
    const l = line.trim();
    if (/^(?:```|~~~)/.test(l)) {
      fence = fence ? "" : l.slice(0, 3);
      continue;
    }
    if (fence) {
      const c = l.replace(/\s/g, "");
      if (c) code.push(c);
      continue;
    }
    if (/^#{1,6}\s/.test(l)) continue;
    const s = l.replace(
      /!?\[\[.*?\]\]|!?\[.*?\]\(.*?\)|https?:\/\/\S+|\{\{.*?\}\}|(?:^|\s)#[\p{L}\d/_-]+/gu,
      ""
    ).replace(/[^\p{L}\p{N}]/gu, "");
    if (s) text.push(s);
  }
  return { text, code };
}
function meaningful(raw) {
  const u = units(raw);
  return u.text.join("").length >= 4 || u.code.join("").length >= 6;
}
function delta(a, b) {
  const counts = /* @__PURE__ */ new Map();
  for (const s of a.join("")) counts.set(s, (counts.get(s) || 0) + 1);
  let chars = 0, lines = 0;
  for (const l of b) {
    let extra = 0;
    for (const s of l) {
      const n = counts.get(s) || 0;
      if (n) counts.set(s, n - 1);
      else extra++;
    }
    chars += extra;
    if (extra > 0) lines++;
  }
  return { chars, lines };
}
function added(a, b, c) {
  const x = units(a), y = units(b), code = delta(x.code, y.code);
  return delta(x.text, y.text).chars >= c.chars || code.lines >= 3 && code.chars >= c.code;
}
var reviewKeys = ["\u638C\u63E1\u72B6\u6001", "\u6700\u8FD1\u590D\u4E60\u65E5\u671F", "\u590D\u4E60\u65E5\u671F", "\u590D\u4E60\u6B21\u6570", "\u590D\u4E60\u95F4\u9694"];
var learningKeys = ["\u9996\u6B21\u5B66\u4E60\u65E5\u671F", "\u6700\u8FD1\u5B66\u4E60\u65E5\u671F"];
var keys = [...reviewKeys, ...learningKeys];
function pick(f, names2 = keys) {
  return Object.fromEntries(names2.map((k) => [k, f[k] ?? null]));
}
var same = (a, b, names2 = keys) => names2.every((k) => (a[k] ?? null) === (b[k] ?? null));
var isLearn = (e) => e.kind === "\u9996\u6B21\u5B66\u4E60" || e.kind === "\u7EE7\u7EED\u5B66\u4E60";
var byTime = (a, b) => a.at - b.at || a.id.localeCompare(b.id);
function ledger(seed, input) {
  const all = [...new Map(input.map((e) => [e.id, e])).values()].sort(byTime);
  const ids = new Map(seed.notes.map((n) => [n.path, n.path])), plans = new Map(seed.notes.map((n) => [n.path, n.due]));
  const removed = new Set(all.flatMap((e) => e.targets || []));
  const history = /* @__PURE__ */ new Map(), learn = /* @__PURE__ */ new Map(), review = [];
  const moves = /* @__PURE__ */ new Map();
  for (const e of all) {
    if (e.kind === "\u79FB\u52A8" && e.from) {
      if (ids.get(e.from) === e.note) ids.delete(e.from);
      moves.set(e.note, e.path);
      ids.set(e.path, e.note);
    } else if (!moves.has(e.note)) ids.set(e.path, e.note);
    if (removed.has(e.id) || e.kind === "\u79FB\u52A8" || e.kind === "\u64A4\u9500") continue;
    const list = history.get(e.note) || [];
    list.push(e);
    history.set(e.note, list);
    if (isLearn(e)) {
      const k = e.date + "|" + e.note;
      if (!learn.has(k) || e.kind === "\u9996\u6B21\u5B66\u4E60") learn.set(k, e);
    }
    if (e.kind === "\u5B8C\u6210\u590D\u4E60") review.push(e);
  }
  return { ids, plans, history, learn: [...learn.values()], review, all, moves };
}
function identity(book, path) {
  const known = book.ids.get(path);
  if (known) return known;
  let id = path;
  while (book.moves.has(id)) id += ":\u65B0";
  return id;
}
function state(book, id, f) {
  const list = book.history.get(id) || [];
  const scores = list.filter((e) => ["\u5B8C\u6210\u590D\u4E60", "\u6821\u51C6", "\u6392\u671F"].includes(e.kind));
  const tip = scores.at(-1), last = list.filter(isLearn).at(-1);
  const base = book.plans.get(id) || "";
  const initial = list.find((e) => isLearn(e) && !e.before.\u590D\u4E60\u65E5\u671F && e.after.\u590D\u4E60\u65E5\u671F);
  const due = String(f.\u590D\u4E60\u65E5\u671F || (tip ? tip.after.\u590D\u4E60\u65E5\u671F : initial?.after.\u590D\u4E60\u65E5\u671F) || base);
  const forks = scores.filter(
    (e) => e.kind === "\u5B8C\u6210\u590D\u4E60" && scores.some((b) => b !== e && b.kind === "\u5B8C\u6210\u590D\u4E60" && b.parent === e.parent)
  );
  const out = !!tip && !same(f, tip.after, reviewKeys);
  const mismatch = !!last && !same(f, last.after, learningKeys);
  const invalid = !!due && !valid(due);
  return {
    due: invalid ? "" : due,
    tip,
    last,
    forks,
    initial,
    problem: invalid ? "\u65E5\u671F\u65E0\u6548" : forks.length ? "\u8BC4\u5206\u51B2\u7A81" : out || mismatch || !tip && initial && !f.\u590D\u4E60\u65E5\u671F ? "\u5C5E\u6027\u5F85\u6838\u5BF9" : ""
  };
}
function score(f, choice, today, previous, c) {
  if (!grades[choice]) throw Error("\u8BC4\u5206\u65E0\u6548");
  const streak = choice === 4 ? previous + 1 : 0, days = c.intervals[choice === 4 && streak >= c.streak ? 5 : choice];
  return {
    streak,
    after: {
      ...f,
      \u638C\u63E1\u72B6\u6001: grades[choice],
      \u6700\u8FD1\u590D\u4E60\u65E5\u671F: today,
      \u590D\u4E60\u65E5\u671F: plus(today, days),
      \u590D\u4E60\u6B21\u6570: (Number(f.\u590D\u4E60\u6B21\u6570) || 0) + 1,
      \u590D\u4E60\u95F4\u9694: days
    }
  };
}
function reminder(date, clock, last, n, c) {
  return c.notify && n > 0 && last !== date && (!c.time || clock >= c.time);
}
function summary(book, date) {
  const week = plus(date, -(((/* @__PURE__ */ new Date(date + "T12:00:00")).getDay() + 6) % 7));
  const range = (start) => {
    const a = book.learn.filter((e) => e.date >= start && e.date <= date);
    return [a.length, new Set(a.map((e) => e.note)).size];
  };
  const today = book.learn.filter((e) => e.date === date);
  return {
    today,
    first: today.filter((e) => e.kind === "\u9996\u6B21\u5B66\u4E60").length,
    done: new Set(book.review.filter((e) => e.date === date).map((e) => e.note)).size,
    week: range(week),
    month: range(date.slice(0, 8) + "01")
  };
}

// src/ui.ts
var import_obsidian = require("obsidian");
var viewType = "study-flow-home";
var tabs = ["\u4ECA\u65E5\u5F85\u590D\u4E60", "\u4ECA\u65E5\u5B66\u4E60", "\u903E\u671F\u590D\u4E60", "\u5168\u90E8\u77E5\u8BC6\u70B9", "\u590D\u4E60\u65E5\u5386", "\u5B66\u4E60\u7EDF\u8BA1"];
var levels = ["\u5B66\u4E60\u4E2D", ...grades];
var button = (el, label, action, active = false) => {
  const b = el.createEl("button", { text: label, cls: active ? "sf-active" : "" });
  b.onclick = (ev) => {
    ev.preventDefault();
    action();
  };
  return b;
};
var box = (el, cls = "sf-row") => el.createDiv({ cls });
var hint = (el, text) => el.createSpan({ text, cls: "sf-muted" });
function dropdown(el, items, v, change) {
  const s = el.createEl("select");
  s.setAttribute("aria-label", items[0]);
  for (const i of items) s.createEl("option", { value: i, text: i });
  s.value = v;
  s.onchange = () => change(s.value);
}
var Board = class extends import_obsidian.ItemView {
  constructor(leaf, p) {
    super(leaf);
    this.p = p;
  }
  panel;
  getViewType() {
    return viewType;
  }
  getDisplayText() {
    return "\u79CB\u62DB\u5B66\u4E60\u7BA1\u7406";
  }
  getIcon() {
    return "graduation-cap";
  }
  async onOpen() {
    this.panel = new Panel(this.contentEl, this.p);
    this.addChild(this.panel);
  }
  async onClose() {
    if (this.panel) this.removeChild(this.panel);
  }
};
var Panel = class extends import_obsidian.MarkdownRenderChild {
  constructor(el, p) {
    super(el);
    this.p = p;
  }
  tab = tabs[0];
  range = 7;
  date = day();
  query = "";
  zone = "\u5168\u90E8\u9886\u57DF";
  level = "\u5168\u90E8\u72B6\u6001";
  priority = "\u5168\u90E8\u91CD\u8981\u7A0B\u5EA6";
  sort = "\u5230\u671F\u4F18\u5148";
  history = "";
  list;
  onload() {
    this.p.panels.add(this);
    this.render();
  }
  onunload() {
    this.p.panels.delete(this);
  }
  select(tab) {
    this.tab = tab;
    this.history = "";
    this.render();
  }
  render() {
    const p = this.p, root = this.containerEl;
    root.empty();
    const ui = box(root, "sf"), today = day();
    const head = box(ui, "sf-row sf-header");
    head.createEl("strong", { text: "\u79CB\u62DB  /  \u5B66\u4E60\u7BA1\u7406" });
    hint(head, today);
    if (!p.ready) {
      hint(ui, p.status);
      button(ui, "\u91CD\u65B0\u8BFB\u53D6", () => p.run(() => p.start(true)));
      return;
    }
    const rows = [...p.rows.values()], s = summary(p.book, today);
    const due = rows.filter((r) => r.due && r.due <= today);
    const cards = box(ui, "sf-cards");
    for (const [name, n, tab] of [
      ["\u9996\u6B21\u5B66\u4E60", s.first, 1],
      ["\u7EE7\u7EED\u5B66\u4E60", s.today.length - s.first, 1],
      ["\u4ECA\u65E5\u5B66\u4E60", s.today.length, 1],
      ["\u4ECA\u65E5\u5F85\u590D\u4E60", due.length, 0],
      ["\u4ECA\u65E5\u5DF2\u590D\u4E60", s.done, 5],
      ["\u903E\u671F\u672A\u590D\u4E60", due.filter((r) => r.due < today).length, 2],
      ["\u77E5\u8BC6\u70B9\u603B\u6570", rows.length, 3],
      ["\u9762\u8BD5\u5C31\u7EEA", rows.filter((r) => r.level === grades[4]).length, 3]
    ]) {
      const b = button(cards, "", () => {
        this.zone = "\u5168\u90E8\u9886\u57DF";
        this.priority = "\u5168\u90E8\u91CD\u8981\u7A0B\u5EA6";
        this.level = name === "\u9762\u8BD5\u5C31\u7EEA" ? grades[4] : "\u5168\u90E8\u72B6\u6001";
        this.query = "";
        this.select(tabs[tab]);
      });
      b.createSpan({ text: name });
      b.createEl("strong", { text: String(n) });
    }
    const count = rows.filter((r) => r.problem).length;
    if (count)
      button(ui, count + " \u7BC7\u9700\u6838\u5BF9 \xB7 \u67E5\u770B\u5168\u90E8", () => {
        this.query = "";
        this.zone = "\u5168\u90E8\u9886\u57DF";
        this.priority = "\u5168\u90E8\u91CD\u8981\u7A0B\u5EA6";
        this.level = "\u5168\u90E8\u72B6\u6001";
        this.sort = "\u5230\u671F\u4F18\u5148";
        this.select(tabs[3]);
      });
    const nav = box(ui, "sf-row sf-nav");
    for (const tab of tabs) button(nav, tab, () => this.select(tab), tab === this.tab);
    if (this.tab === tabs[4]) this.calendar(ui, rows);
    if (this.tab === tabs[5]) {
      ui.createEl("strong", {
        text: "\u672C\u5468 " + s.week[0] + " \u7BC7\u6B21 / " + s.week[1] + " \u7BC7 \xB7 \u672C\u6708 " + s.month[0] + " \u7BC7\u6B21 / " + s.month[1] + " \u7BC7"
      });
      this.trend(ui);
      this.progress(ui, rows);
      const future = box(ui, "sf-block");
      future.createEl("strong", { text: "\u672A\u6765\u590D\u4E60\u8BA1\u5212" });
      for (const n of [7, 30])
        hint(
          future,
          "\u672A\u6765 " + n + " \u5929\u5171 " + rows.filter((r) => r.due > today && r.due <= plus(today, n)).length + " \u7BC7"
        );
      const hist = box(ui, "sf-block");
      hist.createEl("strong", { text: "\u4ECA\u65E5\u5DF2\u590D\u4E60" });
      for (const e of p.book.review.filter((e2) => e2.date === today)) {
        const r = rows.find((x) => x.id === e.note);
        if (r) button(hist, r.file.basename + " \xB7 " + e.after.\u638C\u63E1\u72B6\u6001, () => this.go(r));
        else hint(hist, e.path);
      }
      return;
    }
    const tools = box(ui);
    const q = tools.createEl("input", { type: "search", placeholder: "\u641C\u7D22\u77E5\u8BC6\u70B9\u6216\u8DEF\u5F84\u2026" });
    q.value = this.query;
    q.oninput = () => {
      this.query = q.value;
      this.draw();
    };
    dropdown(
      tools,
      ["\u5168\u90E8\u9886\u57DF", .../* @__PURE__ */ new Set([...p.cfg.areas, ...rows.map((r) => r.area)])],
      this.zone,
      (v) => {
        this.zone = v;
        this.draw();
      }
    );
    dropdown(
      tools,
      ["\u5168\u90E8\u72B6\u6001", .../* @__PURE__ */ new Set([...levels, ...rows.map((r) => r.level)])],
      this.level,
      (v) => {
        this.level = v;
        this.draw();
      }
    );
    dropdown(
      tools,
      [
        "\u5168\u90E8\u91CD\u8981\u7A0B\u5EA6",
        .../* @__PURE__ */ new Set(["5", "4", "3", "2", "1", ...rows.map((r) => String(r.priority))])
      ],
      this.priority,
      (v) => {
        this.priority = v;
        this.draw();
      }
    );
    dropdown(
      tools,
      ["\u5230\u671F\u4F18\u5148", "\u9886\u57DF\u6392\u5E8F", "\u638C\u63E1\u7A0B\u5EA6", "\u91CD\u8981\u4F18\u5148", "\u540D\u79F0\u6392\u5E8F"],
      this.sort,
      (v) => {
        this.sort = v;
        this.draw();
      }
    );
    this.list = box(ui, "sf-list");
    this.draw();
    if (this.tab === tabs[0]) {
      this.trend(ui);
      this.calendar(ui, rows);
      this.progress(ui, rows);
    }
  }
  go(r) {
    return this.p.app.workspace.getLeaf("tab").openFile(r.file);
  }
  draw() {
    const p = this.p, today = day(), list = this.list;
    list.empty();
    const learned = new Map(summary(p.book, today).today.map((e) => [e.note, e]));
    const rows = [...p.rows.values()].filter((r) => {
      const match = [
        !!r.due && r.due <= today,
        learned.has(r.id),
        !!r.due && r.due < today,
        true,
        r.due === this.date
      ][tabs.indexOf(this.tab)];
      return match && r.file.path.toLowerCase().includes(this.query.toLowerCase()) && (this.zone === "\u5168\u90E8\u9886\u57DF" || r.area === this.zone) && (this.level === "\u5168\u90E8\u72B6\u6001" || r.level === this.level) && (this.priority === "\u5168\u90E8\u91CD\u8981\u7A0B\u5EA6" || String(r.priority) === this.priority);
    });
    rows.sort((a, b) => {
      const diff = this.sort === "\u9886\u57DF\u6392\u5E8F" ? a.area.localeCompare(b.area, "zh") : this.sort === "\u638C\u63E1\u7A0B\u5EA6" ? levels.indexOf(a.level) - levels.indexOf(b.level) : this.sort === "\u91CD\u8981\u4F18\u5148" ? b.priority - a.priority : this.sort === "\u540D\u79F0\u6392\u5E8F" ? 0 : Number(!!b.problem) - Number(!!a.problem) || (a.due || "9999").localeCompare(b.due || "9999") || b.priority - a.priority;
      return diff || a.file.basename.localeCompare(b.file.basename, "zh");
    });
    hint(
      list,
      (this.tab === tabs[0] ? "\u542B\u903E\u671F \xB7 " : this.tab === tabs[4] ? this.date + " \xB7 " : "") + "\u5171 " + rows.length + " \u7BC7"
    );
    if (!rows.length) hint(list, "\u5F53\u524D\u6761\u4EF6\u4E0B\u6CA1\u6709\u77E5\u8BC6\u70B9");
    for (const r of rows) {
      const card = box(list, "sf-note"), line = box(card);
      button(line, r.file.basename, () => this.go(r)).addClass("sf-link");
      const overdue = r.due && r.due < today;
      line.createSpan({
        text: overdue ? "\u903E\u671F " + distance(today, r.due) + " \u5929" : r.due || "\u672A\u6392\u671F",
        cls: overdue ? "sf-late" : "sf-muted"
      });
      const le = learned.get(r.id);
      hint(card, [r.area, r.level, "\u91CD\u8981\u7A0B\u5EA6 " + r.priority, le?.kind].filter(Boolean).join(" \xB7 "));
      const actions = box(card);
      if (r.problem) {
        actions.createSpan({ text: r.problem, cls: "sf-late" });
        if (r.problem !== "\u65E5\u671F\u65E0\u6548") {
          if (!r.forks.length)
            button(actions, "\u7528\u7B14\u8BB0\u590D\u4E60\u5C5E\u6027\u5E76\u6062\u590D\u5B66\u4E60\u65E5\u671F", () => p.reconcile(r.file));
          for (const e of r.forks.length ? r.forks : r.tip ? [r.tip] : [])
            button(
              actions,
              "\u91C7\u7528\u8BB0\u5F55 \xB7 " + e.after.\u638C\u63E1\u72B6\u6001 + " " + e.after.\u590D\u4E60\u65E5\u671F,
              () => p.reconcile(r.file, e)
            );
        }
      } else {
        if (r.due && r.due <= today)
          grades.forEach(
            (g, i) => button(actions, g, () => p.rate(r, i)).setAttribute("data-grade", String(i))
          );
        if (!r.due) button(actions, "\u5B89\u6392\u590D\u4E60", () => p.reconcile(r.file));
        if (!le) button(actions, "\u8865\u8BB0\u5B66\u4E60", () => p.learn(r.file));
        else if (r.last) button(actions, "\u64A4\u9500\u5B66\u4E60", () => p.undo(r.file, r.last));
      }
      button(actions, this.history === r.id ? "\u6536\u8D77" : "\u5386\u53F2", () => {
        this.history = this.history === r.id ? "" : r.id;
        this.draw();
      });
      if (this.history === r.id) {
        const h = box(card, "sf-block");
        if (!r.problem && r.tip?.kind === "\u5B8C\u6210\u590D\u4E60")
          button(h, "\u64A4\u9500\u6700\u8FD1\u8BC4\u5206", () => p.undo(r.file, r.tip));
        if (!r.problem && !le && r.last) button(h, "\u64A4\u9500\u6700\u8FD1\u5B66\u4E60", () => p.undo(r.file, r.last));
        const records = p.book.all.filter((e) => e.note === r.id).reverse();
        if (p.book.plans.has(r.id)) hint(h, "\u521D\u59CB\u6392\u671F " + p.book.plans.get(r.id));
        if (!records.length) hint(h, "\u8FD8\u6CA1\u6709\u5B66\u4E60\u6216\u590D\u4E60\u8BB0\u5F55");
        for (const e of records)
          hint(
            h,
            e.date + " \xB7 " + e.kind + (e.kind === "\u5B8C\u6210\u590D\u4E60" ? " \xB7 " + e.after.\u638C\u63E1\u72B6\u6001 + " \u2192 " + e.after.\u590D\u4E60\u65E5\u671F : "")
          );
      }
    }
  }
  trend(ui) {
    const block = box(ui, "sf-block"), line = box(block);
    line.createEl("strong", { text: "\u5B66\u4E60\u8D8B\u52BF" });
    for (const n of [7, 30])
      button(
        line,
        n + " \u5929",
        () => {
          this.range = n;
          this.render();
        },
        this.range === n
      );
    const book = this.p.book;
    const points = Array.from({ length: this.range }, (_, i) => {
      const d = plus(day(), i + 1 - this.range);
      return {
        d,
        a: book.learn.filter((e) => e.date === d).length,
        b: book.review.filter((e) => e.date === d).length
      };
    });
    const max = Math.max(1, ...points.flatMap((x) => [x.a, x.b]));
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 360 88");
    svg.setAttribute("aria-label", "\u6BCF\u5929\u5B66\u4E60\u53CA\u590D\u4E60\u6570\u91CF");
    const w = 360 / this.range;
    points.forEach(({ d, a, b }, i) => {
      for (const [j, n] of [a, b].entries()) {
        const rect = document.createElementNS(svg.namespaceURI, "rect");
        const h = 80 * n / max;
        for (const [key, value] of Object.entries({
          x: w * (i + 0.14 + j * 0.38),
          y: 84 - h,
          width: w * 0.34,
          height: h || 1,
          rx: 1,
          fill: j ? "var(--color-green)" : "var(--interactive-accent)"
        }))
          rect.setAttribute(key, String(value));
        const title = document.createElementNS(svg.namespaceURI, "title");
        title.textContent = d + " \u5B66\u4E60 " + a + " \xB7 \u590D\u4E60 " + b;
        rect.appendChild(title);
        svg.appendChild(rect);
      }
    });
    block.appendChild(svg);
    hint(
      block,
      points[0].d.slice(5) + " \u81F3 " + day().slice(5) + " \xB7 \u4E3B\u9898\u8272 \u5B66\u4E60 " + points.reduce((t, x) => t + x.a, 0) + " \xB7 \u7EFF\u8272 \u590D\u4E60 " + points.reduce((t, x) => t + x.b, 0)
    );
  }
  calendar(ui, rows) {
    const block = box(ui, "sf-block"), line = box(block);
    const first = this.date.slice(0, 8) + "01";
    const shift = (n) => {
      const d = /* @__PURE__ */ new Date(first + "T12:00:00");
      d.setMonth(d.getMonth() + n);
      this.date = day(d);
      this.select(tabs[4]);
    };
    button(line, "\u4E0A\u6708", () => shift(-1));
    line.createEl("strong", { text: first.slice(0, 7) + " \u590D\u4E60\u65E5\u5386" });
    button(line, "\u4E0B\u6708", () => shift(1));
    button(line, "\u4ECA\u5929", () => {
      this.date = day();
      this.select(tabs[4]);
    });
    const grid = box(block, "sf-grid");
    for (const s of "\u4E00\u4E8C\u4E09\u56DB\u4E94\u516D\u65E5") hint(grid, s);
    for (let i = 0; i < ((/* @__PURE__ */ new Date(first + "T12:00:00")).getDay() + 6) % 7; i++) grid.createSpan();
    for (let d = first; d.slice(0, 7) === first.slice(0, 7); d = plus(d, 1)) {
      const date = d, n = rows.filter((r) => r.due === date).length;
      const b = button(
        grid,
        String(Number(date.slice(-2))),
        () => {
          this.date = date;
          this.select(tabs[4]);
        },
        date === this.date
      );
      if (n) b.createEl("small", { text: String(n) });
      b.title = date + " \xB7 \u8BA1\u5212 " + n + " \u7BC7";
    }
    hint(block, "\u4E0B\u65B9\u5C0F\u6570\u5B57\u4E3A\u8BA1\u5212\u7BC7\u6570\uFF0C\u70B9\u51FB\u65E5\u671F\u67E5\u770B\u4EFB\u52A1");
  }
  progress(ui, rows) {
    const block = box(ui, "sf-block");
    block.createEl("strong", { text: "\u5404\u9886\u57DF\u638C\u63E1\u60C5\u51B5" });
    for (const a of /* @__PURE__ */ new Set([...this.p.cfg.areas, ...rows.map((r) => r.area)])) {
      const items = rows.filter((r) => r.area === a), ready = items.filter((r) => r.level === grades[4]).length;
      const list = this.p.book.learn.filter((e) => e.area === a), s = summary({ ...this.p.book, learn: list }, day());
      const line = box(block, "sf-block");
      line.createSpan({ text: a + " \xB7 \u9762\u8BD5\u5C31\u7EEA " + ready + "/" + items.length });
      const bar = box(line, "sf-track");
      for (const level of /* @__PURE__ */ new Set([...levels, ...items.map((r) => r.level)])) {
        const count = items.filter((r) => r.level === level).length;
        if (!count) continue;
        const el = bar.createSpan();
        el.style.width = 100 * count / items.length + "%";
        el.setAttribute("data-grade", String(grades.indexOf(level)));
        el.title = level + " " + count;
      }
      if (items.length)
        hint(
          line,
          [...new Set(items.map((r) => r.level))].map((l) => l + " " + items.filter((r) => r.level === l).length).join(" \xB7 ")
        );
      hint(
        line,
        "\u4ECA\u65E5 " + s.today.length + " \xB7 \u672C\u5468 " + s.week[0] + " \xB7 \u672C\u6708 " + s.month[0] + " \u7BC7\u6B21"
      );
    }
  }
};
var Options = class extends import_obsidian.PluginSettingTab {
  constructor(app, p) {
    super(app, p);
    this.p = p;
  }
  display() {
    const el = this.containerEl, p = this.p;
    el.empty();
    el.createEl("h2", { text: "\u79CB\u62DB\u5B66\u4E60\u52A9\u624B" });
    if (!p.ready) {
      hint(el, p.status);
      return;
    }
    const c = structuredClone(p.cfg);
    for (const [key, label] of [
      ["auto", "\u81EA\u52A8\u8BB0\u5F55\u5B66\u4E60"],
      ["schedule", "\u81EA\u52A8\u5B89\u6392\u9996\u6B21\u590D\u4E60"],
      ["notify", "\u5F00\u542F\u6BCF\u65E5\u63D0\u9192"]
    ])
      new import_obsidian.Setting(el).setName(label).addToggle(
        (t) => t.setValue(c[key]).onChange((v) => {
          c[key] = v;
        })
      );
    const values = {};
    for (const [key, label] of Object.entries({
      time: "\u63D0\u9192\u65F6\u95F4\uFF08\u5C0F\u65F6:\u5206\u949F\uFF0C\u7559\u7A7A\u4E3A\u6253\u5F00\u65F6\uFF09",
      first: "\u9996\u6B21\u590D\u4E60\u5929\u6570",
      intervals: "\u5FD8\u8BB0\u3001\u6A21\u7CCA\u3001\u719F\u6089\u3001\u638C\u63E1\u3001\u9762\u8BD5\u5C31\u7EEA\u3001\u8FDE\u7EED\u5C31\u7EEA\uFF08\u5929\uFF09",
      streak: "\u5EF6\u957F\u95F4\u9694\u6240\u9700\u8FDE\u7EED\u5C31\u7EEA\u6B21\u6570",
      areas: "\u77E5\u8BC6\u76EE\u5F55",
      exclude: "\u6392\u9664\u76EE\u5F55",
      ignore: "\u6392\u9664\u6807\u7B7E",
      chars: "\u6700\u5C11\u65B0\u589E\u6587\u5B57\u5B57\u7B26",
      code: "\u6700\u5C11\u65B0\u589E\u4EE3\u7801\u5B57\u7B26\uFF08\u81F3\u5C11\u4E09\u884C\uFF09",
      delay: "\u68C0\u6D4B\u7B49\u5F85\u79D2\u6570"
    })) {
      values[key] = String(c[key]);
      new import_obsidian.Setting(el).setName(label).addText(
        (t) => t.setValue(values[key]).onChange((v) => {
          values[key] = v.trim();
        })
      );
    }
    el.createEl("p", { text: "\u591A\u4E2A\u503C\u7528\u9017\u53F7\u5206\u9694\u3002\u4FDD\u5B58\u540E\u540C\u6B65\u5230\u5176\u4ED6\u7535\u8111\uFF0C\u5DF2\u6709\u6392\u671F\u4E0D\u53D8\u3002" });
    new import_obsidian.Setting(el).addButton(
      (b) => b.setButtonText("\u4FDD\u5B58\u8BBE\u7F6E").setCta().onClick(async () => {
        const split = (v) => v.split(/[,，]/).map((s) => s.trim().replace(/\/+$/, "")).filter(Boolean);
        for (const k of ["areas", "ignore", "exclude"]) c[k] = split(values[k]);
        for (const k of ["chars", "code", "delay", "first", "streak"])
          c[k] = Number(values[k]);
        c.intervals = split(values.intervals).map(Number);
        c.time = values.time;
        if (!c.areas.length || c.intervals.length !== 6 || [...c.intervals, c.chars, c.code, c.delay, c.first, c.streak].some(
          (n) => !Number.isInteger(n) || n < 1 || n > 9999
        ) || c.time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(c.time)) {
          new import_obsidian.Notice("\u8BF7\u68C0\u67E5\u76EE\u5F55\u3001\u6B63\u6574\u6570\u3001\u516D\u4E2A\u95F4\u9694\u6216\u65F6\u95F4\u683C\u5F0F\uFF08\u5982 08:30\uFF09");
          return;
        }
        await p.run(async () => {
          await p.saveData(c);
          await p.start(true);
          new import_obsidian.Notice("\u8BBE\u7F6E\u5DF2\u4FDD\u5B58");
        });
      })
    );
  }
};

// main.ts
var folder = "\u5B66\u4E60\u7BA1\u7406/\u6570\u636E";
var eventDir = folder + "/events";
var pending = "study-flow:pending";
var noticeDay = "study-flow:notice";
var clean = (f) => pick(f);
var names = (v) => Array.isArray(v) ? v.map(String) : typeof v === "string" ? v.split(/[,\s]+/) : [];
function fields(raw) {
  const info = (0, import_obsidian2.getFrontMatterInfo)(raw);
  if (!info.exists && /^---\s*\r?\n/.test(raw)) throw Error("\u5C5E\u6027\u533A\u672A\u95ED\u5408");
  const f = info.exists ? (0, import_obsidian2.parseYaml)(info.frontmatter) || {} : {};
  if (typeof f !== "object" || Array.isArray(f)) throw Error("\u5C5E\u6027\u683C\u5F0F\u65E0\u6548");
  return f;
}
var StudyFlow = class extends import_obsidian2.Plugin {
  cfg = defaults;
  seed;
  events = /* @__PURE__ */ new Map();
  book = ledger({ version: 1, date: "", notes: [] }, []);
  rows = /* @__PURE__ */ new Map();
  panels = /* @__PURE__ */ new Set();
  drafts = /* @__PURE__ */ new Map();
  recent = /* @__PURE__ */ new WeakMap();
  editing = /* @__PURE__ */ new Map();
  tail = Promise.resolve();
  bar;
  date = day();
  ready = false;
  closed = false;
  error = "";
  warned = /* @__PURE__ */ new Set();
  files = /* @__PURE__ */ new Set();
  seedText = "";
  refreshTimer = 0;
  tick = 0;
  warn(message) {
    if (!this.warned.has(message)) {
      this.warned.add(message);
      new import_obsidian2.Notice("\u79CB\u62DB\u5B66\u4E60\u52A9\u624B \xB7 " + message, 9e3);
    }
  }
  run(fn) {
    const result = this.tail.then(async () => {
      if (!this.closed) await fn();
    });
    this.tail = result.catch((e) => {
      console.error("StudyFlow", e);
      new import_obsidian2.Notice("\u64CD\u4F5C\u672A\u5B8C\u6210 \xB7 " + String(e.message || e), 8500);
    });
    return this.tail;
  }
  async onload() {
    this.registerView(viewType, (leaf) => new Board(leaf, this));
    this.registerMarkdownCodeBlockProcessor(
      "study-flow",
      (_, el, ctx) => ctx.addChild(new Panel(el, this))
    );
    this.addRibbonIcon("graduation-cap", "\u6253\u5F00\u5B66\u4E60\u7BA1\u7406\u9996\u9875", () => this.open());
    this.addCommand({ id: "home", name: "\u6253\u5F00\u5B66\u4E60\u7BA1\u7406\u9996\u9875", callback: () => this.open() });
    this.addCommand({ id: "due", name: "\u6253\u5F00\u4ECA\u65E5\u5F85\u590D\u4E60", callback: () => this.open("\u4ECA\u65E5\u5F85\u590D\u4E60") });
    this.addCommand({
      id: "record",
      name: "\u8BB0\u4E3A\u4ECA\u65E5\u5B66\u4E60",
      editorCallback: (_, v) => {
        if (v.file) this.learn(v.file);
      }
    });
    this.addCommand({
      id: "reload",
      name: "\u91CD\u65B0\u8BFB\u53D6\u540C\u6B65\u8BB0\u5F55",
      callback: () => this.run(() => this.start(true))
    });
    this.addSettingTab(new Options(this.app, this));
    this.bar = this.addStatusBarItem();
    this.bar.onclick = () => this.open("\u4ECA\u65E5\u5F85\u590D\u4E60");
    this.bar.textContent = "\u5B66\u4E60\u52A9\u624B \xB7 \u6B63\u5728\u52A0\u8F7D";
    this.app.workspace.onLayoutReady(() => {
      if (this.closed) return;
      const { vault, workspace, metadataCache } = this.app;
      this.run(() => this.start(true));
      const capture = (ev) => {
        if (!ev.isTrusted || !this.ready || !this.cfg.auto) return;
        const v = workspace.getActiveViewOfType(import_obsidian2.MarkdownView);
        if (v?.file && ev.target instanceof Element && ev.target.closest(".cm-content") && v.containerEl.contains(ev.target))
          this.recent.set(v.file, { before: v.editor.getValue(), time: Date.now() });
      };
      this.registerDomEvent(document, "beforeinput", capture, true);
      this.registerDomEvent(document, "paste", capture, true);
      this.registerDomEvent(
        document,
        "keydown",
        (ev) => {
          if (ev.key === "Enter" || ev.key === "Tab") capture(ev);
        },
        true
      );
      this.registerEvent(
        workspace.on("editor-change", (ed, v) => {
          const f = v.file;
          if (!f) return;
          const hit = this.recent.get(f);
          if (!hit || Date.now() - hit.time > 1500) return;
          this.recent.delete(f);
          this.input(f, hit.before, ed.getValue());
        })
      );
      this.registerEvent(
        workspace.on("file-open", (f) => {
          for (const file of this.drafts.keys()) if (file !== f) this.flush(file);
        })
      );
      const change = (f) => {
        if (!this.ready) return;
        const timer = this.editing.get(f);
        if (timer) window.clearTimeout(timer);
        this.editing.set(
          f,
          window.setTimeout(() => {
            this.editing.delete(f);
            this.run(async () => {
              await this.index(f);
              this.paint();
            });
          }, 650)
        );
      };
      this.registerEvent(
        metadataCache.on("changed", (f) => {
          if (f.extension === "md") change(f);
        })
      );
      for (const name of ["create", "modify", "delete"]) {
        const handle = (f) => {
          if (!(f instanceof import_obsidian2.TFile)) return;
          if (f.path.startsWith(folder + "/")) {
            this.syncSoon();
            return;
          }
          if (f.extension !== "md") return;
          if (name === "delete") {
            this.rows.delete(f.path);
            this.cancel(f);
            this.paint();
          } else change(f);
        };
        this.registerEvent(
          name === "create" ? vault.on("create", handle) : name === "modify" ? vault.on("modify", handle) : vault.on("delete", handle)
        );
      }
      this.registerEvent(
        vault.on("rename", (f, old) => {
          if (f instanceof import_obsidian2.TFile && f.extension === "md") this.run(() => this.move(f, old));
        })
      );
      this.registerInterval(
        window.setInterval(
          () => this.run(async () => {
            if (++this.tick % 5 === 0 || !this.ready) await this.start(false);
            if (this.date !== day()) {
              this.date = day();
              this.paint();
            }
            this.check();
          }),
          12e3
        )
      );
    });
  }
  onunload() {
    this.closed = true;
    window.clearTimeout(this.refreshTimer);
    for (const f of this.drafts.keys()) this.cancel(f);
    for (const t of this.editing.values()) window.clearTimeout(t);
  }
  async open(tab = "\u4ECA\u65E5\u5F85\u590D\u4E60") {
    const w = this.app.workspace, leaf = w.getLeavesOfType(viewType)[0] || w.getLeaf("tab");
    await leaf.setViewState({ type: viewType, active: true });
    await w.revealLeaf(leaf);
    if (leaf.view instanceof Board) leaf.view.panel?.select(tab);
  }
  syncSoon() {
    window.clearTimeout(this.refreshTimer);
    this.refreshTimer = window.setTimeout(() => this.run(() => this.start(false)), 1600);
  }
  rebuild() {
    this.book = ledger(this.seed, [...this.events.values()]);
  }
  async readRecords(force) {
    const a = this.app.vault.adapter;
    const raw = await a.read(folder + "/\u521D\u59CB\u6392\u671F.json");
    const seed = JSON.parse(raw);
    if (seed.version !== 1 || !valid(seed.date) || !seed.notes.every((n) => n.path.endsWith(".md") && valid(n.due)))
      throw Error("\u521D\u59CB\u6392\u671F\u65E0\u6548\uFF0C\u8BF7\u68C0\u67E5\u540C\u6B65");
    const opts = { ...defaults, ...await this.loadData() };
    if (!Array.isArray(opts.intervals) || opts.intervals.length !== 6 || opts.intervals.some((n) => !Number.isInteger(n) || n < 1))
      throw Error("\u95F4\u9694\u8BBE\u7F6E\u65E0\u6548");
    let changed = force || raw !== this.seedText || JSON.stringify(opts) !== JSON.stringify(this.cfg);
    const paths = [];
    if (await a.exists(eventDir)) {
      for (const sub of (await a.list(eventDir)).folders)
        if (/\/\d{4}-\d\d$/.test(sub))
          paths.push(...(await a.list(sub)).files.filter((p) => p.endsWith(".json")));
    }
    const next = /* @__PURE__ */ new Map();
    for (const path of paths) {
      const id = path.split("/").pop().slice(0, -5);
      const e = !force && this.events.get(id) || JSON.parse(await a.read(path));
      if (e.id !== id || !valid(e.date) || !e.note || !e.path || !e.before || !e.after || !Number.isFinite(e.at))
        throw Error("\u4E8B\u4EF6\u635F\u574F\u6216\u540C\u6B65\u51B2\u7A81 " + path);
      if (!this.files.has(path)) changed = true;
      next.set(id, e);
    }
    if (paths.length !== this.files.size) changed = true;
    this.files = new Set(paths);
    this.events = next;
    this.seed = seed;
    this.cfg = opts;
    this.seedText = raw;
    if (changed) this.rebuild();
    return changed;
  }
  async start(force) {
    try {
      const changed = await this.readRecords(force);
      const op = this.app.loadLocalStorage(pending);
      if (op) await this.recover(op);
      if (changed || op || !this.ready) {
        this.rows.clear();
        let n = 0;
        for (const f of this.app.vault.getMarkdownFiles()) {
          await this.index(f);
          if (++n % 25 === 0) await new Promise((r) => window.setTimeout(r, 0));
        }
        this.ready = true;
        this.error = "";
        this.paint();
        this.check();
      }
    } catch (e) {
      this.ready = false;
      this.error = "\u540C\u6B65\u6216\u6062\u590D\u672A\u5B8C\u6210 \xB7 " + String(e.message);
      this.warn(this.error);
      this.paint();
    }
  }
  get status() {
    return this.error || "\u6B63\u5728\u8BFB\u53D6\u672C\u5730\u5B66\u4E60\u8BB0\u5F55\u2026";
  }
  async recover(op) {
    if (!this.events.has(op.id)) {
      const f = this.app.vault.getAbstractFileByPath(op.path);
      if (!(f instanceof import_obsidian2.TFile)) throw Error("\u5F85\u6062\u590D\u7B14\u8BB0\u5DF2\u79FB\u52A8\uFF0C\u8BF7\u6062\u590D\u539F\u8DEF\u5F84 " + op.path);
      const current = fields(await this.app.vault.read(f));
      if (same(current, op.after)) await this.append(op);
      else if (!same(current, op.before))
        throw Error("\u5199\u5165\u88AB\u4E2D\u65AD\uFF0C\u8BF7\u6838\u5BF9\u7B14\u8BB0\u5E76\u6062\u590D\u64CD\u4F5C\u524D\u6216\u64CD\u4F5C\u540E\u7684\u5C5E\u6027 " + op.path);
    }
    this.app.saveLocalStorage(pending, null);
  }
  async index(file, source) {
    const path = file.path;
    const cache = this.app.metadataCache.getFileCache(file);
    const tags = cache ? ((0, import_obsidian2.getAllTags)(cache) || []).map((t) => t.replace(/^#/, "")) : [];
    const zone = area(path, tags, this.cfg);
    if (!zone || this.app.vault.getAbstractFileByPath(path) !== file) {
      this.rows.delete(path);
      return;
    }
    try {
      const raw = source ?? await this.app.vault.cachedRead(file);
      if (!meaningful(raw)) {
        this.rows.delete(path);
        return;
      }
      const f = fields(raw);
      if (!area(path, [...tags, ...names(f.tags)], this.cfg)) {
        this.rows.delete(path);
        return;
      }
      const id = identity(this.book, path);
      const s = state(this.book, id, f);
      this.rows.set(path, {
        file,
        id,
        area: zone,
        f: clean(f),
        priority: Number(f.\u91CD\u8981\u7A0B\u5EA6) || 3,
        level: String(f.\u638C\u63E1\u72B6\u6001 || "\u5B66\u4E60\u4E2D"),
        ...s
      });
    } catch {
      this.rows.delete(path);
      this.warn("\u8BF7\u68C0\u67E5 YAML \u6216\u6587\u4EF6\u72B6\u6001 " + path);
    }
  }
  make(file, kind, date = day()) {
    const r = this.rows.get(file.path);
    const id = identity(this.book, file.path);
    return {
      id: crypto.randomUUID(),
      note: id,
      path: file.path,
      area: r?.area || "",
      date,
      at: Math.max(Date.now(), (this.book.all.at(-1)?.at || 0) + 1),
      kind,
      before: r?.f || {},
      after: r?.f || {}
    };
  }
  async append(e) {
    const dir = eventDir + "/" + e.date.slice(0, 7), a = this.app.vault.adapter;
    if (!await a.exists(dir)) await a.mkdir(dir);
    const path = (0, import_obsidian2.normalizePath)(dir + "/" + e.id + ".json");
    if (!await a.exists(path)) await a.write(path, JSON.stringify(e, null, 2) + "\n");
    if (JSON.stringify(JSON.parse(await a.read(path))) !== JSON.stringify(e))
      throw Error("\u4E8B\u4EF6\u5199\u5165\u6821\u9A8C\u5931\u8D25");
    this.events.set(e.id, e);
    this.files.add(path);
    this.rebuild();
  }
  async move(file, old) {
    if (!this.ready) return;
    const id = this.book.ids.get(old);
    this.rows.delete(old);
    if (id && !this.book.ids.has(file.path)) {
      const e = this.make(file, "\u79FB\u52A8");
      e.note = id;
      e.from = old;
      await this.append(e);
    }
    await this.index(file);
    this.paint();
  }
  input(f, before, text) {
    if (!this.ready || !this.cfg.auto || body(text) === body(before)) return;
    const old = this.drafts.get(f);
    if (old) window.clearTimeout(old.timer);
    const d = {
      base: old && old.date === day() && body(old.text) === body(before) ? old.base : before,
      text,
      date: day(),
      timer: window.setTimeout(() => this.flush(f), this.cfg.delay * 1e3)
    };
    this.drafts.set(f, d);
  }
  cancel(f) {
    window.clearTimeout(this.drafts.get(f)?.timer);
    this.drafts.delete(f);
  }
  flush(f) {
    const d = this.drafts.get(f);
    if (!d) return;
    window.clearTimeout(d.timer);
    if (!added(d.base, d.text, this.cfg)) return;
    this.cancel(f);
    this.learn(f, d);
  }
  async current(file) {
    if (!this.ready) throw Error(this.status);
    const raw = await this.app.vault.read(file);
    await this.index(file, raw);
    const r = this.rows.get(file.path);
    if (!r) throw Error("\u4EC5\u652F\u6301\u8303\u56F4\u5185\u6709\u5B9E\u9645\u5185\u5BB9\u7684\u7B14\u8BB0");
    return { r, raw };
  }
  async commit(r, e) {
    if (this.app.loadLocalStorage(pending)) throw Error("\u8FD8\u6709\u5F85\u6062\u590D\u7684\u64CD\u4F5C\uFF0C\u8BF7\u91CD\u65B0\u8BFB\u53D6\u540C\u6B65\u8BB0\u5F55");
    this.app.saveLocalStorage(pending, e);
    try {
      if (!same(e.before, e.after))
        await this.app.fileManager.processFrontMatter(r.file, (f) => {
          if (!same(f, e.before)) throw Error("\u7B14\u8BB0\u5C5E\u6027\u5DF2\u53D8\u66F4\uFF0C\u8BF7\u5237\u65B0\u540E\u518D\u8BD5");
          for (const k of Object.keys(e.after))
            if (e.after[k] !== e.before[k]) {
              if (e.after[k] == null) delete f[k];
              else f[k] = e.after[k];
            }
        });
      await this.append(e);
      this.app.saveLocalStorage(pending, null);
      await this.index(r.file, await this.app.vault.read(r.file));
      this.paint();
    } catch (err) {
      this.syncSoon();
      throw err;
    }
  }
  toast(e, file) {
    const el = document.createDocumentFragment();
    el.createSpan({
      text: e.kind + " \xB7 " + file.basename + (e.kind === "\u5B8C\u6210\u590D\u4E60" ? "\uFF0C\u4E0B\u6B21 " + e.after.\u590D\u4E60\u65E5\u671F : "") + " "
    });
    const b = el.createEl("button", { text: "\u64A4\u9500" });
    const n = new import_obsidian2.Notice(el, 7e3);
    b.onclick = () => {
      n.hide();
      this.undo(file, e);
    };
  }
  learn(file, d) {
    return this.run(async () => {
      if (d) {
        if (!this.cfg.auto || this.drafts.has(file)) return;
        if (body(await this.app.vault.read(file)) !== body(d.text)) {
          const open = this.app.workspace.getLeavesOfType("markdown").some(
            (l) => l.view instanceof import_obsidian2.MarkdownView && l.view.file === file && body(l.view.editor.getValue()) === body(d.text)
          );
          if (open && (d.retry || 0) < 5) {
            d.retry = (d.retry || 0) + 1;
            d.timer = window.setTimeout(() => this.flush(file), 900);
            this.drafts.set(file, d);
          }
          return;
        }
      }
      if (d) {
        await this.index(file);
        if (!this.rows.has(file.path)) return;
      }
      const { r } = await this.current(file), date = d?.date || day();
      if (r.problem) throw Error(r.problem + "\uFF0C\u8BF7\u5728\u5168\u90E8\u77E5\u8BC6\u70B9\u4E2D\u5904\u7406");
      if (this.book.learn.some((e2) => e2.note === r.id && e2.date === date)) {
        if (!d) new import_obsidian2.Notice("\u4ECA\u5929\u5DF2\u8BA1\u5165\u5B66\u4E60");
        return;
      }
      const first = !this.book.plans.has(r.id) && !r.last && !r.tip && !r.f.\u9996\u6B21\u5B66\u4E60\u65E5\u671F && !r.f.\u6700\u8FD1\u5B66\u4E60\u65E5\u671F && !r.f.\u6700\u8FD1\u590D\u4E60\u65E5\u671F && (!d || !meaningful(d.base));
      const e = this.make(file, first ? "\u9996\u6B21\u5B66\u4E60" : "\u7EE7\u7EED\u5B66\u4E60", date);
      e.after = { ...r.f, \u6700\u8FD1\u5B66\u4E60\u65E5\u671F: date };
      if (first) e.after.\u9996\u6B21\u5B66\u4E60\u65E5\u671F = date;
      if (!r.due && this.cfg.schedule && !r.tip) e.after.\u590D\u4E60\u65E5\u671F = plus(date, this.cfg.first);
      await this.commit(r, e);
      this.toast(e, file);
    });
  }
  rate(row, i) {
    return this.run(async () => {
      const { r } = await this.current(row.file);
      if (r.problem || r.tip?.id !== row.tip?.id || !r.due || r.due > day() || r.due !== row.due) {
        new import_obsidian2.Notice("\u8BA1\u5212\u5DF2\u66F4\u65B0\u6216\u9700\u6838\u5BF9\uFF0C\u8BF7\u5237\u65B0");
        return;
      }
      const e = this.make(r.file, "\u5B8C\u6210\u590D\u4E60");
      Object.assign(e, score(r.f, i, day(), r.tip?.streak || 0, this.cfg), {
        parent: r.tip?.id || "\u521D\u59CB"
      });
      await this.commit(r, e);
      this.toast(e, r.file);
    });
  }
  undo(file, target) {
    return this.run(async () => {
      const { r } = await this.current(file);
      const learning = isLearn(target);
      if (r.problem || (learning ? r.last : r.tip)?.id !== target.id)
        throw Error("\u53EA\u80FD\u64A4\u9500\u6700\u8FD1\u4E14\u65E0\u51B2\u7A81\u7684\u8BB0\u5F55");
      const e = this.make(file, "\u64A4\u9500");
      const group = learning ? (this.book.history.get(r.id) || []).filter((a) => isLearn(a) && a.date === target.date) : [target];
      e.targets = group.map((a) => a.id);
      e.after = { ...r.f, ...pick(group[0].before, learning ? learningKeys : reviewKeys) };
      if (learning && !r.tip && !r.f.\u6700\u8FD1\u590D\u4E60\u65E5\u671F && target.after.\u590D\u4E60\u65E5\u671F === r.f.\u590D\u4E60\u65E5\u671F)
        e.after.\u590D\u4E60\u65E5\u671F = group[0].before.\u590D\u4E60\u65E5\u671F;
      await this.commit(r, e);
      new import_obsidian2.Notice("\u5DF2\u64A4\u9500 \xB7 " + file.basename);
    });
  }
  reconcile(file, use) {
    return this.run(async () => {
      const { r } = await this.current(file);
      if (r.problem === "\u65E5\u671F\u65E0\u6548") throw Error("\u8BF7\u5148\u5728\u7B14\u8BB0\u4E2D\u4FEE\u590D\u590D\u4E60\u65E5\u671F");
      const e = this.make(file, r.problem ? "\u6821\u51C6" : "\u6392\u671F");
      e.after = { ...r.f };
      if (!r.problem) e.after.\u590D\u4E60\u65E5\u671F = plus(day(), this.cfg.first);
      else {
        if (use) Object.assign(e.after, pick(use.after, reviewKeys));
        else if (!e.after.\u590D\u4E60\u65E5\u671F && r.initial) e.after.\u590D\u4E60\u65E5\u671F = r.initial.after.\u590D\u4E60\u65E5\u671F;
        if (r.last) Object.assign(e.after, pick(r.last.after, learningKeys));
        e.targets = r.forks.filter((f) => f.id !== use?.id).map((f) => f.id);
        e.streak = use?.streak || 0;
      }
      await this.commit(r, e);
      new import_obsidian2.Notice("\u5DF2\u66F4\u65B0 \xB7 " + file.basename);
    });
  }
  paint() {
    if (this.closed) return;
    const n = this.waiting();
    this.bar.textContent = this.ready ? "\u5F85\u590D\u4E60 " + n : "\u5B66\u4E60\u52A9\u624B \xB7 \u5F85\u68C0\u67E5";
    for (const p of this.panels) p.render();
  }
  waiting() {
    return [...this.rows.values()].filter((r) => r.due && r.due <= day()).length;
  }
  check() {
    if (!this.ready) return;
    const now = /* @__PURE__ */ new Date(), n = this.waiting();
    if (!reminder(
      day(now),
      now.toTimeString().slice(0, 5),
      this.app.loadLocalStorage(noticeDay),
      n,
      this.cfg
    ))
      return;
    const box2 = document.createDocumentFragment();
    box2.createSpan({ text: "\u4ECA\u5929\u8FD8\u6709 " + n + " \u7BC7\u5F85\u590D\u4E60\uFF08\u542B\u903E\u671F\uFF09 " });
    const b = box2.createEl("button", { text: "\u5F00\u59CB\u590D\u4E60" });
    const notice = new import_obsidian2.Notice(box2, 14e3);
    b.onclick = () => {
      notice.hide();
      this.open();
    };
    this.app.saveLocalStorage(noticeDay, day());
  }
};
