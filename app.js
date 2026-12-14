/* النواة: أدوات مساعدة، تخزين، تنقل بين التبويبات، حسابات التغذية */
(function () {
  "use strict";
  var Dola = window.Dola = { mods: {}, data: null, current: null };
  var U = Dola.util = {};

  var meta = document.querySelector('meta[name="dola-flat"]');
  var flat = !!meta && meta.getAttribute("content") === "1";
  Dola.path = function (f) { return (flat ? "" : "data/") + f; };

  U.$ = function (s, r) { return (r || document).querySelector(s); };
  U.el = function (tag, props) {
    var n = document.createElement(tag);
    props = props || {};
    Object.keys(props).forEach(function (k) {
      if (k === "class") n.className = props[k];
      else if (k.indexOf("on") === 0) n.addEventListener(k.slice(2), props[k]);
      else n.setAttribute(k, props[k]);
    });
    for (var i = 2; i < arguments.length; i++) { var c = arguments[i]; if (c != null && c !== false) n.append(c); }
    return n;
  };
  U.store = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  U.uid = function () { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); };
  U.r = function (n, d) { var m = Math.pow(10, d || 0); return Math.round(n * m) / m; };
  U.fmt = function (n, d) { return U.r(n, d || 0).toLocaleString("en-US"); };
  U.pad = function (n) { return (n < 10 ? "0" : "") + n; };
  U.dayKey = function (d) { d = d || new Date(); return d.getFullYear() + "-" + U.pad(d.getMonth() + 1) + "-" + U.pad(d.getDate()); };
  U.dayLabel = function (d) {
    try { return d.toLocaleDateString("ar-EG-u-nu-latn", { weekday: "long", day: "numeric", month: "long" }); }
    catch (e) { return U.dayKey(d); }
  };
  /* توحيد النص العربي للبحث: بدون تشكيل، الألف/الياء/التاء المربوطة موحّدة، وأرقام لاتينية */
  U.norm = function (s) {
    return String(s || "").toLowerCase()
      .replace(/[ً-ٰٟـ]/g, "")
      .replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه")
      .replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 1632); })
      .replace(/٫/g, ".").replace(/،/g, " ");
  };
  U.tween = function (node, to, dec) {
    var from = parseFloat(node.getAttribute("data-v")) || 0, t0 = performance.now(), dur = 600;
    node.setAttribute("data-v", to);
    if (from === to) { node.textContent = U.fmt(to, dec); return; }
    (function step(t) {
      var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      node.textContent = U.fmt(from + (to - from) * e, dec);
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  };

  /* ---------- الثيم ---------- */
  var root = document.documentElement;
  Dola.isDark = function () {
    var t = root.getAttribute("data-theme");
    if (t) return t === "dark";
    return !!(window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
  };
  function applyTheme(t) {
    if (t) root.setAttribute("data-theme", t); else root.removeAttribute("data-theme");
    var b = U.$("#themeBtn"); if (b) b.textContent = Dola.isDark() ? "☀️" : "🌙";
  }
  Dola.initTheme = function () {
    applyTheme(U.store.get("dola.theme", null));
    U.$("#themeBtn").addEventListener("click", function () {
      var next = Dola.isDark() ? "light" : "dark";
      U.store.set("dola.theme", next); applyTheme(next);
    });
  };

  /* ---------- التنقل ---------- */
  var TABS = [
    { id: "home", ar: "الرئيسية", ic: "🏠" },
    { id: "food", ar: "الأكل", ic: "🥗" },
    { id: "diet", ar: "الدايت", ic: "📋" },
    { id: "workouts", ar: "التمارين", ic: "💪" },
    { id: "progress", ar: "التقدم", ic: "📈" },
    { id: "body", ar: "الجسم", ic: "🧍" }
  ];
  Dola.tabs = TABS;
  Dola.go = function (id, silent) {
    if (!TABS.some(function (t) { return t.id === id; })) id = "home";
    TABS.forEach(function (t) {
      var sec = U.$("#tab-" + t.id); if (sec) { sec.hidden = t.id !== id; sec.classList.remove("page"); }
    });
    var cur = U.$("#tab-" + id); void cur.offsetWidth; cur.classList.add("page");
    Array.prototype.forEach.call(U.$("#nav").children, function (b) { b.classList.toggle("on", b.getAttribute("data-t") === id); });
    Dola.current = id;
    if (!silent) { try { history.replaceState(null, "", "#" + id); } catch (e) { /* file:// */ } }
    window.scrollTo(0, 0);
    var m = Dola.mods[id]; if (m && m.show) m.show();
  };
  Dola.buildNav = function () {
    var nav = U.$("#nav");
    TABS.forEach(function (t) {
      nav.append(U.el("button", { type: "button", "data-t": t.id, onclick: function () { Dola.go(t.id); } },
        U.el("span", { class: "ic" }, t.ic), U.el("span", {}, t.ar)));
    });
  };

  /* ---------- حسابات التغذية ---------- */
  Dola.calc = {
    foodMap: function () {
      if (Dola._fm) return Dola._fm;
      var m = {};
      Dola.data.foods.foods.forEach(function (f) { m[f.id] = f; });
      U.store.get("dola.custom", []).forEach(function (f) { m[f.id] = f; });
      return (Dola._fm = m);
    },
    resetFoods: function () { Dola._fm = null; },
    allFoods: function () {
      var c = U.store.get("dola.custom", []);
      return c.concat(Dola.data.foods.foods);
    },
    macros: function (food, grams) {
      var k = grams / 100;
      return { k: food.k * k, p: food.p * k, c: food.c * k, f: food.f * k };
    },
    total: function (entries) {
      var t = { k: 0, p: 0, c: 0, f: 0 }, fm = Dola.calc.foodMap();
      entries.forEach(function (e) {
        var f = fm[e.food]; if (!f) return;
        var m = Dola.calc.macros(f, e.grams);
        t.k += m.k; t.p += m.p; t.c += m.c; t.f += m.f;
      });
      return t;
    },
    planEntries: function () {
      var out = [];
      Dola.data.diet.meals.forEach(function (meal, i) {
        meal.items.forEach(function (it) { out.push({ food: it.food, grams: it.grams, meal: i + 1 }); });
      });
      return out;
    },
    goals: function () {
      var g = U.store.get("dola.goals", null);
      if (g) return g;
      var t = Dola.calc.total(Dola.calc.planEntries());
      return { k: Math.round(t.k / 50) * 50, p: Math.round(t.p / 5) * 5, c: Math.round(t.c / 5) * 5, f: Math.round(t.f / 5) * 5 };
    },
    setGoals: function (g) { U.store.set("dola.goals", g); }
  };

  /* سجل الأكل حسب اليوم */
  Dola.log = {
    all: function () { return U.store.get("dola.log", {}); },
    day: function (key) { return Dola.log.all()[key] || []; },
    save: function (key, entries) {
      var a = Dola.log.all();
      if (entries.length) a[key] = entries; else delete a[key];
      U.store.set("dola.log", a);
    }
  };
})();
