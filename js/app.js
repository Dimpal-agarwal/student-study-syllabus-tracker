"use strict";
(() => {
  // src/dates.ts
  var SAMPLE_DAY = "2026-10-28";
  var localIso = (d = /* @__PURE__ */ new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  var TODAY = localIso();
  function refreshToday() {
    const now = localIso();
    if (now === TODAY) return false;
    TODAY = now;
    return true;
  }
  var LADDER = [1, 3, 7, 14, 30];
  var toDate = (s) => /* @__PURE__ */ new Date(s + "T00:00:00Z");
  var isIsoDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(toDate(s).getTime());
  function addDays(s, n) {
    const d = toDate(s);
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  }
  var diff = (a, b) => Math.round((toDate(b).getTime() - toDate(a).getTime()) / 864e5);
  var weekday = (s) => toDate(s).getUTCDay();
  var fmt = (s, o) => toDate(s).toLocaleDateString("en-US", { timeZone: "UTC", ...o });
  var dayLong = (s) => fmt(s, { weekday: "long", month: "long", day: "numeric" });
  var dayShort = (s) => fmt(s, { weekday: "short", month: "short", day: "numeric" });
  var wkShort = (s) => fmt(s, { weekday: "short" });
  var monthDay = (s) => fmt(s, { month: "short", day: "numeric" });
  function relShort(s) {
    const d = diff(TODAY, s);
    if (d === 0) return "today";
    if (d === 1) return "tomorrow";
    if (d === -1) return "yesterday";
    if (d > 1 && d < 7) return wkShort(s);
    return monthDay(s);
  }
  function relPhrase(s) {
    const d = diff(TODAY, s);
    if (d === 0) return "today";
    if (d === 1) return "tomorrow";
    if (d > 1 && d < 7) return "on " + fmt(s, { weekday: "long" });
    return "on " + monthDay(s);
  }
  function ago(s) {
    const d = diff(s, TODAY);
    return d === 0 ? "today" : d === 1 ? "yesterday" : d + " days ago";
  }

  // src/format.ts
  function fmtTime(t) {
    const [h, m] = t.split(":").map(Number);
    return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
  }
  function fmtMin(m) {
    if (m < 60) return m + " min";
    const h = Math.floor(m / 60), r = m % 60;
    return r ? `${h}h ${r}m` : `${h}h`;
  }
  var ordinal = (n) => n + (n % 10 === 1 && n % 100 !== 11 ? "st" : n % 10 === 2 && n % 100 !== 12 ? "nd" : n % 10 === 3 && n % 100 !== 13 ? "rd" : "th");
  var cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  var plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
  var ENTITIES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  var esc = (s) => String(s).replace(/[&<>"']/g, (c) => ENTITIES[c]);
  var counter = 0;
  var uid = (prefix) => prefix + "-" + Date.now().toString(36) + (++counter).toString(36);

  // src/data.ts
  var blank = { done: false, doneOn: null, reviews: 0, lastReviewed: null, nextReview: null };
  var T = (id, name, o = {}) => ({ id, name, ...blank, ...o });
  var D = (doneOn, reviews, lastReviewed, nextReview) => ({ done: true, doneOn, reviews, lastReviewed, nextReview });
  function seed() {
    return shiftDates(sampleData(), diff(SAMPLE_DAY, TODAY));
  }
  function shiftDates(s, n) {
    if (n === 0) return s;
    const m = (d) => d ? addDays(d, n) : d;
    const progress2 = (p) => {
      if (p.doneOn) p.doneOn = m(p.doneOn);
      if (p.lastReviewed) p.lastReviewed = m(p.lastReviewed);
      if (p.nextReview) p.nextReview = m(p.nextReview);
    };
    for (const sub of s.subjects) for (const c of sub.chapters) for (const t of c.topics) progress2(t);
    for (const e of s.exams) e.date = addDays(e.date, n);
    for (const k of s.tasks) {
      k.date = addDays(k.date, n);
      if (k.prev) progress2(k.prev);
    }
    s.log = Object.fromEntries(Object.entries(s.log).map(([d, v]) => [addDays(d, n), v]));
    return s;
  }
  function sampleData() {
    return {
      settings: { goal: 4, weekStartsMonday: true },
      subjects: [
        { id: "math", name: "Mathematics", color: "c1", chapters: [
          { id: "ch-alg", name: "Algebra", topics: [T("t-lin", "Linear equations", D("2026-10-21", 1, "2026-10-25", "2026-10-28")), T("t-quad", "Quadratic equations", D("2026-10-14", 2, "2026-10-28", "2026-11-04")), T("t-poly", "Polynomials", D("2026-09-28", 3, "2026-10-20", "2026-11-03")), T("t-mat", "Matrices", D("2026-10-19", 1, "2026-10-23", "2026-10-26")), T("t-det", "Determinants")] },
          { id: "ch-geo", name: "Geometry", topics: [T("t-tri", "Triangles", D("2026-09-26", 3, "2026-10-18", "2026-11-01")), T("t-cir", "Circles", D("2026-10-10", 2, "2026-10-24", "2026-10-31")), T("t-coo", "Coordinate geometry", D("2026-09-10", 4, "2026-10-10", "2026-11-09")), T("t-con", "Constructions")] },
          { id: "ch-trig", name: "Trigonometry", topics: [T("t-trat", "Trigonometric ratios", D("2026-10-26", 1, "2026-10-27", "2026-10-30")), T("t-tid", "Trigonometric identities", D("2026-10-11", 2, "2026-10-22", "2026-10-29")), T("t-hd", "Heights and distances")] }
        ] },
        { id: "phys", name: "Physics", color: "c2", chapters: [
          { id: "ch-mech", name: "Mechanics", topics: [T("t-mot", "Motion and speed", D("2026-10-17", 2, "2026-10-27", "2026-11-03")), T("t-newt", "Newton\u2019s laws", { done: true, doneOn: "2026-10-28", nextReview: "2026-10-29" }), T("t-work", "Work and energy", D("2026-09-27", 3, "2026-10-19", "2026-11-02")), T("t-mom", "Momentum")] },
          { id: "ch-wave", name: "Waves and light", topics: [T("t-wav", "Wave properties", D("2026-10-11", 2, "2026-10-21", "2026-10-28")), T("t-snd", "Sound"), T("t-ref", "Reflection")] },
          { id: "ch-elec", name: "Electricity", topics: [T("t-cur", "Electric current", D("2026-09-01", 4, "2026-10-05", "2026-11-04")), T("t-circ", "Circuits"), T("t-mag", "Magnetism")] }
        ] },
        { id: "chem", name: "Chemistry", color: "c3", chapters: [
          { id: "ch-atom", name: "Atomic structure", topics: [T("t-iso", "Atoms and isotopes", D("2026-08-29", 4, "2026-10-03", "2026-11-02")), T("t-per", "Periodic table", D("2026-09-26", 3, "2026-10-18", "2026-11-01")), T("t-es", "Electron shells")] },
          { id: "ch-bond", name: "Chemical bonding", topics: [T("t-ion", "Ionic bonds", D("2026-10-09", 2, "2026-10-19", "2026-10-26")), T("t-cov", "Covalent bonds", { done: true, doneOn: "2026-10-28", nextReview: "2026-10-29" }), T("t-shp", "Molecular shapes")] },
          { id: "ch-rx", name: "Reactions", topics: [T("t-bal", "Balancing equations", D("2026-10-16", 2, "2026-10-26", "2026-11-02")), T("t-acid", "Acids and bases")] }
        ] }
      ],
      exams: [{ id: "e1", subjectId: "phys", name: "Physics mid-term", date: "2026-11-15" }],
      tasks: [
        { id: "k1", date: "2026-10-27", time: "17:00", topicId: "t-mot", type: "review", minutes: 15, done: true, prev: { reviews: 1, lastReviewed: "2026-10-24", nextReview: "2026-10-27" } },
        { id: "k2", date: "2026-10-27", time: "18:00", topicId: "t-trat", type: "review", minutes: 15, done: true, prev: { reviews: 0, lastReviewed: null, nextReview: "2026-10-27" } },
        { id: "k3", date: "2026-10-28", time: "09:00", topicId: "t-quad", type: "review", minutes: 20, done: true, prev: { reviews: 1, lastReviewed: "2026-10-25", nextReview: "2026-10-28" } },
        { id: "k4", date: "2026-10-28", time: "10:30", topicId: "t-newt", type: "learn", minutes: 25, done: true, prev: { ...blank } },
        { id: "k5", date: "2026-10-28", time: "14:00", topicId: "t-cov", type: "learn", minutes: 15, done: true, prev: { ...blank } },
        { id: "k6", date: "2026-10-28", time: "16:00", topicId: "t-hd", type: "learn", minutes: 15, done: false, prev: null },
        { id: "k7", date: "2026-10-29", time: "09:00", topicId: "t-newt", type: "review", minutes: 15, done: false, prev: null },
        { id: "k8", date: "2026-10-29", time: "17:00", topicId: "t-mom", type: "learn", minutes: 25, done: false, prev: null },
        { id: "k9", date: "2026-10-30", time: "16:00", topicId: "t-es", type: "learn", minutes: 20, done: false, prev: null }
      ],
      log: { "2026-10-23": 40, "2026-10-24": 25, "2026-10-25": 30, "2026-10-26": 45, "2026-10-27": 25 }
    };
  }

  // src/types.ts
  var COLORS = ["c1", "c2", "c3", "c4", "c5"];

  // src/normalize.ts
  var isObj = (v) => !!v && typeof v === "object" && !Array.isArray(v);
  var str = (v) => typeof v === "string" && v.trim() ? v : null;
  var date = (v) => typeof v === "string" && isIsoDate(v) ? v : null;
  var int = (v, min, max, fallback) => typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : fallback;
  var list = (v, f) => Array.isArray(v) ? v.map(f).filter((x) => x !== null) : [];
  function progress(o) {
    return {
      done: o.done === true,
      doneOn: date(o.doneOn),
      reviews: int(o.reviews, 0, 999, 0),
      lastReviewed: date(o.lastReviewed),
      nextReview: date(o.nextReview)
    };
  }
  function partialProgress(o) {
    const p = {};
    if (typeof o.done === "boolean") p.done = o.done;
    if ("doneOn" in o) p.doneOn = date(o.doneOn);
    if ("reviews" in o) p.reviews = int(o.reviews, 0, 999, 0);
    if ("lastReviewed" in o) p.lastReviewed = date(o.lastReviewed);
    if ("nextReview" in o) p.nextReview = date(o.nextReview);
    return p;
  }
  function topic(v) {
    if (!isObj(v)) return null;
    const id = str(v.id), name = str(v.name);
    return id && name ? { id, name, ...progress(v) } : null;
  }
  function chapter(v) {
    if (!isObj(v)) return null;
    const id = str(v.id), name = str(v.name);
    return id && name ? { id, name, topics: list(v.topics, topic) } : null;
  }
  function subject(v) {
    if (!isObj(v)) return null;
    const id = str(v.id), name = str(v.name);
    const color = COLORS.includes(v.color) ? v.color : "c1";
    return id && name ? { id, name, color, chapters: list(v.chapters, chapter) } : null;
  }
  function exam(v) {
    if (!isObj(v)) return null;
    const id = str(v.id), subjectId = str(v.subjectId), name = str(v.name), d = date(v.date);
    return id && subjectId && name && d ? { id, subjectId, name, date: d } : null;
  }
  function task(v) {
    if (!isObj(v)) return null;
    const id = str(v.id), topicId = str(v.topicId), d = date(v.date);
    const time = typeof v.time === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v.time) ? v.time : null;
    if (!id || !topicId || !d || !time) return null;
    const prev = isObj(v.prev) ? partialProgress(v.prev) : null;
    return {
      id,
      date: d,
      time,
      topicId,
      type: v.type === "review" ? "review" : "learn",
      minutes: int(v.minutes, 5, 240, 30),
      done: v.done === true,
      prev
    };
  }
  function settings(v) {
    const o = isObj(v) ? v : {};
    return { goal: int(o.goal, 1, 8, 4), weekStartsMonday: o.weekStartsMonday !== false };
  }
  function normalize(v) {
    if (!isObj(v) || !Array.isArray(v.subjects)) return null;
    const subjects = list(v.subjects, subject);
    const subjectIds = new Set(subjects.map((s) => s.id));
    const topicIds = new Set(subjects.flatMap((s) => s.chapters.flatMap((c) => c.topics.map((t) => t.id))));
    const log = {};
    if (isObj(v.log)) {
      for (const [d, m] of Object.entries(v.log)) if (isIsoDate(d)) log[d] = int(m, 0, 1440, 0);
    }
    return {
      settings: settings(v.settings),
      subjects,
      exams: list(v.exams, exam).filter((e) => subjectIds.has(e.subjectId)),
      tasks: list(v.tasks, task).filter((k) => topicIds.has(k.topicId)),
      log
    };
  }

  // src/store.ts
  var STORAGE_KEY = "studytrack-data-v1";
  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const data = normalize(JSON.parse(raw));
        if (data) return data;
      }
    } catch {
    }
    return seed();
  }
  var state = load();
  function setState(next) {
    state = next;
  }
  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
    }
  }
  var snapshot = () => JSON.stringify(state);
  var restore = (snap) => setState(JSON.parse(snap));

  // src/model.ts
  function findTopic(id) {
    for (const s of state.subjects) for (const c of s.chapters) for (const t of c.topics) if (t.id === id) return { t, c, s };
    return null;
  }
  var findSubject = (id) => state.subjects.find((s) => s.id === id);
  var allTopics = () => state.subjects.flatMap((s) => s.chapters.flatMap((c) => c.topics.map((t) => ({ t, c, s }))));
  function stats(topics) {
    const total = topics.length, done = topics.filter((t) => t.done).length;
    return { total, done, left: total - done, pct: total ? Math.round(done / total * 100) : 0 };
  }
  var subjectStats = (s) => stats(s.chapters.flatMap((c) => c.topics));
  var allStats = () => stats(allTopics().map((x) => x.t));
  var tasksOn = (d) => state.tasks.filter((k) => k.date === d).sort((a, b) => a.time.localeCompare(b.time));
  var minutesOn = (d) => (state.log[d] || 0) + state.tasks.filter((k) => k.date === d && k.done).reduce((n, k) => n + k.minutes, 0);
  var byNextReview = (a, b) => (a.t.nextReview ?? "").localeCompare(b.t.nextReview ?? "");
  var dueList = () => allTopics().filter((x) => x.t.done && x.t.nextReview !== null && x.t.nextReview <= TODAY).sort(byNextReview);
  var upcomingList = () => allTopics().filter((x) => x.t.done && x.t.nextReview !== null && x.t.nextReview > TODAY && x.t.nextReview <= addDays(TODAY, 3)).sort(byNextReview);
  var recentList = () => allTopics().filter((x) => x.t.lastReviewed !== null && diff(x.t.lastReviewed, TODAY) <= 2).sort((a, b) => (b.t.lastReviewed ?? "").localeCompare(a.t.lastReviewed ?? ""));
  function streak() {
    let d = TODAY, n = 0;
    if (minutesOn(d) === 0) d = addDays(d, -1);
    while (minutesOn(d) > 0 && n < 400) {
      n++;
      d = addDays(d, -1);
    }
    return n;
  }
  function weekDays() {
    const dow = weekday(TODAY), off = state.settings.weekStartsMonday ? (dow + 6) % 7 : dow, start = addDays(TODAY, -off);
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }
  var examFor = (subjectId) => state.exams.find((e) => e.subjectId === subjectId && e.date >= TODAY);
  var nextExam = () => state.exams.filter((e) => e.date >= TODAY).sort((a, b) => a.date.localeCompare(b.date))[0];
  function pace(e) {
    const s = findSubject(e.subjectId);
    const left = s ? subjectStats(s).left : 0, days = diff(TODAY, e.date);
    if (!left) return "Every topic is done. Keep revising.";
    if (days >= 7) return `${plural(left, "topic")} left. About ${Math.ceil(left / (days / 7))} a week gets you there.`;
    return `${plural(left, "topic")} left with ${plural(days, "day")} to go.`;
  }
  function topicStatus(t) {
    if (!t.done || t.nextReview === null) {
      const k = state.tasks.find((k2) => k2.topicId === t.id && k2.type === "learn" && !k2.done && k2.date >= TODAY);
      return k ? ["accent", "Planned " + relShort(k.date)] : ["", "Not started"];
    }
    const d = diff(TODAY, t.nextReview);
    if (d < 0) return ["bad", `Overdue ${plural(-d, "day")}`];
    if (d === 0) return ["warn", "Review today"];
    return ["", "Review " + relShort(t.nextReview)];
  }
  var progressOf = (t) => ({ done: t.done, doneOn: t.doneOn, reviews: t.reviews, lastReviewed: t.lastReviewed, nextReview: t.nextReview });
  function learn(t, date2) {
    Object.assign(t, { done: true, doneOn: date2, reviews: 0, lastReviewed: null, nextReview: addDays(date2, LADDER[0]) });
  }
  function review(t, date2) {
    t.reviews += 1;
    t.lastReviewed = date2;
    t.nextReview = addDays(date2, LADDER[Math.min(t.reviews, LADDER.length - 1)]);
  }
  function setTaskDone(k, on) {
    const f = findTopic(k.topicId);
    if (!f) return;
    const t = f.t;
    if (on && !k.done) {
      if (k.type === "learn") {
        if (t.done) k.prev = null;
        else {
          k.prev = progressOf(t);
          learn(t, k.date);
        }
      } else {
        k.prev = progressOf(t);
        if (!t.done) learn(t, k.date);
        review(t, k.date);
      }
      k.done = true;
    } else if (!on && k.done) {
      if (k.prev) Object.assign(t, k.prev);
      k.prev = null;
      k.done = false;
    }
  }
  function setTopicDone(t, on) {
    if (on) {
      const k = state.tasks.find((k2) => k2.topicId === t.id && k2.type === "learn" && k2.date === TODAY && !k2.done);
      if (k) setTaskDone(k, true);
      else learn(t, TODAY);
    } else {
      Object.assign(t, { done: false, doneOn: null, reviews: 0, lastReviewed: null, nextReview: null });
      state.tasks.forEach((k) => {
        if (k.topicId === t.id && k.done) {
          k.done = false;
          k.prev = null;
        }
      });
    }
  }
  function csv() {
    const rows = [["Subject", "Chapter", "Topic", "Status", "Done on", "Reviews", "Last reviewed", "Next review"]];
    allTopics().forEach(({ t, c, s }) => rows.push([s.name, c.name, t.name, t.done ? "Done" : "Not started", t.doneOn || "", t.reviews, t.lastReviewed || "", t.nextReview || ""]));
    return rows.map((r) => r.map((v) => '"' + String(v).replace(/"/g, '""') + '"').join(",")).join("\n");
  }

  // src/pages.ts
  var TAB_HREF = {
    today: "index.html",
    subjects: "subjects.html",
    revise: "revise.html",
    preferences: "preferences.html"
  };
  var ADD_SUBJECT_HREF = "add-subject.html";
  var SUBJECT_PAGES = {
    math: "subject-mathematics.html",
    phys: "subject-physics.html",
    chem: "subject-chemistry.html"
  };
  var subjectHref = (id) => SUBJECT_PAGES[id] ?? `subject.html?id=${encodeURIComponent(id)}`;
  var tabFor = (p) => p === "today" || p === "revise" || p === "preferences" ? p : "subjects";
  function detectPage() {
    const file = decodeURIComponent(location.pathname.split("/").pop() || "");
    const params = new URLSearchParams(location.search);
    switch (file) {
      case "subjects.html":
        return { page: "subjects", subjectId: null };
      case "add-subject.html":
        return { page: "addSubject", subjectId: null };
      case "revise.html":
        return { page: "revise", subjectId: null };
      case "preferences.html":
        return { page: "preferences", subjectId: null };
      case "subject.html":
        return { page: "subject", subjectId: params.get("id") };
    }
    const id = Object.keys(SUBJECT_PAGES).find((k) => SUBJECT_PAGES[k] === file);
    if (id) return { page: "subject", subjectId: id };
    return { page: "today", subjectId: null };
  }
  var ui = {
    page: "today",
    day: TODAY,
    subjectId: null,
    collapsed: /* @__PURE__ */ new Set(),
    addTask: false,
    taskType: "learn",
    newColor: null,
    examForm: false,
    confirm: null,
    exportOpen: false,
    errors: {}
  };

  // src/views/icons.ts
  var ICONS = {
    today: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="m9 15 2 2 4-4"/></svg>',
    subjects: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4.5h10a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h10"/></svg>',
    revise: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 0 1 14-5.3L20 9"/><path d="M20 4v5h-5"/><path d="M20 12a8 8 0 0 1-14 5.3L4 15"/><path d="M4 20v-5h5"/></svg>',
    preferences: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>',
    chev: '<svg class="chev" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4 6 4 4 4-4"/></svg>'
  };

  // src/views/nav.ts
  var TABS = [["today", "Today"], ["subjects", "Subjects"], ["revise", "Revise"], ["preferences", "Preferences"]];
  function renderNav() {
    const due = dueList().length, current = tabFor(ui.page);
    const html = (withIcons) => TABS.map(([id, name]) => `<a class="tab" href="${TAB_HREF[id]}" ${current === id ? 'aria-current="page"' : ""}>${withIcons ? ICONS[id] : ""}<span>${name}</span>${id === "revise" ? `<span class="badge num" ${due ? "" : "hidden"} aria-label="${due} due">${due}</span>` : ""}</a>`).join("");
    const top = document.getElementById("topTabs"), bottom = document.getElementById("bottomTabs"), chip = document.getElementById("todayChip");
    if (top) top.innerHTML = html(false);
    if (bottom) bottom.innerHTML = html(true);
    if (chip) chip.textContent = dayShort(TODAY);
  }

  // src/views/preferences.ts
  function viewPreferences() {
    const s = state.settings;
    return `<div class="page-head"><div><h1>Preferences</h1><p class="sub">Changes apply right away and are saved in this browser.</p></div></div>
  <div class="pref-grid">
    <section class="card"><h2 style="margin-bottom:6px">Study rhythm</h2>
      <div class="pref"><label class="txt" for="p-goal">Daily task goal<small>Shown on Today.</small></label><select class="input" id="p-goal" name="goal" data-change="goal">${[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `<option value="${n}" ${n === s.goal ? "selected" : ""}>${plural(n, "task")}</option>`).join("")}</select></div>
      <div class="pref"><span class="txt" id="wkL">Week starts on Monday<small>Changes the This week chart.</small></span><button class="switch" type="button" role="switch" aria-checked="${s.weekStartsMonday}" aria-labelledby="wkL" data-act="weekStart"></button></div>
    </section>
    <section class="card"><h2 style="margin-bottom:6px">Your data</h2>
      <div class="pref"><span class="txt">Export<small>Every topic with its status and review dates.</small></span><button class="btn small" type="button" data-act="exportCsv">${ui.exportOpen ? "Hide CSV" : "Show CSV"}</button></div>
      ${ui.exportOpen ? `<div class="field" style="margin-bottom:12px"><textarea class="input csv" id="csvOut" readonly aria-label="CSV export">${esc(csv())}</textarea><div class="actions"><button class="btn small primary" type="button" data-act="copyCsv">Copy CSV</button></div></div>` : ""}
      <div class="pref">${ui.confirm === "reset" ? `<span class="txt">Replace everything with the demo data?</span><div class="actions" data-return="askReset"><button class="btn small danger solid" type="button" data-act="reset">Reset</button><button class="btn small" type="button" data-act="cancelConfirm">Cancel</button></div>` : `<span class="txt">Reset demo data<small>Puts back the sample subjects and plan.</small></span><button class="btn small danger" type="button" data-act="askReset">Reset</button>`}</div>
    </section>
  </div>`;
  }

  // src/views/revise.ts
  function viewRevise() {
    const due = dueList(), up = upcomingList(), recent = recentList(), week = weekDays();
    const weekRev = allTopics().filter((x) => x.t.lastReviewed !== null && week.includes(x.t.lastReviewed)).length;
    const row = ({ t, s }, btn) => {
      const [k, txt] = topicStatus(t);
      const last = t.lastReviewed ? `last reviewed ${ago(t.lastReviewed)}` : `learned ${t.doneOn ? ago(t.doneOn) : ""}`;
      return `<li class="rev"><i class="dot" style="--c:var(--${s.color})"></i><div class="rev-main"><strong>${esc(t.name)}</strong><span class="rev-meta">${esc(s.name)} \xB7 ${ordinal(t.reviews + 1)} review \xB7 ${last}${k === "bad" ? ` <span class="chip bad">${txt}</span>` : ""}</span></div>${btn}</li>`;
    };
    const groups = /* @__PURE__ */ new Map();
    up.forEach((x) => {
      const d = x.t.nextReview ?? "";
      groups.set(d, [...groups.get(d) ?? [], x]);
    });
    const reviseBtn = (x, label, primary) => `<button class="btn small${primary ? " primary" : ""}" type="button" data-act="revise" data-id="${esc(x.t.id)}">${label}</button>`;
    return `<div class="page-head"><div><h1>Revise</h1><p class="sub">Each topic comes back for a quick review, with longer gaps each time you remember it.</p>
    <div class="ladder" aria-label="Review schedule"><span class="chip">Learn</span>${LADDER.map((n) => `<span class="arrow">\u2192</span><span class="chip">${plural(n, "day")}</span>`).join("")}</div></div></div>
    <div class="summary"><div class="card"><strong class="num">${due.length}</strong><span>Due now</span></div><div class="card"><strong class="num">${up.length}</strong><span>Next 3 days</span></div><div class="card"><strong class="num">${weekRev}</strong><span>Revised this week</span></div></div>
    <div class="stack">
      <section class="card" aria-labelledby="dueH"><div class="card-head"><h2 id="dueH">Due now</h2><span class="meta">${plural(due.length, "topic")}</span></div>
        ${due.length ? `<ul class="rev-list">${due.map((x) => row(x, reviseBtn(x, "Mark revised", true))).join("")}</ul>` : '<p class="empty">Nothing due. Nice work.</p>'}</section>
      <section class="card" aria-labelledby="upH"><div class="card-head"><h2 id="upH">Coming up</h2><span class="meta">Next 3 days</span></div>
        ${up.length ? [...groups].map(([d, xs]) => `<p class="date-group">${esc(cap(relShort(d)))} \xB7 ${esc(monthDay(d))}</p><ul class="rev-list">${xs.map((x) => row(x, reviseBtn(x, "Review early", false))).join("")}</ul>`).join("") : '<p class="empty">Nothing scheduled in the next 3 days.</p>'}</section>
      <section class="card" aria-labelledby="reH"><div class="card-head"><h2 id="reH">Recently revised</h2><span class="meta">Last 3 days</span></div>
        ${recent.length ? `<ul class="rev-list">${recent.map(({ t, s }) => `<li class="rev"><i class="dot" style="--c:var(--${s.color})"></i><div class="rev-main"><strong>${esc(t.name)}</strong><span class="rev-meta">${esc(s.name)} \xB7 reviewed ${t.lastReviewed ? ago(t.lastReviewed) : ""}</span></div><span class="chip good">Next ${t.nextReview ? esc(relShort(t.nextReview)) : ""}</span></li>`).join("")}</ul>` : '<p class="empty">Topics you revise show up here.</p>'}</section>
    </div>`;
  }

  // src/views/subject.ts
  function viewSubject(s) {
    const x = subjectStats(s), e = examFor(s.id);
    const examHtml = ui.examForm ? `<form class="form" data-form="exam" data-return="editExam" novalidate style="margin:0">
      <div class="row"><label class="field"><span>Exam name</span><input class="input" id="f-ename" name="ename" value="${esc(e ? e.name : s.name + " exam")}"></label>
      <label class="field"><span>Date</span><input class="input" type="date" id="f-edate" name="edate" min="${TODAY}" value="${e ? e.date : ""}"></label></div>
      ${ui.errors.exam ? `<p class="err" role="alert">${ui.errors.exam}</p>` : ""}
      <div class="actions"><button class="btn primary" type="submit">Save exam</button><button class="btn" type="button" data-act="cancelExam">Cancel</button></div></form>` : e ? `<div class="exam-line"><div class="txt"><strong>${esc(e.name)} \xB7 ${esc(dayShort(e.date))}</strong><span style="color:var(--muted)">${plural(diff(TODAY, e.date), "day")} to go. ${pace(e)}</span></div><div class="actions"><button class="btn small" type="button" data-act="editExam">Edit</button><button class="btn small danger" type="button" data-act="removeExam">Remove</button></div></div>` : `<div class="exam-line"><div class="txt"><strong>No exam date</strong><span style="color:var(--muted)">Add one to see how many topics a week you need.</span></div><button class="btn small" type="button" data-act="editExam">\uFF0B Add exam</button></div>`;
    const chapters = s.chapters.map((c) => {
      const cx = stats(c.topics), open = !ui.collapsed.has(c.id), cid = esc(c.id);
      return `<section class="card chapter" style="--c:var(--${s.color})">
      <button class="chapter-head" type="button" data-act="chapter" data-id="${cid}" aria-expanded="${open}" aria-controls="tl-${cid}">${ICONS.chev}<h3 aria-level="2">${esc(c.name)}</h3><span class="count num">${cx.done}/${cx.total}</span><span class="progress"><span style="width:${cx.pct}%"></span></span></button>
      <div id="tl-${cid}" ${open ? "" : "hidden"}>
        ${c.topics.length ? `<ul class="topics">${c.topics.map((t) => {
        const [k, txt] = topicStatus(t), tid = esc(t.id);
        return `<li class="topic ${t.done ? "done" : ""}">
          <label class="topic-label" for="tp-${tid}"><input type="checkbox" class="check" id="tp-${tid}" name="tp-${tid}" data-change="topic" data-id="${tid}" ${t.done ? "checked" : ""}><span class="topic-name">${esc(t.name)}</span></label>
          <span class="topic-end"><span class="chip ${k}">${txt}</span><button class="icon-btn" type="button" data-act="delTopic" data-id="${tid}" aria-label="Delete ${esc(t.name)}">\xD7</button></span></li>`;
      }).join("")}</ul>` : '<p class="empty">No topics in this chapter yet.</p>'}
        <form class="add-inline-wrap" data-form="addTopic" data-ch="${cid}" novalidate><div class="add-inline"><input class="input" id="nt-${cid}" name="nt-${cid}" placeholder="Add a topic to ${esc(c.name)}" aria-label="New topic in ${esc(c.name)}" autocomplete="off"><button class="btn" type="submit">Add</button></div>
        ${ui.errors["nt-" + c.id] ? `<p class="err" role="alert">${ui.errors["nt-" + c.id]}</p>` : ""}</form>
      </div></section>`;
    }).join("");
    const confirm = ui.confirm === "subject";
    return `<a class="link back" href="${TAB_HREF.subjects}">\u2190 All subjects</a>
    <div class="detail-head" style="--c:var(--${s.color})">
      <div class="detail-title"><i class="dot"></i><h1>${esc(s.name)}</h1></div>
      <div class="detail-stats"><span class="big-pct num" style="color:var(--ink)">${x.pct}%</span><span class="num">${x.done} of ${x.total} topics \xB7 ${plural(s.chapters.length, "chapter")}</span></div>
      <div class="progress"><span style="width:${x.pct}%"></span></div>
    </div>
    <div class="card" style="margin-bottom:12px">${examHtml}</div>
    <div class="stack">${chapters}
      <form class="card" data-form="addChapter" novalidate style="padding:0"><div class="add-inline" style="border:0"><input class="input" id="f-chapter" name="chapter" placeholder="New chapter name" aria-label="New chapter name" autocomplete="off"><button class="btn" type="submit">\uFF0B Chapter</button></div>
      ${ui.errors.chapter ? `<p class="err" role="alert" style="padding:0 14px 12px">${ui.errors.chapter}</p>` : ""}</form>
    </div>
    <div class="danger-zone">${confirm ? `<p>Delete ${esc(s.name)} and its ${plural(x.total, "topic")}? Its tasks and exam go too.</p><div class="actions" data-return="askDeleteSubject"><button class="btn danger solid" type="button" data-act="deleteSubject">Delete subject</button><button class="btn" type="button" data-act="cancelConfirm">Keep it</button></div>` : `<p>Remove this subject and everything in it.</p><button class="btn danger" type="button" data-act="askDeleteSubject">Delete subject</button>`}</div>`;
  }

  // src/views/subjects.ts
  function viewSubjects() {
    const all = allStats(), adding = ui.page === "addSubject";
    return `<div class="page-head"><div><h1>Subjects</h1><p class="sub">${plural(state.subjects.length, "subject")} \xB7 ${all.done} of ${all.total} topics done</p></div>
    ${adding ? "" : `<a class="btn primary" href="${ADD_SUBJECT_HREF}">\uFF0B Add subject</a>`}</div>
    ${adding ? addSubjectForm() : ""}
    <div class="subject-list">${state.subjects.length ? state.subjects.map((s) => {
      const x = subjectStats(s), e = examFor(s.id);
      return `<a class="card subject-row" href="${esc(subjectHref(s.id))}" style="--c:var(--${s.color})"><i class="dot"></i><h2>${esc(s.name)}</h2><span class="pct num">${x.pct}%</span>
        <span class="meta"><span class="num">${x.done} of ${x.total} topics</span>${e ? `<span class="chip accent">Exam in ${plural(diff(TODAY, e.date), "day")}</span>` : ""}</span>
        <span class="progress"><span style="width:${x.pct}%"></span></span></a>`;
    }).join("") : '<div class="card empty">No subjects yet. Add your first subject and paste in its topics.</div>'}</div>`;
  }
  function addSubjectForm() {
    const used = state.subjects.map((s) => s.color);
    const color = ui.newColor || COLORS.find((c) => !used.includes(c)) || "c1";
    ui.newColor = color;
    return `<form class="card form" data-form="addSubject" novalidate style="margin:0 0 12px">
    <h2>New subject</h2>
    <label class="field"><span>Name</span><input class="input" id="f-sname" name="sname" maxlength="60" placeholder="e.g. Biology" autocomplete="off"></label>
    <div class="field"><span id="scL">Colour</span><div class="swatches" role="radiogroup" aria-labelledby="scL">${COLORS.map((c, i) => `<input type="radio" name="scolor" id="sc-${c}" value="${c}" data-change="scolor" ${c === color ? "checked" : ""}><label for="sc-${c}" style="--c:var(--${c})" title="Colour ${i + 1}"><span style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Colour ${i + 1}</span></label>`).join("")}</div></div>
    <label class="field"><span>Topics (optional)</span><textarea class="input" id="f-slist" name="slist" placeholder="# Cells&#10;Cell structure&#10;Cell division&#10;# Genetics&#10;DNA and genes"></textarea><small>One topic per line. Start a line with # to begin a chapter.</small></label>
    ${ui.errors.subject ? `<p class="err" role="alert">${ui.errors.subject}</p>` : ""}
    <div class="actions"><button class="btn primary" type="submit">Create subject</button><a class="btn" href="${TAB_HREF.subjects}">Cancel</a></div>
  </form>`;
  }

  // src/views/today.ts
  function viewToday() {
    const day = ui.day, isToday = day === TODAY, future = day > TODAY, list2 = tasksOn(day), done = list2.filter((k) => k.done);
    const goal = state.settings.goal, dd = diff(TODAY, day);
    const title = isToday ? "Today" : dd === 1 ? "Tomorrow" : dd === -1 ? "Yesterday" : fmt(day, { weekday: "long" });
    let goalHtml;
    if (isToday) {
      const met = done.length >= goal;
      const note = met ? "Daily goal reached. Anything more is a bonus." : list2.length < goal ? `${goal - done.length} more to reach your goal. Plan ${goal - list2.length} more ${goal - list2.length === 1 ? "task" : "tasks"} to get there.` : `${goal - done.length} more to reach your daily goal.`;
      goalHtml = `<div class="goal ${met ? "met" : ""}"><div class="goal-line"><strong class="num">${done.length} of ${goal} tasks done</strong><span class="meta">Daily goal</span></div><div class="progress" role="progressbar" aria-label="Daily goal" aria-valuemin="0" aria-valuemax="${goal}" aria-valuenow="${Math.min(done.length, goal)}"><span style="width:${Math.min(100, done.length / goal * 100)}%"></span></div><p class="goal-note">${note}</p></div>`;
    } else {
      goalHtml = `<div class="goal"><div class="goal-line"><strong class="num">${list2.length ? `${done.length} of ${plural(list2.length, "task")} done` : "No tasks yet"}</strong></div>${future ? '<p class="goal-note">You can tick tasks off on the day.</p>' : ""}</div>`;
    }
    const rows = list2.map((k) => {
      const f = findTopic(k.topicId);
      if (!f) return "";
      const hint = k.type === "learn" && !k.done && f.t.done ? " \xB7 already done" : "";
      return `<li class="task ${k.done ? "done" : ""}">
      <label class="task-main" for="cb-${esc(k.id)}">
        <span class="task-check"><input type="checkbox" class="check" id="cb-${esc(k.id)}" name="cb-${esc(k.id)}" data-change="task" data-id="${esc(k.id)}" ${k.done ? "checked" : ""} ${future ? "disabled" : ""}></span>
        <span class="task-time num">${fmtTime(k.time)}</span>
        <span class="task-text"><span class="task-title">${esc(f.t.name)}</span><span class="task-meta"><i class="dot" style="--c:var(--${f.s.color})"></i>${k.type === "learn" ? "Learn" : "Review"} \xB7 ${esc(f.s.name)} \xB7 ${k.minutes} min${hint}</span></span>
      </label>
      <button class="icon-btn" type="button" data-act="delTask" data-id="${esc(k.id)}" aria-label="Remove ${esc(f.t.name)} from the plan">\xD7</button></li>`;
    }).join("");
    const doneMin = done.reduce((n, k) => n + k.minutes, 0), leftMin = list2.filter((k) => !k.done).reduce((n, k) => n + k.minutes, 0);
    const plan = `<section class="card" aria-labelledby="planH">
    <div class="card-head"><h2 id="planH">Plan</h2><span class="meta">${plural(list2.length, "task")}</span></div>
    ${goalHtml}
    ${list2.length ? `<ul class="tasks">${rows}</ul>` : `<p class="empty">Nothing planned for ${isToday ? "today" : esc(dayLong(day))}.</p>`}
    ${ui.addTask ? addTaskForm() : ""}
    <div class="plan-foot"><span class="num">${fmtMin(doneMin)} done${leftMin ? ` \xB7 ${fmtMin(leftMin)} left` : ""}</span>${ui.addTask ? "" : `<button class="btn small primary" type="button" data-act="addTask">\uFF0B Add task</button>`}</div>
  </section>`;
    const days = weekDays(), vals = days.map((d) => d > TODAY ? null : minutesOn(d));
    const max = Math.max(60, ...vals.filter((v) => v !== null));
    const total = vals.reduce((n, v) => n + (v || 0), 0), st = streak();
    const label = days.map((d, i) => `${fmt(d, { weekday: "long" })} ${vals[i] === null ? "not yet" : vals[i] + " minutes"}`).join(", ");
    const week = `<section class="card" aria-labelledby="weekH">
    <div class="week-top"><h2 id="weekH">This week</h2><span class="streak num">${st}-day streak</span></div>
    <div class="bars" role="img" aria-label="Minutes studied. ${label}">${days.map((d, i) => {
      const v = vals[i];
      return `<div class="bar-col ${d === TODAY ? "today" : ""} ${v === null ? "future" : ""}"><span class="bar-val num">${v === null ? "" : v}</span><div class="bar-track"><div class="bar-fill" style="height:${v === null ? 100 : Math.max(3, v / max * 100)}%"></div></div><span class="bar-day">${wkShort(d)}</span></div>`;
    }).join("")}</div>
    <div class="week-foot"><span>Minutes per day</span><span><strong class="num">${fmtMin(total)}</strong> this week</span></div>
  </section>`;
    const due = dueList();
    const rev = `<section class="card" aria-labelledby="revH">
    <div class="card-head"><h2 id="revH">Revision</h2><span class="meta">${due.length ? plural(due.length, "topic") + " due" : "All caught up"}</span></div>
    ${due.length ? `<ul class="mini-list">${due.slice(0, 3).map(({ t, s }) => {
      const [k, txt] = topicStatus(t);
      return `<li><i class="dot" style="--c:var(--${s.color})"></i><span class="grow">${esc(t.name)}</span><span class="chip ${k}">${txt}</span></li>`;
    }).join("")}</ul>` : '<p class="goal-note">Topics come back here a day after you learn them.</p>'}
    <a class="link" href="${TAB_HREF.revise}">${due.length > 3 ? `See all ${due.length} in Revise` : "Open Revise"} \u2192</a>
  </section>`;
    const ex = nextExam();
    const exam2 = `<section class="card" aria-labelledby="exH"><div class="card-head"><h2 id="exH">Next exam</h2>${ex ? `<span class="meta">${esc(dayShort(ex.date))}</span>` : ""}</div>
    ${ex ? `<p><strong>${esc(ex.name)}</strong></p><div class="exam-days"><strong class="num">${diff(TODAY, ex.date)}</strong><span>days to go</span></div><p class="goal-note">${pace(ex)}</p>` : `<p class="goal-note">No exam dates yet. Add one from a subject page.</p>`}
  </section>`;
    const all = allStats();
    const syl = `<section class="card" aria-labelledby="syH"><div class="card-head"><h2 id="syH">Syllabus</h2><a class="link" href="${TAB_HREF.subjects}">All subjects \u2192</a></div>
    <div style="display:flex;align-items:baseline;gap:10px;margin-bottom:6px"><span class="big-pct num">${all.pct}%</span><span class="meta" style="color:var(--muted);font-size:14px">${all.done} of ${all.total} topics done</span></div>
    <ul class="mini-list">${state.subjects.map((s) => {
      const x = subjectStats(s);
      return `<li><a class="subj-btn" href="${esc(subjectHref(s.id))}"><i class="dot" style="--c:var(--${s.color})"></i><span class="grow">${esc(s.name)}</span><span class="progress" style="--c:var(--${s.color})"><span style="width:${x.pct}%;background:var(--c)"></span></span><span class="num" style="width:40px;text-align:right">${x.pct}%</span></a></li>`;
    }).join("")}</ul>
  </section>`;
    return `<div class="page-head"><div><p class="eyebrow">${esc(dayLong(day))}</p><h1>${title}</h1></div>
    <div class="day-switch"><button class="btn" type="button" data-act="day" data-n="-1" aria-label="Previous day">\u2039</button><button class="btn" type="button" data-act="day" data-n="0" ${isToday ? 'aria-current="date"' : ""}>Today</button><button class="btn" type="button" data-act="day" data-n="1" aria-label="Next day">\u203A</button></div></div>
    <div class="today-grid"><div class="stack">${plan}</div><div class="stack">${week}${rev}${exam2}${syl}</div></div>`;
  }
  function addTaskForm() {
    const type = ui.taskType;
    const groups = state.subjects.map((s) => {
      const opts = s.chapters.flatMap((c) => c.topics.filter((t) => type === "learn" ? !t.done : t.done).map((t) => `<option value="${esc(t.id)}">${esc(t.name)}</option>`));
      return opts.length ? `<optgroup label="${esc(s.name)}">${opts.join("")}</optgroup>` : "";
    }).join("");
    return `<form class="form" data-form="addTask" data-return="addTask" novalidate>
    <div class="field"><span id="ttL">Type</span><div class="seg" role="radiogroup" aria-labelledby="ttL">
      <input type="radio" name="ttype" id="tt-learn" value="learn" data-change="taskType" ${type === "learn" ? "checked" : ""}><label for="tt-learn">Learn</label>
      <input type="radio" name="ttype" id="tt-review" value="review" data-change="taskType" ${type === "review" ? "checked" : ""}><label for="tt-review">Review</label></div></div>
    <label class="field"><span>Topic</span><select class="input" id="f-topic" name="topic"><option value="">Choose a topic</option>${groups}</select><small>${type === "learn" ? "Topics you haven\u2019t finished yet." : "Topics you\u2019ve already learned."}</small></label>
    <div class="row"><label class="field"><span>Time</span><input class="input" type="time" id="f-time" name="time" value="17:00"></label>
      <label class="field"><span>Minutes</span><input class="input" type="number" id="f-min" name="min" value="25" min="5" max="240" step="5" inputmode="numeric"></label></div>
    ${ui.errors.task ? `<p class="err" role="alert">${ui.errors.task}</p>` : ""}
    <div class="actions"><button class="btn primary" type="submit">Add to ${ui.day === TODAY ? "today" : esc(relShort(ui.day))}</button><button class="btn" type="button" data-act="cancelTask">Cancel</button></div>
  </form>`;
  }

  // src/render.ts
  function focusKey(el2) {
    const d = el2.dataset;
    return el2.id || d.fk || (d.act ? d.act + (d.id || d.n || "") : null);
  }
  function render() {
    const view = document.getElementById("view");
    if (!view) return;
    let html;
    switch (ui.page) {
      case "today":
        html = viewToday();
        break;
      case "subjects":
      case "addSubject":
        html = viewSubjects();
        break;
      case "revise":
        html = viewRevise();
        break;
      case "preferences":
        html = viewPreferences();
        break;
      case "subject": {
        const s = findSubject(ui.subjectId);
        if (!s) {
          location.replace(TAB_HREF.subjects);
          return;
        }
        document.title = `${s.name} \xB7 StudyTrack`;
        html = viewSubject(s);
        break;
      }
    }
    const active = document.activeElement instanceof HTMLElement && view.contains(document.activeElement) ? document.activeElement : null;
    const fk = active ? focusKey(active) : null;
    const returnTo = active?.closest("[data-return]")?.dataset.return ?? null;
    const keys = active ? [...view.querySelectorAll("[data-fk],input[id],select[id],textarea[id]")].map(focusKey) : [];
    const at = active ? keys.indexOf(fk) : -1;
    const drafts = {};
    view.querySelectorAll("input[id],select[id],textarea[id]").forEach((el2) => {
      if (el2 instanceof HTMLInputElement && (el2.type === "checkbox" || el2.type === "radio") || el2 instanceof HTMLTextAreaElement && el2.readOnly || el2.dataset.change) return;
      drafts[el2.id] = el2.value;
    });
    view.innerHTML = html;
    for (const [id, value] of Object.entries(drafts)) {
      const el2 = document.getElementById(id);
      if (!el2) continue;
      if (el2 instanceof HTMLSelectElement && ![...el2.options].some((o) => o.value === value)) continue;
      el2.value = value;
    }
    view.querySelectorAll("[data-act]").forEach((el2) => {
      el2.dataset.fk = focusKey(el2) ?? "";
    });
    if (active) {
      const find = (k) => k ? document.getElementById(k) ?? view.querySelector(`[data-fk="${CSS.escape(k)}"]`) : null;
      const typing = (x) => x instanceof HTMLTextAreaElement || x instanceof HTMLInputElement && x.type !== "checkbox" && x.type !== "radio";
      const nearby = at < 0 ? [] : [...keys.slice(at + 1), ...keys.slice(0, at).reverse()];
      const el2 = find(fk) ?? find(returnTo) ?? nearby.map(find).find((x) => x && !typing(x)) ?? null;
      el2?.focus({ preventScroll: true });
    }
    renderNav();
  }

  // src/toast.ts
  var FLASH_KEY = "studytrack-flash";
  var timer;
  var el = (id) => {
    const e = document.getElementById(id);
    if (!e) throw new Error(`#${id} is missing from the page`);
    return e;
  };
  function hideToast() {
    el("toast").classList.remove("show");
  }
  function toast(msg, undo) {
    const button = el("toastUndo");
    el("toastMsg").textContent = msg;
    button.hidden = !undo;
    button.onclick = undo ? () => {
      undo();
      hideToast();
    } : null;
    el("toast").classList.add("show");
    window.clearTimeout(timer);
    timer = window.setTimeout(hideToast, undo ? 6e3 : 2600);
  }
  function flash(msg, undo) {
    try {
      sessionStorage.setItem(FLASH_KEY, JSON.stringify({ msg, undo }));
    } catch {
    }
  }
  function showFlash(onUndo) {
    let f = null;
    try {
      const raw = sessionStorage.getItem(FLASH_KEY);
      sessionStorage.removeItem(FLASH_KEY);
      if (raw) f = JSON.parse(raw);
    } catch {
    }
    if (!f) return;
    const snap = f.undo;
    toast(f.msg, snap ? () => onUndo(snap) : void 0);
  }

  // src/actions.ts
  var byId = (id) => document.getElementById(id);
  var newTopic = (name) => ({ id: uid("t"), name, done: false, doneOn: null, reviews: 0, lastReviewed: null, nextReview: null });
  function commit() {
    save();
    render();
  }
  function withUndo(change, msg) {
    const snap = snapshot();
    const result = change();
    commit();
    toast(typeof msg === "function" ? msg(result) : msg, () => {
      restore(snap);
      commit();
      toast("Undone");
    });
  }
  var focusAct = (act) => document.querySelector(`#view [data-act="${act}"]`)?.focus();
  function closeForms() {
    ui.addTask = false;
    ui.examForm = false;
    ui.confirm = null;
    ui.errors = {};
  }
  function syncDayToUrl() {
    const url = ui.day === TODAY ? location.pathname : `${location.pathname}?day=${ui.day}`;
    history.replaceState(null, "", url);
  }
  var clickActions = {
    day: (d) => {
      ui.day = d.n === "0" ? TODAY : addDays(ui.day, Number(d.n));
      ui.addTask = false;
      ui.errors = {};
      syncDayToUrl();
      render();
    },
    addTask: () => {
      ui.addTask = true;
      ui.errors = {};
      render();
      byId("f-topic")?.focus();
    },
    cancelTask: () => {
      ui.addTask = false;
      ui.errors = {};
      render();
    },
    delTask: (d) => withUndo(() => {
      const k = state.tasks.find((k2) => k2.id === d.id);
      if (k) setTaskDone(k, false);
      state.tasks = state.tasks.filter((x) => x.id !== d.id);
    }, "Task removed"),
    chapter: (d) => {
      const id = d.id ?? "";
      if (ui.collapsed.has(id)) ui.collapsed.delete(id);
      else ui.collapsed.add(id);
      render();
    },
    delTopic: (d) => {
      const f = findTopic(d.id ?? "");
      if (!f) return;
      withUndo(() => {
        f.c.topics = f.c.topics.filter((t) => t.id !== f.t.id);
        state.tasks = state.tasks.filter((k) => k.topicId !== f.t.id);
      }, `${f.t.name} deleted`);
    },
    editExam: () => {
      ui.examForm = true;
      ui.errors = {};
      render();
      byId("f-edate")?.focus();
    },
    cancelExam: () => {
      ui.examForm = false;
      ui.errors = {};
      render();
    },
    removeExam: () => withUndo(() => {
      state.exams = state.exams.filter((e) => e.subjectId !== ui.subjectId);
    }, "Exam removed"),
    askDeleteSubject: () => {
      ui.confirm = "subject";
      render();
      focusAct("cancelConfirm");
    },
    cancelConfirm: () => {
      ui.confirm = null;
      render();
    },
    deleteSubject: () => {
      const s = findSubject(ui.subjectId);
      if (!s) return;
      const snap = snapshot();
      const ids = new Set(s.chapters.flatMap((c) => c.topics.map((t) => t.id)));
      state.subjects = state.subjects.filter((x) => x.id !== s.id);
      state.tasks = state.tasks.filter((k) => !ids.has(k.topicId));
      state.exams = state.exams.filter((e) => e.subjectId !== s.id);
      save();
      flash(`${s.name} deleted`, snap);
      location.href = TAB_HREF.subjects;
    },
    revise: (d) => {
      const f = findTopic(d.id ?? "");
      if (!f) return;
      withUndo(() => {
        const k = state.tasks.find((k2) => k2.date === TODAY && k2.topicId === f.t.id && k2.type === "review" && !k2.done);
        if (k) setTaskDone(k, true);
        else review(f.t, TODAY);
      }, () => `${f.t.name} revised. Next review ${f.t.nextReview ? relPhrase(f.t.nextReview) : "soon"}.`);
    },
    weekStart: () => {
      state.settings.weekStartsMonday = !state.settings.weekStartsMonday;
      commit();
    },
    exportCsv: () => {
      ui.exportOpen = !ui.exportOpen;
      render();
    },
    copyCsv: () => {
      const ta = byId("csvOut");
      if (!ta) return;
      const selectInstead = () => {
        ta.focus();
        ta.select();
        toast("Text selected. Press Ctrl+C or \u2318C to copy.");
      };
      if (navigator.clipboard) navigator.clipboard.writeText(ta.value).then(() => toast("CSV copied"), selectInstead);
      else selectInstead();
    },
    askReset: () => {
      ui.confirm = "reset";
      render();
      focusAct("cancelConfirm");
    },
    reset: () => {
      setState(seed());
      Object.assign(ui, { day: TODAY, confirm: null, addTask: false, exportOpen: false, examForm: false, errors: {} });
      ui.collapsed.clear();
      commit();
      toast("Demo data restored");
    }
  };
  function onClick(e) {
    const el2 = e.target instanceof Element ? e.target.closest("[data-act]") : null;
    if (!el2 || el2 instanceof HTMLButtonElement && el2.disabled) return;
    const handler = clickActions[el2.dataset.act ?? ""];
    if (!handler) return;
    e.preventDefault();
    handler(el2.dataset, el2);
  }
  function onChange(e) {
    const el2 = e.target;
    if (!(el2 instanceof HTMLInputElement || el2 instanceof HTMLSelectElement)) return;
    switch (el2.dataset.change) {
      case "task": {
        const k = state.tasks.find((k2) => k2.id === el2.dataset.id);
        if (!k || k.date > TODAY || !(el2 instanceof HTMLInputElement)) return;
        setTaskDone(k, el2.checked);
        commit();
        break;
      }
      case "topic": {
        const f = findTopic(el2.dataset.id ?? "");
        if (!f || !(el2 instanceof HTMLInputElement)) return;
        if (el2.checked) {
          setTopicDone(f.t, true);
          commit();
        } else withUndo(() => setTopicDone(f.t, false), `${f.t.name} moved back to not started`);
        break;
      }
      case "taskType":
        ui.taskType = el2.value;
        render();
        break;
      case "scolor":
        ui.newColor = el2.value;
        break;
      case "goal":
        state.settings.goal = Number(el2.value);
        commit();
        break;
    }
  }
  var submitActions = {
    addTask: () => {
      const topic2 = byId("f-topic"), time = byId("f-time")?.value ?? "";
      const minutes = Number(byId("f-min")?.value);
      if (!topic2?.value) ui.errors.task = "Choose a topic.";
      else if (!time) ui.errors.task = "Set a start time.";
      else if (!(minutes >= 5 && minutes <= 240)) ui.errors.task = "Use between 5 and 240 minutes.";
      const f = topic2 ? findTopic(topic2.value) : null;
      if (ui.errors.task || !topic2 || !f) return render();
      state.tasks.push({ id: uid("k"), date: ui.day, time, topicId: topic2.value, type: ui.taskType, minutes, done: false, prev: null });
      topic2.value = "";
      ui.addTask = false;
      commit();
      toast(`${f.t.name} added to ${ui.day === TODAY ? "today" : relShort(ui.day)}`);
    },
    addSubject: () => {
      const nameEl = byId("f-sname"), listEl = byId("f-slist");
      const name = nameEl?.value.trim() ?? "";
      if (!name) ui.errors.subject = "Give the subject a name.";
      else if (state.subjects.some((s2) => s2.name.toLowerCase() === name.toLowerCase())) ui.errors.subject = `You already have a subject called ${esc(name)}.`;
      if (ui.errors.subject) return render();
      const chapters = [];
      let current = null, count = 0;
      for (const line of (listEl?.value ?? "").split("\n").map((l) => l.trim()).filter(Boolean)) {
        if (line.startsWith("#")) {
          const n = line.replace(/^#+/, "").trim();
          if (n) {
            current = { id: uid("ch"), name: n, topics: [] };
            chapters.push(current);
          }
          continue;
        }
        if (!current) {
          current = { id: uid("ch"), name: "Topics", topics: [] };
          chapters.push(current);
        }
        if (!current.topics.some((t) => t.name.toLowerCase() === line.toLowerCase())) {
          current.topics.push(newTopic(line));
          count++;
        }
      }
      if (!chapters.length) chapters.push({ id: uid("ch"), name: "Topics", topics: [] });
      const s = { id: uid("s"), name, color: ui.newColor || "c4", chapters };
      state.subjects.push(s);
      save();
      flash(`${name} added with ${plural(count, "topic")}`);
      location.href = subjectHref(s.id);
    },
    addTopic: (form) => {
      const chId = form.dataset.ch ?? "", key = "nt-" + chId, input = byId(key);
      const s = findSubject(ui.subjectId), chapter2 = s?.chapters.find((c) => c.id === chId);
      const name = input?.value.trim() ?? "";
      if (!s || !chapter2 || !input) return;
      if (!name) ui.errors[key] = "Type a topic name first.";
      else if (s.chapters.some((c) => c.topics.some((t) => t.name.toLowerCase() === name.toLowerCase()))) ui.errors[key] = `${esc(s.name)} already has ${esc(name)}.`;
      if (ui.errors[key]) return render();
      chapter2.topics.push(newTopic(name));
      input.value = "";
      commit();
    },
    addChapter: () => {
      const input = byId("f-chapter"), s = findSubject(ui.subjectId);
      const name = input?.value.trim() ?? "";
      if (!s || !input) return;
      if (!name) ui.errors.chapter = "Type a chapter name first.";
      else if (s.chapters.some((c2) => c2.name.toLowerCase() === name.toLowerCase())) ui.errors.chapter = "That chapter already exists.";
      if (ui.errors.chapter) return render();
      const c = { id: uid("ch"), name, topics: [] };
      s.chapters.push(c);
      input.value = "";
      commit();
      byId("nt-" + c.id)?.focus();
    },
    exam: () => {
      const name = byId("f-ename")?.value.trim() ?? "", date2 = byId("f-edate")?.value ?? "";
      if (!name) ui.errors.exam = "Give the exam a name.";
      else if (!date2) ui.errors.exam = "Pick the exam date.";
      else if (date2 < TODAY) ui.errors.exam = "Pick a date from today onwards.";
      if (ui.errors.exam || !ui.subjectId) return render();
      state.exams = state.exams.filter((e) => e.subjectId !== ui.subjectId);
      state.exams.push({ id: uid("e"), subjectId: ui.subjectId, name, date: date2 });
      ui.examForm = false;
      commit();
      toast("Exam saved");
    }
  };
  function onSubmit(e) {
    const form = e.target;
    if (!(form instanceof HTMLFormElement)) return;
    const handler = submitActions[form.dataset.form ?? ""];
    if (!handler) return;
    e.preventDefault();
    ui.errors = {};
    handler(form);
  }
  function onKeydown(e) {
    if (e.key !== "Escape") return;
    if (ui.page === "addSubject") {
      location.href = TAB_HREF.subjects;
      return;
    }
    if (ui.addTask || ui.examForm || ui.confirm) {
      closeForms();
      render();
    } else hideToast();
  }
  function bindEvents() {
    document.addEventListener("click", onClick);
    document.addEventListener("change", onChange);
    document.addEventListener("submit", onSubmit);
    document.addEventListener("keydown", onKeydown);
  }

  // src/main.ts
  function reloadFromStorage() {
    setState(load());
    render();
  }
  function boot() {
    const { page, subjectId } = detectPage();
    ui.page = page;
    ui.subjectId = subjectId;
    if (page === "today") {
      const day = new URLSearchParams(location.search).get("day");
      if (day && isIsoDate(day)) ui.day = day;
    }
    render();
    if (page === "addSubject") document.getElementById("f-sname")?.focus();
    bindEvents();
    showFlash((snap) => {
      restore(snap);
      save();
      render();
      toast("Undone");
    });
    window.addEventListener("pageshow", (e) => {
      if (e.persisted) reloadFromStorage();
    });
    window.addEventListener("storage", (e) => {
      if (e.key === STORAGE_KEY) reloadFromStorage();
    });
    const onNewDay = () => {
      const was = TODAY;
      if (!refreshToday()) return;
      if (ui.day === was) ui.day = TODAY;
      render();
    };
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) onNewDay();
    });
    window.setInterval(onNewDay, 6e4);
  }
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js").catch(() => {
      });
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
