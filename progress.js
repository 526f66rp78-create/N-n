/* التقدّم: سجل المجموعات، أرقام قياسية، قياسات الجسم، صور قبل/بعد، نقاط وسلاسل وشارات */
(function () {
  "use strict";
  var U = Dola.util, el = U.el, UI = Dola.ui;
  var K = { sets: "dola.sets", trained: "dola.trained", wk: "dola.wk", body: "dola.body", photos: "dola.photos", seen: "dola.badges", heat: "dola.heat" };
  var NS = "http://www.w3.org/2000/svg";

  function load(k, d) { return U.store.get(k, d); }
  function dayDiff(a, b) { // عدد الأيام بين تاريخين yyyy-mm-dd
    var x = a.split("-"), y = b.split("-");
    return Math.round((Date.UTC(+y[0], +y[1] - 1, +y[2]) - Date.UTC(+x[0], +x[1] - 1, +x[2])) / 864e5);
  }
  function shortDate(k) { var p = k.split("-"); return +p[2] + "/" + +p[1]; }
  function num(v) { var n = parseFloat(String(v).replace(",", ".")); return isFinite(n) ? n : null; }

  /* ---------- بيانات ---------- */
  var P = Dola.prog = {};

  P.sets = function () { return load(K.sets, []); };
  P.exKey = function (name) { return U.norm(name).replace(/\s+/g, " ").trim(); };

  P.lastFor = function (key) {
    var a = P.sets();
    for (var i = a.length - 1; i >= 0; i--) if (a[i].k === key) return a[i];
    return null;
  };
  function maxBefore(key, day) { // أعلى وزن قبل اليوم ده
    var m = 0;
    P.sets().forEach(function (s) { if (s.k === key && s.d < day && s.w > m) m = s.w; });
    return m;
  }

  P.addSet = function (o) {
    var a = P.sets(), d = U.dayKey(), pr = false;
    var prev = maxBefore(o.k, d);
    if (o.w > 0 && prev > 0 && o.w > prev) {
      pr = !a.some(function (s) { return s.k === o.k && s.d === d && s.w > prev; }); // رقم قياسي واحد في اليوم للتمرين
    }
    var rec = { id: U.uid(), d: d, t: Date.now(), k: o.k, n: o.n, w: o.w || 0, r: o.r || 0, lib: o.lib || [] };
    a.push(rec); U.store.set(K.sets, a);
    P.touch(rec.lib);
    P.changed();
    return { rec: rec, pr: pr };
  };

  P.touch = function (libs, date) {
    var t = load(K.trained, {}), d = date || U.dayKey(), cur = t[d] || [];
    [].concat(libs || []).forEach(function (id) { if (cur.indexOf(id) < 0) cur.push(id); });
    t[d] = cur; U.store.set(K.trained, t);
  };

  P.workouts = function () { return load(K.wk, []); };
  P.finishWorkout = function (o) { // o: {day, name, dur, sets, vol}
    var a = P.workouts(), d = U.dayKey();
    var ex = a.filter(function (w) { return w.d === d && w.day === o.day; })[0];
    if (ex) { if (o.sets > 0) Object.assign(ex, o, { d: d, t: Date.now() }); }
    else a.push(Object.assign({ id: U.uid(), d: d, t: Date.now() }, o));
    U.store.set(K.wk, a); P.changed();
    return !ex;
  };

  P.body = function () { return load(K.body, []).sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : 0; }); };
  P.photos = function () { return load(K.photos, []); };

  /* ---------- حرارة العضلات (آخر مرة اتمرنت) ---------- */
  P.heat = function () {
    var out = {}, tr = load(K.trained, {}), ex = {}, today = U.dayKey();
    if (!Dola.data) return out;
    Dola.data.muscles.exercises.forEach(function (e) { ex[e.id] = e; });
    Object.keys(tr).forEach(function (d) {
      var days = dayDiff(d, today); if (days < 0) days = 0;
      tr[d].forEach(function (id) {
        var e = ex[id]; if (!e) return;
        e.primary.concat(e.secondary || []).forEach(function (h) { if (out[h] == null || days < out[h]) out[h] = days; });
      });
    });
    return out;
  };

  /* ---------- نقاط وسلاسل وشارات ---------- */
  function committedDays() {
    var s = {};
    P.sets().forEach(function (x) { s[x.d] = 1; });
    Object.keys(load(K.trained, {})).forEach(function (d) { s[d] = 1; });
    P.workouts().forEach(function (w) { s[w.d] = 1; });
    var lg = Dola.log.all(); Object.keys(lg).forEach(function (d) { if (lg[d] && lg[d].length) s[d] = 1; });
    return s;
  }
  function prCount() {
    var by = {}, n = 0; // k -> {d -> أعلى وزن}
    P.sets().forEach(function (s) { if (s.w > 0) { by[s.k] = by[s.k] || {}; if (!(by[s.k][s.d] >= s.w)) by[s.k][s.d] = s.w; } });
    Object.keys(by).forEach(function (k) {
      var best = 0;
      Object.keys(by[k]).sort().forEach(function (d) { var w = by[k][d]; if (best > 0 && w > best) n++; if (w > best) best = w; });
    });
    return n;
  }
  function streaks() {
    var days = committedDays(), today = new Date(), cur = 0, i, d;
    d = new Date(today);
    if (!days[U.dayKey(d)]) d.setDate(d.getDate() - 1);
    while (days[U.dayKey(d)]) { cur++; d.setDate(d.getDate() - 1); }
    var keys = Object.keys(days).sort(), best = 0, run = 0, prev = null;
    keys.forEach(function (k) { run = prev && dayDiff(prev, k) === 1 ? run + 1 : 1; if (run > best) best = run; prev = k; });
    return { cur: cur, best: best, today: !!days[U.dayKey()], total: keys.length };
  }
  function groupsTrained() {
    var tr = load(K.trained, {}), ex = {}, gOf = {}, seen = {};
    Dola.data.muscles.exercises.forEach(function (e) { ex[e.id] = e; });
    Object.keys(Dola.data.muscles.groups).forEach(function (g) { Object.keys(Dola.data.muscles.groups[g].heads).forEach(function (h) { gOf[h] = g; }); });
    Object.keys(tr).forEach(function (d) { tr[d].forEach(function (id) { var e = ex[id]; if (e) e.primary.forEach(function (h) { if (gOf[h]) seen[gOf[h]] = 1; }); }); });
    return Object.keys(seen).length;
  }
  var LEVELS = ["مبتدئ 🌱", "نشيط ⚡", "مثابر 💪", "قوي 🦾", "محترف 🔥", "بطل 🏅", "أسطورة 👑"];
  var BADGES = [
    ["first", "🎯", "أول مجموعة", "سجّلت أول مجموعة", function (s) { return s.sets >= 1; }],
    ["sets50", "💥", "50 مجموعة", "سجّلت 50 مجموعة", function (s) { return s.sets >= 50; }],
    ["sets200", "🦾", "200 مجموعة", "سجّلت 200 مجموعة", function (s) { return s.sets >= 200; }],
    ["wk1", "🏁", "أول تمرين كامل", "خلّصت يوم تمرين كامل", function (s) { return s.wk >= 1; }],
    ["wk10", "🔟", "10 تمارين", "خلّصت 10 أيام تمرين", function (s) { return s.wk >= 10; }],
    ["st3", "🔥", "3 أيام ورا بعض", "التزام 3 أيام", function (s) { return s.st.best >= 3; }],
    ["st7", "🔥🔥", "أسبوع ملتزم", "التزام 7 أيام ورا بعض", function (s) { return s.st.best >= 7; }],
    ["st14", "⚡", "14 يوم", "التزام أسبوعين", function (s) { return s.st.best >= 14; }],
    ["st30", "👑", "شهر كامل", "التزام 30 يوم", function (s) { return s.st.best >= 30; }],
    ["pr1", "🏆", "أول رقم قياسي", "كسرت وزنك القياسي", function (s) { return s.pr >= 1; }],
    ["pr5", "🥇", "5 أرقام قياسية", "كسرت 5 أرقام قياسية", function (s) { return s.pr >= 5; }],
    ["body1", "📏", "أول قياس", "سجّلت قياسات جسمك", function (s) { return s.body >= 1; }],
    ["food7", "🥗", "7 أيام أكل", "سجّلت أكلك 7 أيام", function (s) { return s.food >= 7; }],
    ["groups", "🧬", "جسم متكامل", "دربت 10 مجموعات عضلية مختلفة", function (s) { return s.groups >= 10; }]
  ];
  P.stats = function () {
    var sets = P.sets(), wk = P.workouts(), body = P.body(), lg = Dola.log.all();
    var food = Object.keys(lg).filter(function (d) { return lg[d] && lg[d].length; }).length;
    var s = { sets: sets.length, wk: wk.length, body: body.length, food: food, pr: prCount(), st: streaks(), groups: Dola.data ? groupsTrained() : 0 };
    s.points = s.sets * 5 + s.wk * 50 + s.pr * 25 + s.body * 10 + s.food * 20;
    s.level = Math.min(LEVELS.length - 1, Math.floor(s.points / 250));
    s.levelName = LEVELS[s.level];
    s.into = s.points - s.level * 250;
    s.max = s.level >= LEVELS.length - 1;
    s.badges = BADGES.map(function (b) { return { id: b[0], ic: b[1], ar: b[2], desc: b[3], got: !!b[4](s) }; });
    return s;
  };

  P.changed = function () {
    try {
      var s = P.stats(), seen = load(K.seen, []), fresh = s.badges.filter(function (b) { return b.got && seen.indexOf(b.id) < 0; });
      if (fresh.length) {
        U.store.set(K.seen, seen.concat(fresh.map(function (b) { return b.id; })));
        UI.toast("🏅 شارة جديدة: " + fresh[0].ic + " " + fresh[0].ar);
      }
      if (window.DolaBody && DolaBody.setHeat) DolaBody.setHeat(P.heat());
      if (Dola.mods.home && Dola.mods.home.refresh && Dola.current === "home") Dola.mods.home.refresh();
    } catch (e) { /* تجاهل */ }
  };

  /* ---------- رسم بياني SVG ---------- */
  function svg(tag, a) { var n = document.createElementNS(NS, tag); Object.keys(a || {}).forEach(function (k) { n.setAttribute(k, a[k]); }); return n; }
  function chart(pts, opt) {
    opt = opt || {};
    var W = 320, H = 170, L = 38, R = 12, T = 14, B = 26;
    var s = svg("svg", { viewBox: "0 0 " + W + " " + H, class: "pg-chart", role: "img", "aria-label": opt.label || "رسم بياني" });
    s.style.direction = "ltr";
    if (!pts.length) return s;
    var ys = pts.map(function (p) { return p.y; }), lo = Math.min.apply(null, ys), hi = Math.max.apply(null, ys);
    if (hi === lo) { hi += 1; lo = Math.max(0, lo - 1); }
    var padv = (hi - lo) * 0.15; lo = Math.max(0, lo - padv); hi += padv;
    function X(i) { return pts.length === 1 ? (L + W - R) / 2 : L + (W - L - R) * i / (pts.length - 1); }
    function Y(v) { return T + (H - T - B) * (1 - (v - lo) / (hi - lo)); }
    for (var g = 0; g <= 3; g++) {
      var v = lo + (hi - lo) * g / 3, y = Y(v);
      s.append(svg("line", { x1: L, x2: W - R, y1: y, y2: y, class: "pg-grid" }));
      var t = svg("text", { x: L - 5, y: y + 3.5, class: "pg-ax", "text-anchor": "end" }); t.textContent = U.fmt(v, hi - lo < 10 ? 1 : 0); s.append(t);
    }
    var d = pts.map(function (p, i) { return (i ? "L" : "M") + X(i).toFixed(1) + " " + Y(p.y).toFixed(1); }).join(" ");
    if (pts.length > 1) {
      s.append(svg("path", { d: d + " L" + X(pts.length - 1).toFixed(1) + " " + (H - B) + " L" + X(0).toFixed(1) + " " + (H - B) + " Z", class: "pg-area" }));
      s.append(svg("path", { d: d, class: "pg-line" }));
    }
    pts.forEach(function (p, i) {
      s.append(svg("circle", { cx: X(i), cy: Y(p.y), r: 4, class: "pg-dot" + (p.pr ? " pr" : "") }));
    });
    var step = Math.max(1, Math.ceil(pts.length / 5));
    pts.forEach(function (p, i) {
      if (i % step && i !== pts.length - 1) return;
      var t = svg("text", { x: X(i), y: H - 7, class: "pg-ax", "text-anchor": "middle" }); t.textContent = p.l; s.append(t);
    });
    return s;
  }

  /* ---------- واجهة تبويب التقدّم ---------- */
  var root, state = { ex: null, metric: "w", bm: "weight" };

  function exerciseList() {
    var m = {};
    P.sets().forEach(function (s) { if (!m[s.k]) m[s.k] = { k: s.k, n: s.n, c: 0 }; m[s.k].c++; m[s.k].n = s.n; });
    return Object.keys(m).map(function (k) { return m[k]; }).sort(function (a, b) { return b.c - a.c; });
  }
  function sessions(key) {
    var by = {}, order = [], runMax = 0;
    P.sets().filter(function (s) { return s.k === key; }).sort(function (a, b) { return a.t - b.t; }).forEach(function (s) {
      if (!by[s.d]) { by[s.d] = { d: s.d, w: 0, vol: 0, reps: 0, sets: 0, pr: false }; order.push(s.d); }
      var x = by[s.d]; x.sets++; x.reps += s.r; x.vol += (s.w > 0 ? s.w : 1) * s.r;
      if (s.w > x.w) x.w = s.w;
    });
    order.sort();
    return order.map(function (d) { var x = by[d]; x.pr = runMax > 0 && x.w > runMax; if (x.w > runMax) runMax = x.w; return x; });
  }

  function heroCard() {
    var s = P.stats();
    var pct = s.max ? 100 : Math.round(s.into / 250 * 100);
    var bar = el("i", {}); bar.style.width = pct + "%";
    return el("div", { class: "card pg-hero" },
      el("div", { class: "pg-top" },
        el("div", { class: "pg-lv" }, el("div", { class: "pg-lvn" }, "المستوى " + (s.level + 1)), el("b", {}, s.levelName)),
        el("div", { class: "pg-stat" }, el("b", {}, "🔥 " + s.st.cur), el("span", {}, "أيام ورا بعض")),
        el("div", { class: "pg-stat" }, el("b", {}, "⭐ " + U.fmt(s.points)), el("span", {}, "نقطة"))),
      el("div", { class: "prog" }, bar),
      el("div", { class: "muted small" }, s.max ? "وصلت لأعلى مستوى! 👑" : "باقي " + (250 - s.into) + " نقطة للمستوى الجاي"),
      el("div", { class: "pg-mini" },
        el("span", { class: "tag" }, "💪 " + s.sets + " مجموعة"), el("span", { class: "tag" }, "🏁 " + s.wk + " تمرين كامل"),
        el("span", { class: "tag" }, "🏆 " + s.pr + " رقم قياسي"), el("span", { class: "tag" }, "📅 أفضل سلسلة " + s.st.best)),
      el("div", { class: "muted small", style: "margin-top:6px" },
        s.st.today ? "النهاردة محسوبة ✅ كمّل على كده" : "لسه النهاردة متسجلتش. سجّل أكلك أو تمرينك عشان تحافظ على السلسلة 🔥"));
  }

  function badgesCard() {
    var s = P.stats(), got = s.badges.filter(function (b) { return b.got; }).length;
    var grid = el("div", { class: "pg-badges" });
    s.badges.forEach(function (b) {
      grid.append(el("div", { class: "pg-badge" + (b.got ? " got" : ""), title: b.desc }, el("div", { class: "bi" }, b.got ? b.ic : "🔒"), el("b", {}, b.ar), el("small", {}, b.desc)));
    });
    return el("div", { class: "card" }, el("div", { class: "spread" }, el("h3", { style: "margin:0" }, "🏅 الشارات"), el("span", { class: "tag" }, got + " / " + s.badges.length)), grid,
      el("details", { class: "muted small", style: "margin-top:8px" }, el("summary", {}, "إزاي بتتحسب النقاط؟"),
        "كل مجموعة = 5 · تمرين كامل = 50 · رقم قياسي جديد = 25 · قياس جسم = 10 · يوم سجّلت فيه أكلك = 20. اليوم بيتحسب في السلسلة لو سجّلت فيه تمرين أو أكل."));
  }

  function exerciseCard() {
    var list = exerciseList(), card = el("div", { class: "card" }, el("h3", {}, "📈 تقدّمك في التمرين"));
    if (!list.length) {
      card.append(el("div", { class: "empty" }, el("div", { class: "big" }, "🏋️"),
        el("div", {}, "لسه مفيش مجموعات متسجلة. ابدأ من التمارين ← "), el("b", {}, "▶️ ابدأ التمرين"),
        el("div", { style: "margin-top:8px" }, el("button", { type: "button", class: "btn primary", onclick: function () { Dola.go("workouts"); } }, "روح للتمارين"))));
      return card;
    }
    if (!state.ex || !list.some(function (x) { return x.k === state.ex; })) state.ex = list[0].k;
    var sel = el("select", { "aria-label": "اختار تمرين" });
    list.forEach(function (x) { sel.append(el("option", { value: x.k }, x.n + " (" + x.c + ")")); });
    sel.value = state.ex;
    sel.addEventListener("change", function () { state.ex = sel.value; draw(); });
    var chipsBox = el("div", { class: "row", style: "margin:8px 0" }), area = el("div", {});
    [["w", "أعلى وزن"], ["vol", "الحجم الكلي"], ["reps", "التكرارات"]].forEach(function (m) {
      chipsBox.append(el("button", { type: "button", class: "chip" + (state.metric === m[0] ? " on" : ""), onclick: function () { state.metric = m[0]; draw(); } }, m[1]));
    });
    function draw() {
      Array.prototype.forEach.call(chipsBox.children, function (c, i) { c.classList.toggle("on", ["w", "vol", "reps"][i] === state.metric); });
      area.textContent = "";
      var ss = sessions(state.ex).slice(-12);
      var unit = state.metric === "w" ? "كجم" : state.metric === "vol" ? "كجم×تكرار" : "تكرار";
      var pts = ss.map(function (x) { return { l: shortDate(x.d), y: state.metric === "w" ? x.w : state.metric === "vol" ? x.vol : x.reps, pr: x.pr }; });
      area.append(el("div", { class: "muted small" }, "الوحدة: " + unit + " · كل نقطة = يوم تمرين"), chart(pts, { label: "تقدّم التمرين" }));
      if (ss.length >= 2) {
        var a = pts[0].y, b = pts[pts.length - 1].y, dlt = b - a;
        area.append(el("div", { class: "pg-delta " + (dlt >= 0 ? "up" : "down") }, (dlt >= 0 ? "▲ " : "▼ ") + U.fmt(Math.abs(dlt), 1) + " " + unit + " من أول مرة"));
      }
      var last = ss.slice(-4).reverse(), box = el("div", { class: "pg-hist" });
      last.forEach(function (x) {
        box.append(el("div", { class: "spread" }, el("span", {}, shortDate(x.d)), el("span", { class: "muted small" }, x.sets + " مجموعات · " + x.reps + " تكرار"),
          el("b", {}, (x.w > 0 ? U.fmt(x.w, 1) + " كجم" : "وزن الجسم") + (x.pr ? " 🏆" : ""))));
      });
      area.append(box);
    }
    card.append(sel, chipsBox, area); draw();
    return card;
  }

  function prCard() {
    var best = {};
    P.sets().forEach(function (s) { if (s.w > 0 && (!best[s.k] || s.w > best[s.k].w || (s.w === best[s.k].w && s.r > best[s.k].r))) best[s.k] = s; });
    var ks = Object.keys(best).sort(function (a, b) { return best[b].t - best[a].t; });
    var card = el("div", { class: "card" }, el("h3", {}, "🏆 أرقامك القياسية"));
    if (!ks.length) { card.append(el("div", { class: "muted small" }, "هتظهر هنا لما تسجل مجموعات بأوزان.")); return card; }
    ks.forEach(function (k) {
      var b = best[k];
      card.append(el("div", { class: "spread pg-pr" }, el("span", {}, b.n), el("b", {}, U.fmt(b.w, 1) + " كجم × " + b.r), el("span", { class: "muted small" }, shortDate(b.d))));
    });
    return card;
  }

  var FIELDS = [["weight", "الوزن", "كجم"], ["chest", "الصدر", "سم"], ["arm", "الدراع", "سم"], ["waist", "الوسط", "سم"], ["thigh", "الفخذ", "سم"]];
  function bodyCard() {
    var card = el("div", { class: "card" }, el("h3", {}, "⚖️ جسمك"));
    var inputs = {}, grid = el("div", { class: "pg-form" });
    FIELDS.forEach(function (f) {
      var inp = el("input", { type: "number", inputmode: "decimal", step: "any", min: "0", placeholder: f[2], "aria-label": f[1] }); inputs[f[0]] = inp;
      grid.append(el("label", { class: "pg-f" }, f[1], inp));
    });
    card.append(grid, el("button", { type: "button", class: "btn primary", style: "margin-top:10px", onclick: function () {
      var rec = { d: U.dayKey() }, any = false;
      FIELDS.forEach(function (f) { var v = num(inputs[f[0]].value); if (v != null && v > 0) { rec[f[0]] = v; any = true; } });
      if (!any) { UI.toast("اكتب قياس واحد على الأقل"); return; }
      var a = load(K.body, []).filter(function (x) { return x.d !== rec.d; });
      var prev = load(K.body, []).filter(function (x) { return x.d === rec.d; })[0];
      a.push(Object.assign({}, prev || {}, rec)); U.store.set(K.body, a);
      UI.toast("✅ اتسجلت القياسات"); P.changed(); render();
    } }, "💾 سجّل قياسات النهاردة"));
    var all = P.body();
    if (all.length) {
      var chipsBox = el("div", { class: "row", style: "margin:12px 0 4px" });
      FIELDS.forEach(function (f) {
        if (!all.some(function (x) { return x[f[0]] != null; })) return;
        chipsBox.append(el("button", { type: "button", class: "chip" + (state.bm === f[0] ? " on" : ""), onclick: function () { state.bm = f[0]; render(); } }, f[1]));
      });
      var key = state.bm, pts = all.filter(function (x) { return x[key] != null; }).map(function (x) { return { l: shortDate(x.d), y: x[key] }; });
      if (!pts.length) { key = "weight"; pts = all.filter(function (x) { return x.weight != null; }).map(function (x) { return { l: shortDate(x.d), y: x.weight }; }); }
      card.append(chipsBox, chart(pts.slice(-14), { label: "قياسات الجسم" }));
      if (pts.length >= 2) {
        var dlt = pts[pts.length - 1].y - pts[0].y, fl = FIELDS.filter(function (f) { return f[0] === key; })[0];
        card.append(el("div", { class: "pg-delta " + (dlt >= 0 ? "up" : "down") }, (dlt >= 0 ? "▲ " : "▼ ") + U.fmt(Math.abs(dlt), 1) + " " + (fl ? fl[2] : "") + " من أول قياس"));
      }
      var hist = el("details", { style: "margin-top:8px" }, el("summary", { class: "small muted" }, "كل القياسات"));
      all.slice().reverse().forEach(function (x) {
        var txt = FIELDS.filter(function (f) { return x[f[0]] != null; }).map(function (f) { return f[1] + " " + x[f[0]]; }).join(" · ");
        hist.append(el("div", { class: "spread pg-pr" }, el("span", { class: "small" }, shortDate(x.d) + " — " + txt),
          el("button", { type: "button", class: "btn danger sm", "aria-label": "حذف", onclick: function () {
            U.store.set(K.body, load(K.body, []).filter(function (y) { return y.d !== x.d; })); render();
          } }, "🗑️")));
      });
      card.append(hist);
    }
    return card;
  }

  function resizeImg(file, cb) {
    var rd = new FileReader();
    rd.onload = function () {
      var im = new Image();
      im.onload = function () {
        var max = 520, k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement("canvas");
        c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
        c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
        cb(c.toDataURL("image/jpeg", 0.68));
      };
      im.onerror = function () { cb(null); };
      im.src = rd.result;
    };
    rd.onerror = function () { cb(null); };
    rd.readAsDataURL(file);
  }
  function photoCard() {
    var card = el("div", { class: "card" }, el("h3", {}, "📸 قبل وبعد"));
    var file = el("input", { type: "file", accept: "image/*", hidden: "" });
    file.addEventListener("change", function () {
      var f = file.files && file.files[0]; if (!f) return;
      resizeImg(f, function (data) {
        if (!data) { UI.toast("مقدرتش أقرا الصورة"); return; }
        var a = P.photos(); a.push({ id: U.uid(), d: U.dayKey(), img: data });
        try { localStorage.setItem(K.photos, JSON.stringify(a)); UI.toast("✅ اتحفظت الصورة"); render(); }
        catch (e) { UI.toast("المساحة مليانة، امسح صور قديمة"); }
      });
    });
    card.append(file, el("button", { type: "button", class: "btn soft", onclick: function () { file.click(); } }, "📷 أضف صورة"),
      el("div", { class: "muted small", style: "margin-top:4px" }, "الصور بتتحفظ في متصفحك بس (مش بتترفع لأي مكان)."));
    var ph = P.photos();
    if (ph.length >= 2) {
      var a = ph[0], b = ph[ph.length - 1];
      card.append(el("div", { class: "pg-ba" },
        el("figure", {}, el("img", { src: a.img, alt: "قبل" }), el("figcaption", {}, "قبل · " + shortDate(a.d))),
        el("figure", {}, el("img", { src: b.img, alt: "بعد" }), el("figcaption", {}, "بعد · " + shortDate(b.d)))));
    }
    if (ph.length) {
      var g = el("div", { class: "pg-gal" });
      ph.slice().reverse().forEach(function (p) {
        g.append(el("div", { class: "pg-ph" }, el("img", { src: p.img, alt: "صورة " + shortDate(p.d) }), el("span", {}, shortDate(p.d)),
          el("button", { type: "button", "aria-label": "حذف الصورة", onclick: function () {
            if (confirm("تمسح الصورة؟")) { U.store.set(K.photos, P.photos().filter(function (x) { return x.id !== p.id; })); render(); }
          } }, "✕")));
      });
      card.append(g);
    }
    return card;
  }

  /* نسخة احتياطية: كل بيانات التطبيق في ملف واحد */
  function backupCard() {
    var imp = el("input", { type: "file", accept: "application/json,.json", hidden: "" });
    imp.addEventListener("change", function () {
      var f = imp.files && imp.files[0]; if (!f) return;
      var rd = new FileReader();
      rd.onload = function () {
        try {
          var o = JSON.parse(rd.result);
          if (!o || o.app !== "dola" || !o.data) throw new Error("bad");
          if (!confirm("ده هيستبدل بياناتك الحالية بالنسخة الاحتياطية. تكمل؟")) return;
          Object.keys(o.data).forEach(function (k) { if (k.indexOf("dola") === 0) { try { localStorage.setItem(k, o.data[k]); } catch (e) {} } });
          location.reload();
        } catch (e) { UI.toast("الملف مش نسخة دولا صحيحة"); }
      };
      rd.readAsText(f);
    });
    return el("div", { class: "card" }, el("h3", {}, "💾 نسخة احتياطية"),
      el("div", { class: "muted small" }, "بياناتك محفوظة في المتصفح. خد نسخة عشان لو غيّرت الموبايل أو مسحت بيانات المتصفح."),
      el("div", { class: "row", style: "margin-top:8px" },
        el("button", { type: "button", class: "btn soft", onclick: function () {
          var data = {};
          try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k.indexOf("dola") === 0) data[k] = localStorage.getItem(k); } } catch (e) {}
          var blob = new Blob([JSON.stringify({ app: "dola", v: 1, at: new Date().toISOString(), data: data })], { type: "application/json" });
          var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "dola-backup-" + U.dayKey() + ".json";
          document.body.append(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
        } }, "⬇️ تصدير"),
        el("button", { type: "button", class: "btn soft", onclick: function () { imp.click(); } }, "⬆️ استرجاع"), imp));
  }

  function render() {
    var y = window.scrollY;
    root.textContent = "";
    root.append(el("div", { class: "hello" }, el("h2", {}, "📈 تقدّمك"), el("p", {}, "نقاطك، أوزانك، وقياسات جسمك في مكان واحد")),
      heroCard(), badgesCard(), exerciseCard(), prCard(), bodyCard(), photoCard(), backupCard());
    window.scrollTo(0, y);
  }

  Dola.mods.progress = {
    init: function () { root = U.$("#tab-progress"); render(); P.changed(); },
    show: function () { render(); }
  };

  /* بطاقة صغيرة للرئيسية */
  P.homeCard = function () {
    var s = P.stats();
    return el("button", { type: "button", class: "card pg-home", onclick: function () { Dola.go("progress"); } },
      el("div", { class: "pg-hl" }, el("div", { class: "e" }, "🔥"), el("div", {}, el("b", {}, s.st.cur + " يوم ورا بعض"), el("small", {}, s.st.today ? "النهاردة محسوبة ✅" : "سجّل أكلك أو تمرينك عشان متقطعش السلسلة"))),
      el("div", { class: "pg-hr" }, el("b", {}, "⭐ " + U.fmt(s.points)), el("small", {}, s.levelName)));
  };
})();
