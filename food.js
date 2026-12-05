/* حاسبة الأكل: اكتب الكمية واسم الأكلة وهتشوف السعرات والبروتين والكارب والدهون */
(function () {
  "use strict";
  var U = Dola.util, el = U.el, UI = Dola.ui, C = Dola.calc;
  var S = { date: new Date(), meal: 1, q: "", cat: null };
  var sum, dateLbl, nextBtn, input, resBox, logBox, mealChips, catChips;

  function key() { return U.dayKey(S.date); }
  function entries() { return Dola.log.day(key()); }
  function save(a) { Dola.log.save(key(), a); }
  function isToday() { return key() === U.dayKey(new Date()); }

  /* ---------- تحليل النص ---------- */
  var GRAM = /(^|\s)(جم|جرام|جرامات|غرام|g|gm|gram|grams)(?=\s|$)/g;
  var KILO = /(^|\s)(كجم|كيلو|كيلوجرام|kg)(?=\s|$)/g;
  var UNITS = /(^|\s)(حبه|حبات|حبتين|قطعه|قطع|شريحه|شرايح|شريحتين|سكوب|ملعقه|ملاعق|رغيف|علبه|علب|كوب|فنجان|لوح|قرص|اقراص|تمره|تمرات|من|و)(?=\s|$)/g;

  function parse(raw) {
    var q = U.norm(raw), m = q.match(/(\d+(?:\.\d+)?)/);
    var P = { n: m ? parseFloat(m[1]) : null, gram: false, kg: false, tokens: [] };
    var rest = q.replace(/(\d+(?:\.\d+)?)/, " ");
    rest = rest.replace(KILO, function () { P.kg = true; return " "; });
    rest = rest.replace(GRAM, function () { P.gram = true; return " "; });
    rest = rest.replace(UNITS, " ").replace(UNITS, " ");
    P.tokens = rest.split(/\s+/).filter(Boolean);
    return P;
  }

  function search(tokens) {
    var out = [], idx = 0;
    C.allFoods().forEach(function (f) {
      idx++;
      var name = U.norm(f.ar), hay = name + " " + U.norm(f.al || "");
      var ok = tokens.every(function (t) { return hay.indexOf(t) >= 0; });
      if (!ok) return;
      var s = 0;
      tokens.forEach(function (t) { s += name.indexOf(t) === 0 ? 3 : name.indexOf(t) >= 0 ? 2 : 1; });
      out.push({ f: f, s: s - idx / 1000 });
    });
    out.sort(function (a, b) { return b.s - a.s; });
    return out.slice(0, 8).map(function (x) { return x.f; });
  }

  function amount(f, P) {
    var n = P.n;
    if (n == null) return f.u ? { g: f.ug, label: "1 " + f.u + " (" + U.fmt(f.ug) + " جم)" } : { g: 100, label: "100 جم" };
    if (P.kg) return { g: n * 1000, label: U.fmt(n) + " كجم" };
    if (!P.gram && f.u && n <= 20) return { g: n * f.ug, label: U.fmt(n) + " " + f.u + " = " + U.fmt(n * f.ug) + " جم" };
    return { g: n, label: U.fmt(n) + " جم" };
  }

  /* ---------- الإضافة ---------- */
  function addEntry(foodId, grams) {
    var a = entries().slice();
    a.push({ id: U.uid(), food: foodId, grams: U.r(grams, 1), meal: S.meal });
    save(a);
    input.value = ""; S.q = ""; renderResults(); renderAll();
    UI.toast("اتضافت للوجبة " + S.meal + " ✅");
  }

  function foodRow(f, am) {
    var m = C.macros(f, am.g);
    var info = el("div", { class: "grow" }, el("div", { class: "res-n" }, f.ar),
      el("div", { class: "muted small" }, am.label), UI.pills(m));
    return el("button", { type: "button", class: "res-i", onclick: function () { addEntry(f.id, am.g); } },
      el("div", { class: "res-e" }, f.e || "🍽️"), info, el("span", { class: "res-add", "aria-hidden": "true" }, "+"));
  }

  function renderResults() {
    resBox.textContent = "";
    var P = parse(S.q), list;
    if (P.tokens.length) {
      list = search(P.tokens);
      if (!list.length) {
        resBox.append(el("div", { class: "hint" }, "مش لاقي \"" + S.q.trim() + "\". جرّب كلمة تانية، أو أضف الأكلة بنفسك من زرار \"أكلة جديدة\"."));
        return;
      }
    } else if (S.cat) {
      list = C.allFoods().filter(function (f) { return f.cat === S.cat; });
      P = { n: null, tokens: [] };
    } else {
      resBox.append(el("div", { class: "hint" },
        "اكتب الكمية واسم الأكلة، مثلاً: \"200 فراخ\" أو \"300 رز\" أو \"3 بيض\". أو اختار قسم من تحت."));
      return;
    }
    if (P.n == null && P.tokens.length) resBox.append(el("div", { class: "hint" }, "لو كتبت رقم قبل الاسم هتحسب الكمية دي. دلوقتي معروضة الكمية الافتراضية."));
    var wrap = el("div", { class: "res" });
    list.forEach(function (f) { wrap.append(foodRow(f, amount(f, P))); });
    resBox.append(wrap);
  }

  /* ---------- السجل ---------- */
  function renderLog() {
    logBox.textContent = "";
    var list = entries(), fm = C.foodMap();
    if (!list.length) {
      logBox.append(el("div", { class: "empty" }, el("div", { class: "big" }, "🍽️"), el("div", {}, "لسه ما سجلتش أي أكل في اليوم ده")));
      return;
    }
    var meals = {};
    list.forEach(function (e) { (meals[e.meal] = meals[e.meal] || []).push(e); });
    Object.keys(meals).sort(function (a, b) { return a - b; }).forEach(function (mk) {
      var card = el("div", { class: "card" });
      card.append(el("div", { class: "meal-h" }, el("b", {}, "🍽️ وجبة " + mk), UI.pills(C.total(meals[mk]))));
      meals[mk].forEach(function (e) {
        var f = fm[e.food]; if (!f) return;
        var inp = el("input", { type: "number", min: "0", step: "any", inputmode: "decimal", class: "grams", value: String(e.grams), "aria-label": "الكمية بالجرام" });
        inp.addEventListener("change", function () {
          var v = parseFloat(inp.value); if (!(v >= 0)) { inp.value = e.grams; return; }
          var a = entries().map(function (x) { return x.id === e.id ? Object.assign({}, x, { grams: v }) : x; });
          save(a); renderAll();
        });
        var del = el("button", { type: "button", class: "x", "aria-label": "حذف", onclick: function () {
          save(entries().filter(function (x) { return x.id !== e.id; })); renderAll();
        } }, "✕");
        card.append(el("div", { class: "entry" }, el("div", { class: "e" }, f.e || "🍽️"),
          el("div", { class: "grow" }, el("div", { style: "font-weight:700" }, f.ar), UI.pills(C.macros(f, e.grams))),
          inp, el("span", { class: "muted small" }, "جم"), del));
      });
      logBox.append(card);
    });
  }

  function renderSummary() { sum.update(C.total(entries()), C.goals()); }
  function renderDate() {
    dateLbl.textContent = (isToday() ? "اليوم · " : "") + U.dayLabel(S.date);
    nextBtn.disabled = isToday(); nextBtn.style.opacity = isToday() ? ".35" : "1";
  }
  function renderAll() { renderSummary(); renderLog(); }
  function shift(n) { S.date = new Date(S.date.getFullYear(), S.date.getMonth(), S.date.getDate() + n); renderDate(); renderAll(); }

  /* ---------- أكلة جديدة ---------- */
  function customDialog() {
    var d = el("dialog"), f = {};
    function field(id, label, type, ph) {
      var i = el("input", { type: type || "text", placeholder: ph || "", inputmode: type === "number" ? "decimal" : "text", step: "any" });
      f[id] = i; return el("div", {}, el("label", {}, label), i);
    }
    var form = el("form", { method: "dialog" }, el("h3", { style: "margin:0 0 2px" }, "⭐ أكلة جديدة"),
      el("p", { class: "muted small", style: "margin:0" }, "القيم لكل 100 جرام (موجودة على علبة المنتج)."));
    form.append(field("name", "اسم الأكلة", "text", "مثلاً: بروتين بار"));
    var g = el("div", { class: "g2" });
    g.append(field("k", "🔥 سعرات", "number"), field("p", "💪 بروتين", "number"), field("c", "🍞 كارب", "number"), field("f", "🧈 دهون", "number"),
      field("u", "اسم الوحدة (اختياري)", "text", "مثلاً: قطعة"), field("ug", "وزن الوحدة بالجرام", "number"));
    form.append(g, el("div", { class: "row", style: "margin-top:14px" },
      el("button", { type: "submit", class: "btn primary" }, "حفظ"),
      el("button", { type: "button", class: "btn", onclick: function () { UI.closeDialog(d); d.remove(); } }, "إلغاء")));
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = f.name.value.trim();
      if (!name || f.k.value === "") { UI.toast("اكتب الاسم والسعرات"); return; }
      var item = { id: "c-" + U.uid(), ar: name, cat: "ready", k: +f.k.value || 0, p: +f.p.value || 0, c: +f.c.value || 0, f: +f.f.value || 0, e: "⭐", custom: true };
      if (f.u.value.trim() && +f.ug.value > 0) { item.u = f.u.value.trim(); item.ug = +f.ug.value; }
      var arr = U.store.get("dola.custom", []); arr.push(item); U.store.set("dola.custom", arr); C.resetFoods();
      UI.closeDialog(d); d.remove(); input.value = "1 " + name; S.q = input.value; renderResults(); UI.toast("اتحفظت ⭐");
    });
    d.append(form); document.body.append(d); UI.openDialog(d);
  }

  /* ---------- البناء ---------- */
  function init() {
    var root = U.$("#tab-food"); root.textContent = "";
    var prev = el("button", { type: "button", "aria-label": "اليوم اللي قبله", onclick: function () { shift(-1); } }, "›");
    nextBtn = el("button", { type: "button", "aria-label": "اليوم اللي بعده", onclick: function () { shift(1); } }, "‹");
    dateLbl = el("b", {});
    root.append(el("div", { class: "datebar" }, prev, dateLbl, nextBtn));

    sum = UI.summary(); root.append(sum.node);
    root.append(el("div", { class: "row", style: "margin:-2px 0 12px;justify-content:center" },
      el("button", { type: "button", class: "btn soft sm", onclick: function () { UI.goalsDialog(function () { renderSummary(); var h = Dola.mods.home; if (h && h.refresh) h.refresh(); }); } }, "🎯 عدّل أهدافك")));

    var card = el("div", { class: "card" });
    card.append(el("h3", {}, "➕ سجّل أكلك"));
    input = el("input", { type: "search", placeholder: "مثلاً: 200 فراخ  ·  300 رز  ·  3 بيض", "aria-label": "اكتب الكمية واسم الأكلة", autocomplete: "off", enterkeyhint: "search" });
    input.addEventListener("input", function () { S.q = input.value; renderResults(); });
    card.append(el("div", { class: "searchbox" }, el("span", { class: "mag" }, "🔎"), input));

    mealChips = el("div", { class: "scroller", style: "margin-top:10px" });
    function drawMeals() {
      mealChips.textContent = "";
      for (var i = 1; i <= 6; i++) (function (n) {
        mealChips.append(el("button", { type: "button", class: "chip" + (S.meal === n ? " on" : ""), onclick: function () { S.meal = n; drawMeals(); } }, "وجبة " + n));
      })(i);
    }
    drawMeals();
    card.append(el("div", { class: "muted small", style: "margin-top:10px" }, "هتتضاف على:"), mealChips);

    catChips = el("div", { class: "scroller" });
    function drawCats() {
      catChips.textContent = "";
      Dola.data.foods.cats.forEach(function (c) {
        catChips.append(el("button", { type: "button", class: "chip" + (S.cat === c.id ? " on" : ""), onclick: function () {
          S.cat = S.cat === c.id ? null : c.id; input.value = ""; S.q = ""; drawCats(); renderResults();
        } }, c.e + " " + c.ar));
      });
    }
    drawCats();
    card.append(catChips);
    resBox = el("div", {}); card.append(resBox);
    card.append(el("div", { class: "row", style: "margin-top:10px" },
      el("button", { type: "button", class: "btn sm", onclick: customDialog }, "⭐ أكلة جديدة مش موجودة؟")));
    root.append(card);

    root.append(el("h2", { class: "sec" }, "📒 سجل اليوم"));
    logBox = el("div", {}); root.append(logBox);

    root.append(el("div", { class: "row", style: "justify-content:center;margin-top:6px" },
      el("button", { type: "button", class: "btn soft", onclick: function () { Dola.food.loadPlan(); } }, "📥 حمّل خطة الدايت"),
      el("button", { type: "button", class: "btn danger", onclick: function () {
        if (entries().length && confirm("تمسح كل أكل اليوم ده؟")) { save([]); renderAll(); }
      } }, "🗑️ امسح اليوم")));

    renderDate(); renderResults(); renderAll();
  }

  Dola.food = {
    todayTotals: function () { return C.total(Dola.log.day(U.dayKey(new Date()))); },
    loadPlan: function () {
      var cur = entries();
      if (cur.length && !confirm("هتتضاف خطة الدايت فوق الأكل الموجود. تكمّل؟")) return;
      var add = C.planEntries().map(function (e) { return { id: U.uid(), food: e.food, grams: e.grams, meal: e.meal }; });
      save(cur.concat(add)); renderAll(); UI.toast("اتحمّلت الخطة ✅");
      if (Dola.current !== "food") Dola.go("food");
    }
  };

  Dola.mods.food = {
    init: init,
    show: function () { S.date = S.date; renderDate(); renderAll(); }
  };
})();
