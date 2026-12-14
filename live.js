/* وضع التمرين المباشر: تمرين واحد في الشاشة، سجّل المجموعة، مؤقت راحة تلقائي */
(function () {
  "use strict";
  var U = Dola.util, el = U.el, UI = Dola.ui, P = Dola.prog;
  var REST_KEY = "dola.rest";
  var S = null, box = null, restTimer = null, wake = null;

  function nums(s) { return (U.norm(s).match(/\d+(\.\d+)?/g) || []).map(Number); }
  function plan(ex) {
    var n = parseInt(U.norm(ex.sets), 10) || 3, r = nums(ex.reps), reps = [];
    for (var i = 0; i < n; i++) reps.push(r.length === n ? r[i] : (r[0] || 10));
    return { n: n, reps: reps, w: nums(ex.weight)[0] || 0 };
  }
  function beep() {
    try {
      var A = window.AudioContext || window.webkitAudioContext, c = new A(), o = c.createOscillator(), g = c.createGain();
      o.connect(g); g.connect(c.destination); o.frequency.value = 880; g.gain.value = 0.15; o.start();
      setTimeout(function () { o.stop(); c.close(); }, 350);
    } catch (e) {}
    try { if (navigator.vibrate) navigator.vibrate([200, 100, 200]); } catch (e) {}
  }
  function lock(on) {
    try {
      if (on && navigator.wakeLock) navigator.wakeLock.request("screen").then(function (w) { wake = w; }, function () {});
      else if (!on && wake) { wake.release(); wake = null; }
    } catch (e) {}
  }

  function start(day) {
    if (!day || !day.exercises.length) { UI.toast("اليوم ده فاضي"); return; }
    stopRest();
    S = { day: day, i: 0, logged: day.exercises.map(function () { return []; }), t0: Date.now(), prs: 0, vol: 0, cur: null, restLeft: 0, restTotal: 0, finished: false };
    day.exercises.forEach(function (ex, i) { S.logged[i] = todaySets(ex); });
    S.i = Math.max(0, day.exercises.findIndex(function (ex, i) { return S.logged[i].length < plan(ex).n; }));
    if (S.i < 0) S.i = 0;
    if (!box) { box = el("div", { class: "lv", role: "dialog", "aria-modal": "true", "aria-label": "وضع التمرين" }); document.body.append(box); }
    box.hidden = false; document.body.classList.add("lv-open"); lock(true);
    prefill(); render();
  }
  function todaySets(ex) { var k = P.exKey(ex.name), d = U.dayKey(); return P.sets().filter(function (s) { return s.k === k && s.d === d; }); }

  function prefill() {
    var ex = S.day.exercises[S.i], p = plan(ex), k = P.exKey(ex.name), last = P.lastFor(k), n = S.logged[S.i].length;
    S.cur = { w: last ? last.w : p.w, r: p.reps[Math.min(n, p.n - 1)] };
  }

  function close() {
    stopRest(); lock(false);
    if (box) box.hidden = true;
    document.body.classList.remove("lv-open");
    S = null;
    if (Dola.mods.workouts && Dola.mods.workouts.show) Dola.mods.workouts.show();
  }

  /* ---------- مؤقت الراحة ---------- */
  function stopRest() { clearInterval(restTimer); restTimer = null; if (S) { S.restLeft = 0; S.restTotal = 0; } }
  function startRest(sec) {
    stopRest(); S.restLeft = sec; S.restTotal = sec;
    restTimer = setInterval(function () {
      if (!S) { stopRest(); return; }
      S.restLeft--;
      if (S.restLeft <= 0) { stopRest(); beep(); UI.toast("⏰ خلصت الراحة! يلا"); }
      paintRest();
    }, 1000);
    paintRest();
  }
  function paintRest() {
    var n = box && box.querySelector(".lv-rest"); if (!n || !S) return;
    n.textContent = "";
    if (S.restLeft <= 0) { n.hidden = true; return; }
    n.hidden = false;
    var m = Math.floor(S.restLeft / 60), s = S.restLeft % 60, pct = S.restTotal ? (S.restLeft / S.restTotal * 100) : 0;
    var bar = el("i", {}); bar.style.width = pct + "%";
    n.append(el("div", { class: "lv-rl" }, "⏱️ راحة"), el("div", { class: "lv-rt" }, m + ":" + U.pad(s)), el("div", { class: "prog" }, bar),
      el("div", { class: "row", style: "justify-content:center;margin-top:8px" },
        el("button", { type: "button", class: "btn soft sm", onclick: function () { S.restLeft += 15; S.restTotal += 15; paintRest(); } }, "+15 ث"),
        el("button", { type: "button", class: "btn soft sm", onclick: function () { stopRest(); paintRest(); } }, "تخطّى")));
  }

  /* ---------- تسجيل مجموعة ---------- */
  function logSet() {
    var ex = S.day.exercises[S.i], p = plan(ex);
    var w = Math.max(0, S.cur.w || 0), r = Math.max(0, Math.round(S.cur.r || 0));
    if (!r) { UI.toast("اكتب عدد التكرارات"); return; }
    var res = P.addSet({ k: P.exKey(ex.name), n: ex.name, w: w, r: r, lib: [].concat(ex.lib || []) });
    S.logged[S.i].push(res.rec);
    S.vol += (w > 0 ? w : 1) * r;
    if (res.pr) { S.prs++; UI.toast("🏆 رقم قياسي جديد! " + U.fmt(w, 1) + " كجم"); }
    var done = S.logged[S.i].length >= p.n;
    if (done && Dola.workoutsAPI) Dola.workoutsAPI.setDone(S.day.id, S.i, true);
    var allDone = S.day.exercises.every(function (e, i) { return S.logged[i].length >= plan(e).n; });
    if (allDone) { stopRest(); finish(); return; }
    if (done) {
      var nx = S.day.exercises.findIndex(function (e, i) { return i > S.i && S.logged[i].length < plan(e).n; });
      if (nx < 0) nx = S.day.exercises.findIndex(function (e, i) { return S.logged[i].length < plan(e).n; });
      S.i = nx; if (!res.pr) UI.toast("✅ خلّصت التمرين! الجاي: " + S.day.exercises[S.i].name);
    }
    prefill(); render();
    startRest(U.store.get(REST_KEY, 90));
  }

  function finish() {
    var dur = Math.max(1, Math.round((Date.now() - S.t0) / 60000)), sets = S.logged.reduce(function (a, l) { return a + l.length; }, 0);
    var isNew = P.finishWorkout({ day: S.day.id, name: S.day.name, dur: dur, sets: sets, vol: Math.round(S.vol) });
    S.finished = true; S.summary = { dur: dur, sets: sets, vol: Math.round(S.vol), prs: S.prs, isNew: isNew, pts: sets * 5 + (isNew ? 50 : 0) + S.prs * 25 };
    stopRest(); render();
  }

  /* ---------- العرض ---------- */
  function stepper(label, unit, get, set, step, dec) {
    var inp = el("input", { type: "number", inputmode: "decimal", step: "any", min: "0", value: String(get()), "aria-label": label });
    inp.addEventListener("input", function () { var v = parseFloat(inp.value); set(isFinite(v) ? v : 0); });
    function bump(d) { var v = Math.max(0, Math.round((get() + d) * 100) / 100); set(v); inp.value = String(v); }
    return el("div", { class: "lv-st" }, el("div", { class: "lv-sl" }, label + (unit ? " (" + unit + ")" : "")),
      el("div", { class: "lv-sr" },
        el("button", { type: "button", "aria-label": "زوّد", onclick: function () { bump(step); } }, "＋"), inp,
        el("button", { type: "button", "aria-label": "قلّل", onclick: function () { bump(-step); } }, "－")));
  }

  function render() {
    if (!S) return;
    box.textContent = "";
    var day = S.day, total = day.exercises.reduce(function (a, e) { return a + plan(e).n; }, 0), done = S.logged.reduce(function (a, l, i) { return a + Math.min(l.length, plan(day.exercises[i]).n); }, 0);
    var bar = el("i", {}); bar.style.width = (total ? done / total * 100 : 0) + "%";
    var head = el("div", { class: "lv-h" },
      el("button", { type: "button", class: "lv-x", "aria-label": "إغلاق", onclick: close }, "✕"),
      el("div", { class: "grow" }, el("b", {}, day.name + (day.focus ? " — " + day.focus : "")), el("div", { class: "muted small" }, done + " / " + total + " مجموعة")),
      el("button", { type: "button", class: "btn soft sm", onclick: function () { if (S.logged.some(function (l) { return l.length; })) finish(); else close(); } }, "🏁 إنهاء"));
    box.append(head, el("div", { class: "prog lv-prog" }, bar));

    if (S.finished) { box.append(summary()); return; }

    var ex = day.exercises[S.i], p = plan(ex), n = S.logged[S.i].length;
    var main = el("div", { class: "lv-main" });
    main.append(el("div", { class: "lv-cnt" }, "تمرين " + (S.i + 1) + " من " + day.exercises.length),
      el("h2", { class: "lv-name" }, ex.name));
    var chips = el("div", { class: "chips", style: "justify-content:center" },
      el("span", { class: "tag" }, "🔁 " + p.n + " مجموعات"), el("span", { class: "tag" }, "🔢 المستهدف: " + p.reps.join(" - ")));
    main.append(chips);
    if (ex.notes) main.append(el("div", { class: "muted small", style: "text-align:center" }, ex.notes));

    var libs = [].concat(ex.lib || []);
    var vref = (window.DolaBody && libs.length && DolaBody.exercise(libs[0])) || { ar: ex.name, en: ex.name };
    if (ex.video) vref = Object.assign({}, vref, { video: ex.video });
    var links = el("div", { class: "row", style: "justify-content:center;gap:6px" });
    if (window.DolaBody) DolaBody.videoLinks(vref).forEach(function (v) { links.append(el("a", { class: "vid", href: v.url, target: "_blank", rel: "noopener noreferrer" }, v.label)); });
    main.append(links);

    var dots = el("div", { class: "lv-dots" });
    for (var i = 0; i < p.n; i++) dots.append(el("span", { class: "lv-dot" + (i < n ? " on" : i === n ? " cur" : "") }, i < n ? "✓" : String(i + 1)));
    main.append(dots);

    var allDone = n >= p.n;
    main.append(el("div", { class: "lv-steps" },
      stepper("الوزن", "كجم", function () { return S.cur.w; }, function (v) { S.cur.w = v; }, 2.5),
      stepper("التكرارات", "", function () { return S.cur.r; }, function (v) { S.cur.r = v; }, 1)));
    main.append(el("button", { type: "button", class: "lv-go", onclick: logSet }, allDone ? "➕ مجموعة زيادة" : "✅ تمت المجموعة " + (n + 1)));

    var rest = el("div", { class: "lv-rest", hidden: "" }); main.append(rest);
    var rc = el("div", { class: "row lv-rc" }, el("span", { class: "muted small" }, "وقت الراحة:"));
    [60, 90, 120, 180].forEach(function (sec) {
      rc.append(el("button", { type: "button", class: "chip" + (U.store.get(REST_KEY, 90) === sec ? " on" : ""), onclick: function () { U.store.set(REST_KEY, sec); render(); paintRest(); } }, sec + " ث"));
    });
    main.append(rc);

    if (S.logged[S.i].length) {
      var lg = el("div", { class: "lv-log" });
      S.logged[S.i].forEach(function (s, k) { lg.append(el("div", { class: "spread" }, el("span", {}, "مجموعة " + (k + 1)), el("b", {}, (s.w > 0 ? U.fmt(s.w, 1) + " كجم × " : "") + s.r + " تكرار"))); });
      main.append(lg);
    }
    box.append(main);

    var prev = el("button", { type: "button", class: "btn", onclick: function () { go(-1); } }, "→ السابق");
    var next = el("button", { type: "button", class: "btn", onclick: function () { go(1); } }, "التالي ←");
    prev.disabled = S.i === 0; next.disabled = S.i >= day.exercises.length - 1;
    var nav = el("div", { class: "lv-nav" }, prev, next);
    box.append(nav);
    paintRest();
  }
  function go(d) { S.i = Math.min(S.day.exercises.length - 1, Math.max(0, S.i + d)); prefill(); render(); }

  function summary() {
    var m = S.summary;
    return el("div", { class: "lv-main lv-sum" },
      el("div", { class: "lv-conf" }, "🎉"), el("h2", {}, m.isNew ? "عاش! خلّصت تمرينك 🔥" : "اتحدّث تمرين النهاردة 💪"),
      el("div", { class: "lv-grid" },
        el("div", {}, el("b", {}, m.dur), el("span", {}, "دقيقة")), el("div", {}, el("b", {}, m.sets), el("span", {}, "مجموعة")),
        el("div", {}, el("b", {}, U.fmt(m.vol)), el("span", {}, "حجم كلي")), el("div", {}, el("b", {}, m.prs), el("span", {}, "أرقام قياسية"))),
      el("div", { class: "pg-delta up" }, "⭐ +" + m.pts + " نقطة"),
      el("div", { class: "row", style: "justify-content:center;margin-top:14px" },
        el("button", { type: "button", class: "btn primary", onclick: function () { close(); Dola.go("progress"); } }, "📈 شوف تقدّمك"),
        el("button", { type: "button", class: "btn soft", onclick: close }, "تمام")));
  }

  Dola.live = { start: start, close: close };
})();
