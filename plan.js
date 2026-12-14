/* مولّد الخطة: يبني جدول أيام كامل من مكتبة التمارين حسب الهدف وعدد الأيام */
(function () {
  "use strict";
  var U = Dola.util, el = U.el, UI = Dola.ui;

  /* قوالب التقسيم: كل يوم = [اسم، تركيز، [[مجموعة عضلية، عدد التمارين], ...]] */
  var PUSH = ["دفع", "صدر وكتف وترايسبس", [["chest", 3], ["shoulders", 2], ["triceps", 2]]];
  var PULL = ["سحب", "ضهر وباي", [["lats", 3], ["traps", 1], ["biceps", 2], ["lowerback", 1]]];
  var LEGS = ["رجل", "أرجل وسمانة وبطن", [["quads", 2], ["hamstrings", 1], ["glutes", 1], ["calves", 1], ["abs", 1]]];
  var SPLITS = {
    2: [["فول بادي A", "جسم كامل", [["chest", 1], ["lats", 1], ["quads", 1], ["shoulders", 1], ["biceps", 1], ["abs", 1]]],
        ["فول بادي B", "جسم كامل", [["lats", 1], ["chest", 1], ["hamstrings", 1], ["glutes", 1], ["triceps", 1], ["calves", 1]]]],
    3: [PUSH, PULL, LEGS],
    4: [["علوي A", "صدر وضهر وأكتاف", [["chest", 2], ["lats", 2], ["shoulders", 1], ["biceps", 1], ["triceps", 1]]],
        ["سفلي A", "أرجل وبطن", [["quads", 2], ["hamstrings", 1], ["glutes", 1], ["calves", 1], ["abs", 1]]],
        ["علوي B", "صدر وضهر وأكتاف", [["chest", 2], ["lats", 2], ["shoulders", 1], ["biceps", 1], ["triceps", 1]]],
        ["سفلي B", "أرجل وبطن", [["quads", 2], ["hamstrings", 1], ["glutes", 1], ["calves", 1], ["abs", 1]]]],
    5: [["صدر وترايسبس", "", [["chest", 4], ["triceps", 3]]],
        ["ضهر وبايسبس", "", [["lats", 4], ["biceps", 3], ["lowerback", 1]]],
        LEGS,
        ["أكتاف وترابيس وبطن", "", [["shoulders", 4], ["traps", 1], ["abs", 2]]],
        ["دراعات وساعد", "", [["biceps", 2], ["triceps", 2], ["forearms", 2], ["abs", 1]]]],
    6: [PUSH, PULL, LEGS, ["دفع 2", "صدر وكتف وترايسبس", PUSH[2]], ["سحب 2", "ضهر وباي", PULL[2]], ["رجل 2", "أرجل وسمانة وبطن", LEGS[2]]]
  };
  var GOALS = {
    mass: { ar: "💪 تضخيم", sets: 4, reps: "10 - 10 - 8 - 8", iso: "12 - 12 - 10 - 10", note: "راحة 60-90 ثانية" },
    cut: { ar: "🔥 تنشيف", sets: 3, reps: "15 - 15 - 15", iso: "15 - 15 - 20", note: "راحة 30-45 ثانية، خلّي الإيقاع سريع" },
    strength: { ar: "🏋️ قوة", sets: 5, reps: "5 - 5 - 5 - 5 - 5", iso: "10 - 10 - 10", note: "راحة 2-3 دقايق" }
  };

  /* ترتيب الأفضلية: التمارين الأساسية الأول، والعزل بعدها */
  var PRIORITY = ["chest-flat-press", "chest-incline-press", "chest-fly-db", "chest-dips", "chest-cable-cross", "chest-fly-machine", "chest-close-press",
    "shoulder-press", "lateral-raise", "rear-delt-fly", "face-pull", "front-raise", "upright-row",
    "tri-pushdown", "skull-crusher", "tri-overhead", "tri-dips", "tri-kickback",
    "pullup", "bb-row", "lat-pulldown", "seated-row", "db-row", "db-pullover", "straight-arm",
    "barbell-curl", "incline-curl", "hammer-curl", "preacher-curl",
    "squat", "leg-press", "lunge", "leg-extension", "hack-squat", "rdl", "leg-curl",
    "hip-thrust", "bulgarian", "glute-kickback", "hip-abduction", "standing-calf", "seated-calf",
    "crunch", "plank", "leg-raise", "cable-crunch", "hanging-knee", "back-extension", "deadlift", "good-morning", "shrug",
    "wrist-curl", "reverse-curl", "farmer-walk"];

  function library() {
    var gOf = {}, by = {};
    var G = Dola.data.muscles.groups;
    Object.keys(G).forEach(function (g) { Object.keys(G[g].heads).forEach(function (h) { gOf[h] = g; }); });
    Dola.data.muscles.exercises.forEach(function (e) {
      var g = gOf[e.primary[0]]; if (!g) return;
      (by[g] = by[g] || []).push(e);
    });
    Object.keys(by).forEach(function (g) {
      by[g].sort(function (a, b) {
        var ia = PRIORITY.indexOf(a.id), ib = PRIORITY.indexOf(b.id);
        if (ia < 0) ia = 500 - (a.secondary || []).length; if (ib < 0) ib = 500 - (b.secondary || []).length;
        return ia - ib;
      });
    });
    return by;
  }

  function build(goal, days, variant) {
    var lib = library(), G = GOALS[goal], tpl = SPLITS[days], seen = {}, out = [];
    tpl.forEach(function (t, di) {
      var exs = [], used = {};
      t[2].forEach(function (pair) {
        var list = lib[pair[0]] || [], off = (variant + (seen[pair[0]] || 0)) % Math.max(1, list.length);
        seen[pair[0]] = (seen[pair[0]] || 0) + pair[1];
        var rot = list.slice(off).concat(list.slice(0, off)), got = 0;
        rot.forEach(function (e) {
          if (got >= pair[1] || used[e.id]) return;
          var sig = e.primary.join(",");
          if (used["s:" + sig] && rot.length > pair[1] * 2) return;
          used[e.id] = 1; used["s:" + sig] = 1; got++;
          var compound = (e.secondary || []).length >= 4, isoCase = !compound;
          var heavy = goal === "strength" && compound;
          exs.push({
            name: e.ar, sets: String(heavy ? G.sets : (goal === "strength" ? 3 : G.sets - (isoCase && goal === "mass" ? 1 : 0))),
            reps: heavy ? G.reps : (goal === "mass" && isoCase ? "12 - 12 - 10" : G.iso),
            weight: "", notes: G.note, lib: [e.id]
          });
        });
      });
      out.push({ id: "gen-" + Date.now() + "-" + di, name: t[0], focus: t[1], generated: true, exercises: exs });
    });
    return out;
  }

  var dlg = null;
  function open() {
    if (!dlg) {
      dlg = el("dialog");
      document.body.append(dlg);
    }
    var st = { goal: "mass", days: 3, v: 0 }, goalBox = el("div", { class: "row" }), dayBox = el("div", { class: "row" }), prev = el("div", {});
    function paint() {
      goalBox.textContent = ""; dayBox.textContent = ""; prev.textContent = "";
      Object.keys(GOALS).forEach(function (k) { goalBox.append(el("button", { type: "button", class: "chip" + (st.goal === k ? " on" : ""), onclick: function () { st.goal = k; paint(); } }, GOALS[k].ar)); });
      [2, 3, 4, 5, 6].forEach(function (n) { dayBox.append(el("button", { type: "button", class: "chip" + (st.days === n ? " on" : ""), onclick: function () { st.days = n; paint(); } }, n + " أيام")); });
      var days = build(st.goal, st.days, st.v || 0);
      days.forEach(function (d) {
        prev.append(el("div", { class: "gen-day" }, el("b", {}, d.name), el("span", { class: "muted small" }, " — " + d.focus + " · " + d.exercises.length + " تمارين"),
          el("div", { class: "muted small" }, d.exercises.map(function (e) { return e.name; }).join(" • "))));
      });
    }
    paint();
    dlg.textContent = "";
    dlg.append(el("h3", { style: "margin:0 0 6px" }, "🤖 مولّد الخطة"),
      el("div", { class: "muted small" }, "اختار هدفك وعدد أيام التمرين في الأسبوع، وأنا أبني الجدول من مكتبة التمارين."),
      el("label", {}, "الهدف"), goalBox, el("label", {}, "أيام التمرين في الأسبوع"), dayBox,
      el("label", {}, "معاينة الجدول"), prev,
      el("div", { class: "muted small", style: "margin-top:8px" }, "هتتضاف الأيام دي لصفحة التمارين، وأي خطة مولّدة قديمة هتتستبدل. أيامك اللي كتبتها بإيدك مش هتتلمس."),
      el("div", { class: "row", style: "margin-top:14px" },
        el("button", { type: "button", class: "btn primary", onclick: function () {
          Dola.workoutsAPI.addDays(build(st.goal, st.days, st.v || 0), true); UI.closeDialog(dlg); UI.toast("✅ الخطة اتضافت (" + st.days + " أيام)");
        } }, "أضف الخطة"),
        el("button", { type: "button", class: "btn soft", onclick: function () { st.v = (st.v || 0) + 1; paint(); } }, "🔀 بدّل التمارين"),
        el("button", { type: "button", class: "btn", onclick: function () { UI.closeDialog(dlg); } }, "إلغاء")));
    UI.openDialog(dlg);
  }

  Dola.planGen = { open: open, build: build };
})();
