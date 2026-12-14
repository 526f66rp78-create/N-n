/* التمارين: أيام التمرين، تتبّع الإنجاز، مؤقت راحة، إضافة أيام، ربط بالجسم 3D */
(function () {
  "use strict";
  var U = Dola.util, el = U.el, UI = Dola.ui;
  var KEY = "dola-extra-days", DONE = "dola.done";
  var base, muscles, extra, current, root, tabsBox, dayBox, dlg, rows;

  function allDays() {
    return base.days.map(function (d) { return Object.assign({}, d, { custom: false }); })
      .concat(extra.map(function (d) { return Object.assign({}, d, { custom: true }); }));
  }
  function saveExtra() { U.store.set(KEY, extra); pushPlan(); }

  function planMap() {
    var map = {};
    allDays().forEach(function (d) {
      d.exercises.forEach(function (ex) {
        [].concat(ex.lib || []).forEach(function (id) { if (!map[id]) map[id] = d.name; });
      });
    });
    return map;
  }
  function pushPlan() { if (window.DolaBody && DolaBody.setPlan) DolaBody.setPlan(planMap()); }
  Dola.workoutPlan = planMap;

  function doneKey(day) { return U.dayKey() + "|" + day.id; }
  function doneSet(day) { return (U.store.get(DONE, {})[doneKey(day)] || []); }
  function toggleDone(day, i) {
    var all = U.store.get(DONE, {}), k = doneKey(day), a = (all[k] || []).slice(), p = a.indexOf(i);
    if (p >= 0) a.splice(p, 1); else a.push(i);
    all[k] = a; U.store.set(DONE, all);
  }

  /* ---------- العرض ---------- */
  function render() {
    var days = allDays();
    if (!days.some(function (d) { return d.id === current; })) current = days.length ? days[0].id : null;

    tabsBox.textContent = "";
    days.forEach(function (d) {
      tabsBox.append(el("button", { type: "button", class: "chip" + (d.id === current ? " on" : ""), onclick: function () { current = d.id; render(); } }, d.name));
    });

    dayBox.textContent = "";
    var day = days.filter(function (d) { return d.id === current; })[0];
    if (!day) { dayBox.append(el("div", { class: "empty" }, el("div", { class: "big" }, "🏋️"), el("div", {}, "مفيش أيام لسه. اضغط \"+ أضف يوم\"."))); return; }

    var done = doneSet(day), total = day.exercises.length;
    var bar = el("i", {}); bar.style.width = (total ? done.length / total * 100 : 0) + "%";
    var card = el("div", { class: "card" },
      el("div", { class: "spread" }, el("h3", { style: "margin:0" }, day.name + (day.focus ? " — " + day.focus : "")),
        el("span", { class: "tag" }, done.length + " / " + total)),
      el("div", { class: "prog" }, bar),
      el("div", { class: "muted small" }, done.length === total && total ? "خلّصت تمرين النهاردة 🎉🔥" : "علّم على التمرين لما تخلّصه ✅"),
      el("button", { type: "button", class: "btn primary lv-start", onclick: function () { Dola.live.start(day); } }, "▶️ ابدأ التمرين (وضع الجيم)"));

    day.exercises.forEach(function (ex, i) {
      var isDone = done.indexOf(i) >= 0;
      var ck = el("button", { type: "button", class: "ck" + (isDone ? " on" : ""), "aria-label": "تم", "aria-pressed": isDone ? "true" : "false", onclick: function () {
        toggleDone(day, i);
        if (doneSet(day).indexOf(i) >= 0) {
          Dola.prog.touch(ex.lib || []);
          if (doneSet(day).length === total && Dola.prog.finishWorkout({ day: day.id, name: day.name, dur: 0, sets: 0, vol: 0 })) UI.toast("🎉 خلّصت اليوم! +50 نقطة");
        }
        Dola.prog.changed(); render();
      } }, "✓");
      var info = el("div", { class: "grow" }, el("div", { class: "nm" }, (i + 1) + ". " + ex.name));
      var chips = el("div", { class: "chips" });
      if (ex.sets) chips.append(el("span", { class: "tag" }, "🔁 مجموعات: " + ex.sets));
      if (ex.reps) chips.append(el("span", { class: "tag" }, "🔢 تكرارات: " + ex.reps));
      if (ex.weight) chips.append(el("span", { class: "tag" }, "🏋️ الوزن: " + ex.weight));
      info.append(chips);
      if (ex.notes) info.append(el("div", { class: "muted small" }, ex.notes));
      var libs = [].concat(ex.lib || []);
      if (libs.length) info.append(el("button", { type: "button", class: "btn soft sm", style: "margin-top:6px", onclick: function () {
        Dola.go("body"); if (window.DolaBody) DolaBody.show(libs);
      } }, "📍 وريني على الجسم"));
      var vref = (window.DolaBody && libs.length && DolaBody.exercise(libs[0])) || { ar: ex.name, en: ex.name, video: ex.video };
      if (ex.video) vref = Object.assign({}, vref, { video: ex.video });
      var vrow = el("div", { class: "row", style: "margin-top:6px;gap:6px" });
      if (window.DolaBody) DolaBody.videoLinks(vref).forEach(function (v) {
        vrow.append(el("a", { class: "vid", href: v.url, target: "_blank", rel: "noopener noreferrer" }, v.label));
      });
      info.append(vrow);
      if (ex.original) info.append(el("details", { style: "margin-top:4px" }, el("summary", {}, "النص الأصلي"), ex.original));
      card.append(el("div", { class: "ex" + (isDone ? " done" : "") }, ck, info));
    });

    if (day.custom) {
      card.append(el("div", { class: "row", style: "margin-top:10px" }, el("button", { type: "button", class: "btn danger sm", onclick: function () {
        if (confirm("تمسح اليوم ده؟")) { extra = extra.filter(function (d) { return d.id !== day.id; }); saveExtra(); render(); }
      } }, "🗑️ حذف اليوم")));
    }
    dayBox.append(card);
  }

  /* ---------- مؤقت الراحة ---------- */
  var tm = { left: 0, id: null };
  function beep() {
    try {
      var A = window.AudioContext || window.webkitAudioContext, c = new A(), o = c.createOscillator(), g = c.createGain();
      o.connect(g); g.connect(c.destination); o.frequency.value = 880; g.gain.value = .15; o.start(); o.stop(c.currentTime + .35);
    } catch (e) {}
    try { if (navigator.vibrate) navigator.vibrate([200, 100, 200]); } catch (e) {}
  }
  function timerCard() {
    var disp = el("div", { class: "t" }, "00:00");
    function draw() { disp.textContent = U.pad(Math.floor(tm.left / 60)) + ":" + U.pad(tm.left % 60); }
    function stop() { clearInterval(tm.id); tm.id = null; tm.left = 0; draw(); }
    function start(sec) {
      clearInterval(tm.id); tm.left = sec; draw();
      tm.id = setInterval(function () {
        tm.left--; draw();
        if (tm.left <= 0) { stop(); beep(); UI.toast("خلصت الراحة، كمّل 💪"); }
      }, 1000);
    }
    var row = el("div", { class: "row" });
    [30, 60, 90, 120].forEach(function (s) { row.append(el("button", { type: "button", class: "chip", onclick: function () { start(s); } }, s + " ث")); });
    row.append(el("button", { type: "button", class: "chip", onclick: stop }, "إيقاف"));
    return el("div", { class: "card" }, el("h3", {}, "⏱️ مؤقت الراحة"), el("div", { class: "timer" }, disp, row));
  }

  /* ---------- إضافة يوم ---------- */
  function libSelect() {
    var sel = el("select", { "data-f": "lib" }, el("option", { value: "" }, "— من غير ربط —"));
    Object.keys(muscles.groups).forEach(function (g) {
      var og = el("optgroup", { label: muscles.groups[g].ar }), any = false;
      muscles.exercises.forEach(function (e) {
        if (muscles.groups[g].heads[e.primary[0]]) { og.append(el("option", { value: e.id }, e.ar)); any = true; }
      });
      if (any) sel.append(og);
    });
    return el("div", { style: "grid-column:1/-1" }, el("label", {}, "ربط بتمرين من مكتبة الجسم 3D (اختياري)"), sel);
  }
  function addRow() {
    var row = el("div", { class: "xrow" },
      el("div", { class: "g3" },
        el("div", { style: "grid-column:1/-1" }, el("label", {}, "اسم التمرين"), el("input", { type: "text", "data-f": "name", placeholder: "مثلاً: ضغط بار" })),
        el("div", {}, el("label", {}, "المجموعات"), el("input", { type: "text", "data-f": "sets", inputmode: "numeric" })),
        el("div", {}, el("label", {}, "التكرارات"), el("input", { type: "text", "data-f": "reps", placeholder: "10 - 10 - 8" })),
        el("div", {}, el("label", {}, "الوزن"), el("input", { type: "text", "data-f": "weight" })),
        el("div", { style: "grid-column:1/-1" }, el("label", {}, "ملاحظات"), el("input", { type: "text", "data-f": "notes" })),
        libSelect()),
      el("button", { type: "button", class: "btn danger sm", style: "margin-top:8px", onclick: function () { row.remove(); } }, "حذف التمرين"));
    rows.append(row);
  }
  function openDialog() {
    dlg.querySelector("form").reset(); rows.textContent = ""; addRow(); UI.openDialog(dlg);
  }
  function buildDialog() {
    dlg = el("dialog");
    rows = el("div", {});
    var form = el("form", { method: "dialog" },
      el("h3", { style: "margin:0 0 6px" }, "➕ إضافة يوم تمرين"),
      el("label", {}, "اسم اليوم"), el("input", { type: "text", id: "dName", required: "required", placeholder: "مثلاً: اليوم الثاني" }),
      el("label", {}, "التركيز (اختياري)"), el("input", { type: "text", id: "dFocus", placeholder: "مثلاً: ظهر وبايسبس" }),
      rows,
      el("button", { type: "button", class: "btn soft sm", onclick: addRow }, "+ أضف تمرين"),
      el("div", { class: "row", style: "margin-top:14px" },
        el("button", { type: "submit", class: "btn primary" }, "حفظ اليوم"),
        el("button", { type: "button", class: "btn", onclick: function () { UI.closeDialog(dlg); } }, "إلغاء")));
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var exs = [];
      rows.querySelectorAll(".xrow").forEach(function (r) {
        var ex = {};
        r.querySelectorAll("input,select").forEach(function (i) { ex[i.getAttribute("data-f")] = i.value.trim(); });
        if (!ex.lib) delete ex.lib;
        if (ex.name) exs.push(ex);
      });
      if (!exs.length) { UI.toast("ضيف تمرين واحد على الأقل"); return; }
      var day = { id: "custom-" + Date.now(), name: form.querySelector("#dName").value.trim(), focus: form.querySelector("#dFocus").value.trim(), exercises: exs };
      extra.push(day); saveExtra(); current = day.id; UI.closeDialog(dlg); render(); UI.toast("اتضاف اليوم ✅");
    });
    dlg.append(form); document.body.append(dlg);
  }

  function exportJson() {
    var days = base.days.concat(extra.map(function (d) { return { id: d.id, name: d.name, focus: d.focus, exercises: d.exercises }; }));
    var blob = new Blob([JSON.stringify({ version: 1, days: days }, null, 2)], { type: "application/json" });
    var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "workouts.json";
    document.body.append(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  Dola.workoutsAPI = {
    setDone: function (dayId, i, on) {
      var day = allDays().filter(function (d) { return d.id === dayId; })[0]; if (!day) return;
      var all = U.store.get(DONE, {}), k = doneKey(day), a = (all[k] || []).slice(), p = a.indexOf(i);
      if (on && p < 0) a.push(i); else if (!on && p >= 0) a.splice(p, 1);
      all[k] = a; U.store.set(DONE, all);
    },
    addDays: function (days, replaceGenerated) {
      if (replaceGenerated) extra = extra.filter(function (d) { return !d.generated; });
      days.forEach(function (d) { extra.push(d); });
      saveExtra();
      if (days.length) current = days[0].id;
      render();
    }
  };

  Dola.mods.workouts = {
    init: function () {
      base = Dola.data.workouts; muscles = Dola.data.muscles; extra = U.store.get(KEY, []);
      root = U.$("#tab-workouts"); root.textContent = "";
      root.append(el("div", { class: "hello" }, el("h2", {}, "💪 التمارين"), el("p", {}, "علّم اللي خلّصته، واستخدم مؤقت الراحة")));
      tabsBox = el("div", { class: "scroller" });
      root.append(el("div", { class: "row", style: "margin-bottom:6px" },
        el("button", { type: "button", class: "btn primary", onclick: openDialog }, "+ أضف يوم"),
        el("button", { type: "button", class: "btn soft", onclick: function () { Dola.planGen.open(); } }, "🤖 مولّد الخطة"),
        el("button", { type: "button", class: "btn soft", onclick: exportJson }, "⬇️ تصدير workouts.json")), tabsBox);
      dayBox = el("div", {}); root.append(dayBox, timerCard(),
        el("p", { class: "muted small", style: "padding:0 6px" }, "الأيام اللي بتضيفها بتتحفظ في المتصفح ده بس. عشان تثبتها في الريبو: اضغط \"تصدير\" واستبدل ملف workouts.json بالملف اللي نزل."));
      buildDialog(); render();
    },
    show: function () { render(); }
  };
})();
