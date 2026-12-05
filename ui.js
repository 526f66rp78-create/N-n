/* مكوّنات واجهة مشتركة: ملخص التغذية (حلقة + ماكروز)، إشعارات، نوافذ */
(function () {
  "use strict";
  var U = Dola.util, el = U.el;
  var UI = Dola.ui = {};
  var NS = "http://www.w3.org/2000/svg", seq = 0;

  function svg(tag, attrs) {
    var n = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    return n;
  }

  UI.toast = function (msg) {
    var box = U.$("#toast"); box.textContent = ""; box.append(el("span", {}, msg)); box.hidden = false;
    clearTimeout(UI._tt); UI._tt = setTimeout(function () { box.hidden = true; }, 1700);
  };

  UI.openDialog = function (d) { if (typeof d.showModal === "function") d.showModal(); else d.setAttribute("open", ""); };
  UI.closeDialog = function (d) { if (typeof d.close === "function") d.close(); else d.removeAttribute("open"); };

  UI.pills = function (m, opt) {
    opt = opt || {};
    var box = el("div", { class: "pills" });
    if (opt.kcal !== false) box.append(el("span", { class: "pill p-kcal" }, "🔥 " + U.fmt(m.k)));
    box.append(el("span", { class: "pill p-pro" }, "💪 " + U.fmt(m.p, 1)));
    box.append(el("span", { class: "pill p-carb" }, "🍞 " + U.fmt(m.c, 1)));
    box.append(el("span", { class: "pill p-fat" }, "🧈 " + U.fmt(m.f, 1)));
    return box;
  };

  /* شريط توزيع السعرات على بروتين/كارب/دهون */
  UI.split = function () {
    var bar = el("div", { class: "split" }), segs = {};
    ["pro", "carb", "fat"].forEach(function (k) {
      var i = el("i", { class: "f-" + k }); i.style.width = "0%"; segs[k] = i; bar.append(i);
    });
    var lg = el("div", { class: "legend" }), labels = {};
    [["pro", "بروتين", "d-pro"], ["carb", "كارب", "d-carb"], ["fat", "دهون", "d-fat"]].forEach(function (a) {
      var s = el("span", {}, el("span", { class: "dot " + a[2] }), a[1] + " ");
      var v = el("b", {}, "0%"); labels[a[0]] = v; s.append(v); lg.append(s);
    });
    var node = el("div", {}, bar, lg);
    return {
      node: node,
      update: function (t) {
        var kp = t.p * 4, kc = t.c * 4, kf = t.f * 9, sum = kp + kc + kf;
        var sh = sum ? { pro: kp / sum, carb: kc / sum, fat: kf / sum } : { pro: 0, carb: 0, fat: 0 };
        Object.keys(sh).forEach(function (k) {
          segs[k].style.width = (sh[k] * 100).toFixed(1) + "%";
          labels[k].textContent = Math.round(sh[k] * 100) + "%";
        });
      }
    };
  };

  /* الملخص الكامل: حلقة السعرات + أشرطة الماكروز + توزيع */
  UI.summary = function () {
    var id = "rg" + (++seq), C = 2 * Math.PI * 58;
    var ring = svg("svg", { viewBox: "0 0 148 148" });
    var defs = svg("defs"), g1 = svg("linearGradient", { id: id, x1: "0", y1: "0", x2: "1", y2: "1" });
    var s1 = svg("stop", { offset: "0%", "stop-color": "#ff7a45" }), s2 = svg("stop", { offset: "100%", "stop-color": "#ec4899" });
    g1.append(s1, s2); defs.append(g1);
    var bgc = svg("circle", { cx: 74, cy: 74, r: 58, fill: "none", "stroke-width": 14, class: "bgc" });
    var fg = svg("circle", { cx: 74, cy: 74, r: 58, fill: "none", "stroke-width": 14, "stroke-linecap": "round", stroke: "url(#" + id + ")", class: "fg", "stroke-dasharray": C, "stroke-dashoffset": C });
    ring.append(defs, bgc, fg);

    var big = el("b", {}, "0"), sub = el("span", {}, "سعرة");
    var rc = el("div", { class: "ring-c" }, big, sub, el("span", { class: "goalTxt" }, ""));
    var goalTxt = rc.lastChild;
    var ringBox = el("div", { class: "ring" }, ring, rc);

    var bars = el("div", { class: "bars" }), parts = {};
    [["pro", "💪 بروتين", "p"], ["carb", "🍞 كارب", "c"], ["fat", "🧈 دهون", "f"]].forEach(function (a) {
      var v = el("span", {}, "0 / 0 جم"), fill = el("div", { class: "fill f-" + a[0] });
      parts[a[0]] = { v: v, fill: fill, key: a[2] };
      bars.append(el("div", {}, el("div", { class: "bar-h" }, el("span", {}, a[1]), v), el("div", { class: "track" }, fill)));
    });

    var msg = el("div", { class: "sum-msg" }, "");
    var split = UI.split();
    var node = el("div", { class: "sum" }, el("div", { class: "sum-top" }, ringBox, bars), msg, split.node);

    return {
      node: node,
      update: function (t, g) {
        var pct = g.k ? t.k / g.k : 0;
        fg.setAttribute("stroke-dashoffset", C * (1 - Math.min(pct, 1)));
        if (pct > 1.05) { s1.setAttribute("stop-color", "#f43f5e"); s2.setAttribute("stop-color", "#be123c"); }
        else { s1.setAttribute("stop-color", "#ff7a45"); s2.setAttribute("stop-color", "#ec4899"); }
        U.tween(big, Math.round(t.k));
        goalTxt.textContent = "من " + U.fmt(g.k);
        Object.keys(parts).forEach(function (k) {
          var p = parts[k], have = t[p.key], want = g[p.key];
          p.v.textContent = U.fmt(have, 1) + " / " + U.fmt(want) + " جم";
          p.fill.style.width = Math.min(100, want ? have / want * 100 : 0) + "%";
        });
        split.update(t);
        var m;
        if (t.k < 1) m = "ابدأ سجّل أكلك النهاردة 🍽️";
        else if (pct < 0.5) m = "لسه قدامك كتير، كمّل 💪";
        else if (pct < 0.95) m = "فاضل " + U.fmt(g.k - t.k) + " سعرة على هدفك 🔥";
        else if (pct <= 1.05) m = "وصلت هدف السعرات ✅";
        else m = "زودت " + U.fmt(t.k - g.k) + " سعرة عن الهدف ⚠️";
        if (g.p && t.p >= g.p) m += " · هدف البروتين اتحقق 🎉";
        msg.textContent = m;
      }
    };
  };

  /* نافذة تعديل الأهداف */
  UI.goalsDialog = function (onSave) {
    var g = Dola.calc.goals(), inputs = {};
    var d = el("dialog");
    var form = el("form", { method: "dialog" }, el("h3", { style: "margin:0 0 4px" }, "🎯 أهدافك اليومية"),
      el("p", { class: "muted small", style: "margin:0 0 6px" }, "مبدئياً الأهداف مبنية على خطة الدايت. عدّلها زي ما تحب."));
    var grid = el("div", { class: "g2" });
    [["k", "🔥 السعرات"], ["p", "💪 بروتين (جم)"], ["c", "🍞 كارب (جم)"], ["f", "🧈 دهون (جم)"]].forEach(function (a) {
      var inp = el("input", { type: "number", min: "0", inputmode: "numeric", value: String(g[a[0]]) });
      inputs[a[0]] = inp; grid.append(el("div", {}, el("label", {}, a[1]), inp));
    });
    var row = el("div", { class: "row", style: "margin-top:14px" },
      el("button", { type: "submit", class: "btn primary" }, "حفظ"),
      el("button", { type: "button", class: "btn", onclick: function () { UI.closeDialog(d); } }, "إلغاء"),
      el("button", { type: "button", class: "btn danger sm", onclick: function () {
        U.store.set("dola.goals", null); UI.closeDialog(d); d.remove(); onSave(); UI.toast("رجعت الأهداف للخطة");
      } }, "رجّعها للخطة"));
    form.append(grid, row);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      Dola.calc.setGoals({ k: +inputs.k.value || 0, p: +inputs.p.value || 0, c: +inputs.c.value || 0, f: +inputs.f.value || 0 });
      UI.closeDialog(d); d.remove(); onSave(); UI.toast("اتحفظت الأهداف ✅");
    });
    d.append(form); document.body.append(d); UI.openDialog(d);
  };
})();
