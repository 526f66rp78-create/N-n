/* مجسم الجسم 3D — من غير أي مكتبة خارجية.
 * الجسم مبني من مجسمات بيضاوية (Ellipsoids) بتتدور وتتعرض بإسقاط حقيقي،
 * وكل عضلة مقسومة لأجزاء (رؤوس) عشان نحدد التمرين بيستهدف إيه بالظبط. */
(function (global) {
  "use strict";

  /* ---------- هندسة الجسم ----------
   * [id, الجزء (null = الهيكل), x,y,z, a,b,c (أنصاف الأقطار), ميل z, أعلام]
   * أعلام: m = نسخة معكوسة للجهة التانية، a = بتتحرك مع الذراع */
  var RAW = [
    // الهيكل
    ["head", null, 0, .78, 0, .095, .12, .105, 0, ""],
    ["neck", null, 0, .645, -.005, .05, .07, .05, 0, ""],
    ["chestbase", null, 0, .40, 0, .205, .24, .115, 0, ""],
    ["waist", null, 0, .14, 0, .165, .16, .095, 0, ""],
    ["pelvis", null, 0, -.03, 0, .18, .11, .105, 0, ""],
    ["shoulderJ", null, .27, .47, 0, .06, .07, .06, 0, "ma"],
    ["upperarm", null, .31, .35, 0, .058, .14, .055, 0, "ma"],
    ["forearm", null, .335, .10, 0, .042, .15, .042, 0, "ma"],
    ["hand", null, .345, -.08, 0, .035, .055, .025, 0, "ma"],
    ["thigh", null, .10, -.30, 0, .095, .27, .09, -.04, "m"],
    ["shin", null, .10, -.66, 0, .075, .20, .065, 0, "m"],
    ["foot", null, .10, -.88, .05, .055, .03, .09, 0, "m"],

    // الصدر
    ["chest_up", "chest_up", .09, .475, .092, .095, .04, .038, 0, "m"],
    ["chest_mid", "chest_mid", .095, .425, .097, .10, .042, .038, 0, "m"],
    ["chest_low", "chest_low", .093, .372, .093, .095, .04, .036, 0, "m"],
    // الأكتاف
    ["delt_f", "delt_f", .27, .475, .06, .05, .075, .05, 0, "ma"],
    ["delt_s", "delt_s", .325, .47, 0, .042, .075, .058, 0, "ma"],
    ["delt_r", "delt_r", .27, .475, -.065, .05, .07, .045, 0, "ma"],
    // البايسبس
    ["bi_long", "bi_long", .325, .35, .043, .026, .105, .032, 0, "ma"],
    ["bi_short", "bi_short", .29, .35, .045, .026, .10, .03, 0, "ma"],
    // الترايسبس
    ["tri_long", "tri_long", .295, .36, -.045, .028, .115, .033, 0, "ma"],
    ["tri_lat", "tri_lat", .335, .35, -.03, .024, .105, .03, 0, "ma"],
    ["tri_med", "tri_med", .318, .26, -.04, .024, .05, .03, 0, "ma"],
    // الساعد
    ["fa_flex", "fa_flex", .335, .12, .03, .03, .14, .028, 0, "ma"],
    ["fa_ext", "fa_ext", .342, .14, -.03, .03, .13, .028, 0, "ma"],
    // البطن
    ["abs1", "abs_up", .043, .30, .095, .042, .033, .03, 0, "m"],
    ["abs2", "abs_up", .043, .23, .09, .042, .033, .03, 0, "m"],
    ["abs3", "abs_low", .043, .16, .085, .042, .033, .03, 0, "m"],
    ["abs4", "abs_low", .043, .09, .08, .042, .033, .03, 0, "m"],
    ["obl", "obl", .14, .19, .055, .04, .10, .045, 0, "m"],
    // الظهر
    ["trap_up", "trap_up", 0, .57, -.075, .12, .075, .045, 0, ""],
    ["trap_mid", "trap_mid", 0, .43, -.105, .095, .085, .03, 0, ""],
    ["lat_up", "lat_up", .135, .36, -.10, .075, .095, .03, -.3, "m"],
    ["lat_low", "lat_low", .105, .22, -.092, .06, .08, .03, -.15, "m"],
    ["lb", "lb", .04, .10, -.085, .034, .115, .03, 0, "m"],
    // المؤخرة
    ["glute_max", "glute_max", .088, -.07, -.095, .088, .095, .06, 0, "m"],
    ["glute_med", "glute_med", .15, .0, -.06, .045, .05, .045, 0, "m"],
    // الفخذ
    ["quad_rf", "quad_rf", .10, -.30, .075, .055, .22, .04, -.04, "m"],
    ["quad_vl", "quad_vl", .15, -.31, .04, .038, .20, .045, -.04, "m"],
    ["quad_vm", "quad_vm", .07, -.47, .06, .04, .085, .04, 0, "m"],
    ["ham_bf", "ham_bf", .125, -.33, -.065, .045, .20, .042, -.04, "m"],
    ["ham_st", "ham_st", .08, -.33, -.07, .04, .20, .04, -.04, "m"],
    // السمانة
    ["calf_g1", "calf_g", .075, -.62, -.04, .035, .10, .035, 0, "m"],
    ["calf_g2", "calf_g", .125, -.62, -.04, .035, .10, .035, 0, "m"],
    ["calf_s", "calf_s", .10, -.73, -.03, .04, .07, .03, 0, "m"]
  ];

  var ARM_PIVOT = [.27, .47], ARM_PSI = .1;
  var PARTS = [];

  function sigma(a, b, c, tz) {
    var cs = Math.cos(tz), sn = Math.sin(tz);
    var xa = [cs, sn, 0], ya = [-sn, cs, 0], za = [0, 0, 1];
    var S = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], i, j;
    for (i = 0; i < 3; i++) for (j = 0; j < 3; j++)
      S[i][j] = a * a * xa[i] * xa[j] + b * b * ya[i] * ya[j] + c * c * za[i] * za[j];
    return S;
  }

  function buildParts() {
    RAW.forEach(function (r, idx) {
      var flags = r[9], arm = flags.indexOf("a") >= 0, mirror = flags.indexOf("m") >= 0;
      var x = r[2], y = r[3], z = r[4], tz = r[8];
      if (arm) {
        var dx = x - ARM_PIVOT[0], dy = y - ARM_PIVOT[1];
        var cs = Math.cos(ARM_PSI), sn = Math.sin(ARM_PSI);
        x = ARM_PIVOT[0] + dx * cs - dy * sn;
        y = ARM_PIVOT[1] + dx * sn + dy * cs;
        tz += ARM_PSI;
      }
      function mk(side) {
        var sx = side === 1 ? x : -x, st = side === 1 ? tz : -tz;
        PARTS.push({
          id: r[0] + (side === 1 ? "" : "_L"), head: r[1], base: r[1] === null,
          c: [sx, y, z], S: sigma(r[5], r[6], r[7], st), order: PARTS.length
        });
      }
      mk(1);
      if (mirror) mk(-1);
    });
  }
  buildParts();

  /* ---------- ألوان ---------- */
  function hex(h) { return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)]; }
  function mix(c, t, w) {
    var o = hex(c), tt = t === "w" ? [255, 255, 255] : [0, 0, 0];
    return "rgb(" + Math.round(o[0] + (tt[0] - o[0]) * w) + "," + Math.round(o[1] + (tt[1] - o[1]) * w) + "," + Math.round(o[2] + (tt[2] - o[2]) * w) + ")";
  }
  var PAL = {
    dark: { bg: "#151a21", base: "#5d6573", edge: "rgba(0,0,0,.45)", muscle: "#b4574d", dim: "#5f4d4c", sel: "#2dd4bf", selSoft: "#1f9d90", prim: "#fb7a1e", sec: "#f2c744", label: "#ffffff", labelInk: "#111", pin: "#ffffff" },
    light: { bg: "#eef0ee", base: "#b9c0ca", edge: "rgba(0,0,0,.28)", muscle: "#c9665b", dim: "#d9c9c6", sel: "#0f9488", selSoft: "#5bbfb4", prim: "#ea580c", sec: "#e0a800", label: "#111", labelInk: "#fff", pin: "#111" }
  };
  var mq = global.matchMedia ? global.matchMedia("(prefers-color-scheme: dark)") : null;
  function pal() {
    var dark = (global.Dola && Dola.isDark) ? Dola.isDark() : !!(mq && mq.matches);
    return dark ? PAL.dark : PAL.light;
  }

  /* ---------- حالة ---------- */
  var S = {
    muscles: null, plan: {}, headGroup: {}, headName: {}, exById: {},
    group: null, head: null, exs: [], external: false,
    theta: 0.5, pitch: 0.12, target: null, auto: true,
    canvas: null, ctx: null, w: 0, h: 0, scale: 1, frame: [], drag: null, t0: 0,
    panel: null, chips: null, root: null
  };
  var reduce = global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) S.auto = false;

  function el(tag, props) {
    var n = document.createElement(tag);
    props = props || {};
    Object.keys(props).forEach(function (k) {
      if (k === "class") n.className = props[k];
      else if (k.indexOf("on") === 0) n.addEventListener(k.slice(2), props[k]);
      else n.setAttribute(k, props[k]);
    });
    for (var i = 2; i < arguments.length; i++) { var c = arguments[i]; if (c != null) n.append(c); }
    return n;
  }

  /* ---------- إسقاط ورسم ---------- */
  function matrix() {
    var c = Math.cos(S.theta), s = Math.sin(S.theta), cp = Math.cos(S.pitch), sp = Math.sin(S.pitch);
    return [[c, 0, s], [sp * s, cp, -sp * c], [-cp * s, sp, cp * c]];
  }

  function project() {
    var M = matrix(), out = [], i, p, k, l;
    for (i = 0; i < PARTS.length; i++) {
      p = PARTS[i];
      var X = M[0][0] * p.c[0] + M[0][1] * p.c[1] + M[0][2] * p.c[2];
      var Y = M[1][0] * p.c[0] + M[1][1] * p.c[1] + M[1][2] * p.c[2];
      var Z = M[2][0] * p.c[0] + M[2][1] * p.c[1] + M[2][2] * p.c[2];
      // MΣ (صفين فقط)
      var MS = [[0, 0, 0], [0, 0, 0]];
      for (k = 0; k < 2; k++) for (l = 0; l < 3; l++)
        MS[k][l] = M[k][0] * p.S[0][l] + M[k][1] * p.S[1][l] + M[k][2] * p.S[2][l];
      var sxx = MS[0][0] * M[0][0] + MS[0][1] * M[0][1] + MS[0][2] * M[0][2];
      var syy = MS[1][0] * M[1][0] + MS[1][1] * M[1][1] + MS[1][2] * M[1][2];
      var sxy = -(MS[0][0] * M[1][0] + MS[0][1] * M[1][1] + MS[0][2] * M[1][2]); // قلب محور y
      var half = (sxx + syy) / 2, dif = Math.sqrt(Math.pow((sxx - syy) / 2, 2) + sxy * sxy);
      var l1 = Math.max(half + dif, 1e-9), l2 = Math.max(half - dif, 1e-9);
      out.push({
        part: p, x: S.w / 2 + S.scale * X, y: S.h / 2 - S.scale * Y + S.h * 0.0, z: Z,
        rx: Math.sqrt(l1) * S.scale, ry: Math.sqrt(l2) * S.scale, ang: 0.5 * Math.atan2(2 * sxy, sxx - syy)
      });
    }
    out.sort(function (a, b) { return (a.z - b.z) || (a.part.order - b.part.order); });
    return out;
  }

  function highlight() {
    var hs = { mode: "none", prim: {}, sec: {} };
    if (S.exs.length) {
      hs.mode = "ex";
      S.exs.forEach(function (id) {
        var e = S.exById[id]; if (!e) return;
        e.primary.forEach(function (h) { hs.prim[h] = 1; });
      });
      S.exs.forEach(function (id) {
        var e = S.exById[id]; if (!e) return;
        e.secondary.forEach(function (h) { if (!hs.prim[h]) hs.sec[h] = 1; });
      });
    } else if (S.group) hs.mode = "grp";
    return hs;
  }

  function colorFor(p, hs, P) {
    if (p.base) return P.base;
    if (hs.mode === "ex") return hs.prim[p.head] ? P.prim : hs.sec[p.head] ? P.sec : P.dim;
    if (hs.mode === "grp") {
      if (S.head) return S.head === p.head ? P.sel : (S.headGroup[p.head] === S.group ? P.selSoft : P.dim);
      return S.headGroup[p.head] === S.group ? P.sel : P.dim;
    }
    return P.muscle;
  }

  function draw(ts) {
    if (S.root && S.root.offsetParent === null) { S.t0 = ts; S.raf = global.requestAnimationFrame(draw); return; }
    var ctx = S.ctx, P = pal(), hs = highlight(), t = ts / 1000;
    if (S.drag === null && S.target === null && S.auto) {
      var dt = Math.min(0.05, (ts - S.t0) / 1000); S.theta += dt * 0.5;
    }
    S.t0 = ts;
    if (S.target !== null) {
      var d = wrap(S.target - S.theta);
      if (Math.abs(d) < 0.01) { S.theta = S.target; S.target = null; } else S.theta += d * 0.14;
    }
    ctx.clearRect(0, 0, S.w, S.h);
    S.frame = project();
    var pulse = 0.5 + 0.5 * Math.sin(t * 4);
    S.frame.forEach(function (f) {
      var p = f.part, col = colorFor(p, hs, P);
      var glow = (hs.mode === "ex" && hs.prim[p.head]) || (hs.mode === "grp" && S.head === p.head);
      var hi = mix(col, "w", glow ? 0.35 + 0.15 * pulse : 0.32), lo = mix(col, "b", 0.38), mid = glow ? mix(col, "w", 0.08 * pulse) : col;
      ctx.save();
      ctx.translate(f.x, f.y); ctx.rotate(f.ang); ctx.scale(f.rx, f.ry);
      var cs = Math.cos(-f.ang), sn = Math.sin(-f.ang), lx = -0.32, ly = -0.42;
      var g = ctx.createRadialGradient(lx * cs - ly * sn, lx * sn + ly * cs, 0.05, 0, 0, 1.15);
      g.addColorStop(0, hi); g.addColorStop(0.55, mid); g.addColorStop(1, lo);
      ctx.beginPath(); ctx.arc(0, 0, 1, 0, Math.PI * 2);
      ctx.fillStyle = g; ctx.fill();
      ctx.lineWidth = 1 / Math.max(2, Math.sqrt(f.rx * f.ry));
      ctx.strokeStyle = P.edge; ctx.stroke();
      ctx.restore();
    });
    drawPins(P, hs);
    S.raf = global.requestAnimationFrame(draw);
  }

  function wrap(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }

  function pinHeads(hs) {
    if (hs.mode === "ex") return Object.keys(hs.prim);
    if (hs.mode === "grp" && S.head) return [S.head];
    return [];
  }

  function drawPins(P, hs) {
    var heads = pinHeads(hs); if (!heads.length) return;
    var ctx = S.ctx, M = matrix(), used = [];
    ctx.font = "600 12px 'Segoe UI',Tahoma,sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    try { ctx.direction = "rtl"; } catch (e) {}
    heads.forEach(function (h) {
      var best = null;
      S.frame.forEach(function (f) {
        if (f.part.head !== h) return;
        var cz = f.part.c[2], nz = Math.abs(cz) < 0.03 ? 1 : (cz > 0 ? M[2][2] : -M[2][2]);
        if (nz < 0.12) return;
        if (!best || f.z > best.z) best = f;
      });
      if (!best) return;
      var r = 7 + 2 * Math.sin(performance.now() / 180);
      ctx.beginPath(); ctx.arc(best.x, best.y, r, 0, Math.PI * 2);
      ctx.lineWidth = 2; ctx.strokeStyle = P.pin; ctx.stroke();
      ctx.beginPath(); ctx.arc(best.x, best.y, 2.5, 0, Math.PI * 2); ctx.fillStyle = P.pin; ctx.fill();
      var name = S.headName[h] || h, tw = ctx.measureText(name).width + 14, th = 20;
      var side = best.x > S.w / 2 ? 1 : -1, lxp = best.x + side * (r + 8 + tw / 2);
      lxp = Math.max(tw / 2 + 4, Math.min(S.w - tw / 2 - 4, lxp));
      var lyp = best.y;
      used.forEach(function (u) { if (Math.abs(u - lyp) < th + 2) lyp = u + th + 3; });
      used.push(lyp);
      ctx.beginPath(); ctx.moveTo(best.x + side * r, best.y); ctx.lineTo(lxp - side * tw / 2, lyp);
      ctx.lineWidth = 1.5; ctx.strokeStyle = P.pin; ctx.stroke();
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(lxp - tw / 2, lyp - th / 2, tw, th, 10); else ctx.rect(lxp - tw / 2, lyp - th / 2, tw, th);
      ctx.fillStyle = P.label; ctx.fill();
      ctx.fillStyle = P.labelInk; ctx.fillText(name, lxp, lyp + 0.5);
    });
  }

  /* ---------- اختيار بالضغط ---------- */
  function pick(px, py) {
    for (var i = S.frame.length - 1; i >= 0; i--) {
      var f = S.frame[i], dx = px - f.x, dy = py - f.y, c = Math.cos(-f.ang), s = Math.sin(-f.ang);
      var u = (dx * c - dy * s) / f.rx, v = (dx * s + dy * c) / f.ry;
      if (u * u + v * v <= 1) return f.part;
    }
    return null;
  }

  function faceHeads(heads) {
    if (!heads.length) return;
    var sum = 0, n = 0;
    PARTS.forEach(function (p) { if (heads.indexOf(p.head) >= 0) { sum += p.c[2]; n++; } });
    if (!n) return;
    var want = sum / n >= -0.005 ? 0 : Math.PI;
    S.target = S.theta + wrap(want - S.theta);
    S.auto = false; syncAuto();
  }

  function groupHeads(g) { return Object.keys(S.muscles.groups[g].heads); }

  function selectPart(part) {
    if (!part || part.base) { clearSel(); return; }
    S.group = S.headGroup[part.head]; S.head = part.head; S.exs = []; S.external = false; S.auto = false;
    render();
  }
  function selectGroup(g, head) {
    S.group = g; S.head = head || null; S.exs = []; S.external = false;
    faceHeads(head ? [head] : groupHeads(g));
    render();
  }
  function selectExercises(ids, external) {
    S.exs = ids.slice(); S.external = !!external;
    if (!external && ids.length === 1 && !S.group) S.group = S.headGroup[S.exById[ids[0]].primary[0]];
    var heads = [];
    ids.forEach(function (id) { if (S.exById[id]) heads = heads.concat(S.exById[id].primary); });
    faceHeads(heads);
    render();
  }
  function clearSel() { S.group = null; S.head = null; S.exs = []; S.external = false; render(); }

  /* ---------- اللوحة ---------- */
  function chip(text, cls, onclick) { return el("button", { type: "button", class: "b3-chip " + (cls || ""), onclick: onclick }, text); }

  function planBadge(id) {
    return S.plan[id] ? el("span", { class: "b3-badge" }, "في برنامجك: " + S.plan[id]) : null;
  }

  function exCard(e, active) {
    var card = el("button", {
      type: "button", class: "b3-ex" + (active ? " on" : ""),
      "aria-pressed": active ? "true" : "false",
      onclick: function () {
        if (active) { S.exs = []; S.external = false; render(); }
        else selectExercises([e.id], false);
      }
    });
    var top = el("div", { class: "b3-ex-top" }, el("b", {}, e.ar), el("span", { class: "b3-en" }, e.en));
    card.append(top);
    var b = planBadge(e.id); if (b) card.append(b);
    var row1 = el("div", { class: "b3-row" }, el("span", { class: "b3-lbl" }, "بتستهدف:"));
    e.primary.forEach(function (h) { row1.append(el("span", { class: "b3-tag prim" }, S.headName[h])); });
    card.append(row1);
    if (e.secondary.length) {
      var row2 = el("div", { class: "b3-row" }, el("span", { class: "b3-lbl" }, "بتساعد:"));
      e.secondary.forEach(function (h) { row2.append(el("span", { class: "b3-tag sec" }, S.headName[h])); });
      card.append(row2);
    }
    card.append(el("div", { class: "b3-where" }, "📍 " + e.where));
    return card;
  }

  function exercisesFor(heads) {
    return S.muscles.exercises.filter(function (e) {
      return e.primary.some(function (h) { return heads.indexOf(h) >= 0; });
    });
  }

  function render() {
    var P = S.panel; P.textContent = "";
    // أزرار المجموعات
    Array.prototype.forEach.call(S.chips.children, function (c) {
      c.classList.toggle("on", c.getAttribute("data-g") === S.group && !S.external);
    });

    if (S.external && S.exs.length) {
      P.append(el("div", { class: "b3-head" }, el("h3", {}, "تمارينك على الجسم"),
        el("button", { type: "button", class: "b3-x", onclick: clearSel }, "إلغاء التحديد")));
      P.append(el("p", { class: "b3-note" }, "البرتقالي = العضلة اللي التمرين بيستهدفها، الأصفر = عضلات بتساعد. الدبوس بيوريك المكان."));
      var list = el("div", { class: "b3-list" });
      S.exs.forEach(function (id) { var e = S.exById[id]; if (e) list.append(exCard(e, false)); });
      P.append(list);
      return;
    }
    if (!S.group) {
      P.append(el("p", { class: "b3-hint" }, "دوس على أي عضلة في المجسم، أو اختار من الأزرار اللي فوق. اسحب المجسم عشان تلفه."));
      return;
    }
    var g = S.muscles.groups[S.group];
    P.append(el("div", { class: "b3-head" }, el("h3", {}, g.ar, el("span", { class: "b3-en" }, g.en)),
      el("button", { type: "button", class: "b3-x", onclick: clearSel }, "إلغاء")));
    P.append(el("p", { class: "b3-info" }, el("b", {}, "مكانها: "), g.where));
    P.append(el("p", { class: "b3-info" }, el("b", {}, "وظيفتها: "), g.function));

    var hk = Object.keys(g.heads);
    if (hk.length > 1) {
      var hrow = el("div", { class: "b3-heads" });
      hrow.append(chip("كل الأجزاء", S.head ? "" : "on", function () { selectGroup(S.group, null); }));
      hk.forEach(function (h) { hrow.append(chip(g.heads[h], S.head === h ? "on" : "", function () { selectGroup(S.group, h); })); });
      P.append(hrow);
    }

    var heads = S.head ? [S.head] : hk, ex = exercisesFor(heads);
    P.append(el("h4", {}, "التمارين (" + ex.length + ")"));
    if (!ex.length) P.append(el("p", { class: "b3-hint" }, "مفيش تمارين متسجلة للجزء ده لسه."));
    var wrapEl = el("div", { class: "b3-list" });
    ex.forEach(function (e) { wrapEl.append(exCard(e, S.exs.length === 1 && S.exs[0] === e.id)); });
    P.append(wrapEl);
  }

  /* ---------- تهيئة ---------- */
  function resize() {
    var cv = S.canvas, box = cv.parentNode, w = Math.max(240, box.clientWidth);
    var h = Math.round(Math.min(w * 1.45, Math.max(380, global.innerHeight * 0.78)));
    var dpr = global.devicePixelRatio || 1;
    cv.style.width = w + "px"; cv.style.height = h + "px";
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    S.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    S.w = w; S.h = h; S.scale = Math.min(h / 2.0, w / 0.95);
  }

  function setView(theta) { S.target = S.theta + wrap(theta - S.theta); S.auto = false; syncAuto(); }
  var autoBtn;
  function syncAuto() { if (autoBtn) autoBtn.classList.toggle("on", S.auto); }

  function init(root, data) {
    S.root = root; S.muscles = data.muscles; S.plan = data.plan || {};
    Object.keys(S.muscles.groups).forEach(function (g) {
      var hh = S.muscles.groups[g].heads;
      Object.keys(hh).forEach(function (h) { S.headGroup[h] = g; S.headName[h] = hh[h]; });
    });
    S.muscles.exercises.forEach(function (e) { S.exById[e.id] = e; });

    root.textContent = "";
    var stage = el("div", { class: "b3-stage" });
    var canvas = el("canvas", { class: "b3-canvas", role: "img", "aria-label": "مجسم جسم ثلاثي الأبعاد، دوس على أي عضلة" });
    stage.append(canvas);
    var tools = el("div", { class: "b3-tools" });
    autoBtn = el("button", { type: "button", class: "b3-tool" + (S.auto ? " on" : ""), onclick: function () { S.auto = !S.auto; S.target = null; syncAuto(); } }, "لفّ تلقائي");
    tools.append(
      el("button", { type: "button", class: "b3-tool", onclick: function () { setView(0); } }, "أمام"),
      el("button", { type: "button", class: "b3-tool", onclick: function () { setView(Math.PI); } }, "خلف"),
      autoBtn);
    S.chips = el("div", { class: "b3-chips" });
    Object.keys(S.muscles.groups).forEach(function (g) {
      var b = chip(S.muscles.groups[g].ar, "", function () { selectGroup(g, null); });
      b.setAttribute("data-g", g); S.chips.append(b);
    });
    S.panel = el("div", { class: "b3-panel", "aria-live": "polite" });
    root.append(stage, tools, S.chips, S.panel);

    S.canvas = canvas; S.ctx = canvas.getContext("2d");
    resize();
    global.addEventListener("resize", resize);

    canvas.addEventListener("pointerdown", function (e) {
      try { canvas.setPointerCapture(e.pointerId); } catch (x) {}
      S.drag = { x: e.clientX, y: e.clientY, moved: 0 }; S.auto = false; S.target = null; syncAuto();
    });
    canvas.addEventListener("pointermove", function (e) {
      if (!S.drag) return;
      var dx = e.clientX - S.drag.x, dy = e.clientY - S.drag.y;
      S.drag.x = e.clientX; S.drag.y = e.clientY; S.drag.moved += Math.abs(dx) + Math.abs(dy);
      S.theta += dx * 0.012;
      S.pitch = Math.max(-0.3, Math.min(0.5, S.pitch + dy * 0.004));
    });
    function up(e) {
      if (!S.drag) return;
      var moved = S.drag.moved; S.drag = null;
      if (moved < 7) {
        var r = canvas.getBoundingClientRect();
        selectPart(pick(e.clientX - r.left, e.clientY - r.top));
      }
    }
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", function () { S.drag = null; });

    render();
    S.t0 = performance.now();
    if (S.raf) global.cancelAnimationFrame(S.raf);
    S.raf = global.requestAnimationFrame(draw);
  }

  global.DolaBody = {
    init: init,
    setPlan: function (p) { S.plan = p || {}; if (S.panel) render(); },
    show: function (ids) {
      ids = (ids || []).filter(function (id) { return S.exById[id]; });
      if (!ids.length) return;
      S.group = null; S.head = null; selectExercises(ids, true);
    },
    resize: function () { if (S.canvas) resize(); },
    _state: S, _select: function (g, h) { selectGroup(g, h); }
  };
})(window);
