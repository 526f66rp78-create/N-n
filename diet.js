/* الدايت: عرض خطة الأكل بالقيم المحسوبة من قاعدة الأكل */
(function () {
  "use strict";
  var U = Dola.util, el = U.el, UI = Dola.ui, C = Dola.calc;

  Dola.mods.diet = {
    init: function () {
      var root = U.$("#tab-diet"); root.textContent = "";
      var diet = Dola.data.diet, fm = C.foodMap(), all = [];

      root.append(el("div", { class: "hello" }, el("h2", {}, "📋 " + diet.plan_name), el("p", {}, "كل وجبة بقيمها الغذائية التقريبية")));

      var totalBox = el("div", {});
      root.append(totalBox);

      diet.meals.forEach(function (meal, i) {
        var items = meal.items.map(function (it) { return { food: it.food, grams: it.grams }; });
        all = all.concat(items);
        var t = C.total(items);
        var card = el("div", { class: "meal-card" },
          el("div", { class: "meal-top mt" + (i % 4) }, el("b", {}, meal.emoji + " " + meal.name), el("span", {}, "🔥 " + U.fmt(t.k) + " سعرة")));
        var body = el("div", { class: "meal-body" });
        meal.items.forEach(function (it) {
          var f = fm[it.food]; if (!f) return;
          var line = el("div", { class: "item" },
            el("div", { class: "spread" }, el("span", { class: "nm" }, (f.e || "") + " " + it.label), el("span", { class: "muted small" }, U.fmt(it.grams) + " جم")),
            UI.pills(C.macros(f, it.grams)));
          if (it.note) line.append(el("div", { class: "muted small" }, "ℹ️ " + it.note));
          body.append(line);
        });
        body.append(el("div", { class: "item" }, el("div", { class: "muted small", style: "margin-bottom:4px" }, "إجمالي الوجبة"), UI.pills(t)));
        card.append(body); root.append(card);
      });

      var T = C.total(all), sp = UI.split();
      sp.update(T);
      totalBox.append(el("div", { class: "sum" },
        el("div", { class: "spread" }, el("div", {}, el("div", { class: "muted small" }, "إجمالي الخطة في اليوم"),
          el("div", { style: "font-size:2rem;font-weight:800;line-height:1.2" }, "🔥 " + U.fmt(T.k) + " ", el("span", { class: "muted small" }, "سعرة"))),
          el("div", {}, UI.pills(T, { kcal: false }))),
        sp.node));

      var actions = el("div", { class: "row", style: "justify-content:center;margin:4px 0 12px" },
        el("button", { type: "button", class: "btn primary", onclick: function () { Dola.food.loadPlan(); } }, "📥 حمّل الخطة في الحاسبة"),
        el("button", { type: "button", class: "btn soft", onclick: function () {
          Dola.calc.setGoals({ k: Math.round(T.k / 50) * 50, p: Math.round(T.p / 5) * 5, c: Math.round(T.c / 5) * 5, f: Math.round(T.f / 5) * 5 });
          UI.toast("اتحطت الخطة كهدف لك 🎯");
          if (Dola.mods.home.refresh) Dola.mods.home.refresh();
        } }, "🎯 خليها هدفي"));
      root.append(actions);

      var d = el("details", { class: "card" }, el("summary", {}, "ملاحظات وافتراضات"));
      var ul = el("ul", { style: "margin:8px 0 0;padding-inline-start:20px" });
      diet.assumptions.forEach(function (a) { ul.append(el("li", {}, a)); });
      d.append(ul); root.append(d);
    }
  };
})();
