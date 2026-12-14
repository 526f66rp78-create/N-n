/* الرئيسية: ملخص النهاردة + اختصارات */
(function () {
  "use strict";
  var U = Dola.util, el = U.el, UI = Dola.ui;
  var sum, hello, streak;

  function greet() {
    var h = new Date().getHours();
    return h < 12 ? "صباح الخير ☀️" : h < 18 ? "أهلاً يا دولا ✨" : "مساء الخير 🌙";
  }

  function tile(cls, e, title, sub, go) {
    return el("button", { type: "button", class: "tile " + cls, onclick: function () { Dola.go(go); } },
      el("div", { class: "e" }, e), el("b", {}, title), el("span", {}, sub));
  }

  function refresh() {
    if (sum) sum.update(Dola.food.todayTotals(), Dola.calc.goals());
    if (streak && streak.parentNode) { var n = Dola.prog.homeCard(); streak.replaceWith(n); streak = n; }
  }

  Dola.mods.home = {
    init: function () {
      var root = U.$("#tab-home"); root.textContent = "";
      hello = el("div", { class: "hello" }, el("h2", {}, greet()), el("p", {}, U.dayLabel(new Date())));
      sum = UI.summary();
      var plan = Dola.data.diet.meals.length, days = Dola.data.workouts.days.length;
      streak = Dola.prog.homeCard();
      root.append(hello, sum.node, streak,
        el("div", { class: "row", style: "justify-content:center;margin:-2px 0 14px" },
          el("button", { type: "button", class: "btn soft sm", onclick: function () { UI.goalsDialog(refresh); } }, "🎯 عدّل أهدافك")),
        el("div", { class: "tiles" },
          tile("t1", "🥗", "سجّل أكلك", "احسب السعرات والماكروز", "food"),
          tile("t2", "📋", "خطة الدايت", plan + " وجبات في اليوم", "diet"),
          tile("t3", "💪", "التمارين", days + (days === 1 ? " يوم" : " أيام") + " متسجلة", "workouts"),
          tile("t5", "📈", "تقدّمك", "أوزانك وقياساتك وشاراتك", "progress"),
          tile("t4", "🧍", "الجسم 3D", "دوس على العضلة وشوف تمارينها", "body")));
      refresh();
    },
    show: function () { hello.firstChild.textContent = greet(); refresh(); },
    refresh: refresh
  };
})();
