/* التشغيل: تحميل البيانات ثم تهيئة كل الأقسام */
(function () {
  "use strict";
  var U = Dola.util;

  function getJSON(name) {
    return fetch(Dola.path(name)).then(function (r) {
      if (!r.ok) throw new Error(name + " " + r.status);
      return r.json();
    });
  }

  Dola.initTheme();
  Dola.buildNav();

  Promise.all(["foods.json", "diet.json", "workouts.json", "muscles.json"].map(getJSON))
    .then(function (res) {
      Dola.data = { foods: res[0], diet: res[1], workouts: res[2], muscles: res[3] };
      ["home", "food", "diet", "workouts", "progress"].forEach(function (id) { Dola.mods[id].init(); });
      Dola.mods.body = {
        show: function () { if (window.DolaBody) DolaBody.resize(); }
      };
      window.DolaBody.init(U.$("#tab-body"), { muscles: Dola.data.muscles, plan: Dola.workoutPlan() });
      if (window.DolaBody && DolaBody.setHeat) DolaBody.setHeat(Dola.prog.heat());
      var h = (location.hash || "").replace("#", "");
      Dola.go(h || "home", true);
    })
    .catch(function (e) {
      var box = U.$("#error");
      box.textContent = "مقدرتش أحمّل ملفات البيانات. افتح الصفحة من رابط GitHub Pages، أو شغّل سيرفر محلي (python -m http.server). تفاصيل: " + e.message;
      box.hidden = false;
    });
})();
