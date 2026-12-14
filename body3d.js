/* مجسم الجسم 3D التشريحي — من غير أي مكتبة خارجية.
 * الجسم مبني من مجسمات بيضاوية (Ellipsoids) بتتدور وتتعرض بإسقاط حقيقي.
 * فيه طبقتين: سطحية (اللي بتشوفها تحت الجلد) وعميقة (x-ray)، وزوم وتركيز على أي منطقة. */
(function (global) {
  "use strict";

  /* ---------- هندسة الجسم ----------
   * [id, الجزء, x,y,z, a,b,c (أنصاف الأقطار), ميل z, أعلام, طبقة]
   * أعلام: m = نسخة معكوسة للجهة التانية، a = بتتحرك مع الذراع
   * طبقة: b = هيكل الجسم، s = عضلة سطحية، d = عضلة عميقة */
  var RAW = [
    // ----- الهيكل -----
    ["head", null, 0, .78, 0, .095, .12, .105, 0, "", "b"],
    ["neck", null, 0, .645, -.005, .05, .07, .05, 0, "", "b"],
    ["chestbase", null, 0, .40, 0, .205, .24, .115, 0, "", "b"],
    ["waist", null, 0, .14, 0, .165, .16, .095, 0, "", "b"],
    ["pelvis", null, 0, -.03, 0, .18, .11, .105, 0, "", "b"],
    ["shoulderJ", null, .27, .47, 0, .06, .07, .06, 0, "ma", "b"],
    ["upperarm", null, .31, .35, 0, .058, .14, .055, 0, "ma", "b"],
    ["forearm", null, .335, .10, 0, .042, .15, .042, 0, "ma", "b"],
    ["hand", null, .345, -.08, 0, .035, .055, .025, 0, "ma", "b"],
    ["thigh", null, .10, -.30, 0, .095, .27, .09, -.04, "m", "b"],
    ["shin", null, .10, -.66, 0, .075, .20, .065, 0, "m", "b"],
    ["foot", null, .10, -.88, .05, .055, .03, .09, 0, "m", "b"],

    // ----- الوجه -----
    ["face_fr", "face_fr", 0, .86, .08, .065, .035, .03, 0, "", "s"],
    ["face_tmp", "face_tmp", .088, .81, .02, .016, .04, .045, 0, "m", "s"],
    ["face_mas", "face_mas", .078, .735, .045, .018, .035, .025, 0, "m", "s"],
    ["face_oc", "face_oc", .04, .795, .093, .03, .017, .014, 0, "m", "s"],
    ["face_or", "face_or", 0, .715, .098, .035, .017, .014, 0, "", "s"],

    // ----- الرقبة -----
    ["neck_scm", "neck_scm", .04, .64, .03, .018, .075, .018, -.3, "m", "s"],
    ["neck_pl", "neck_pl", 0, .6, .05, .04, .035, .01, 0, "", "s"],
    ["neck_sc", "neck_sc", .035, .63, .01, .014, .05, .014, -.25, "m", "d"],
    ["neck_ls", "neck_ls", .065, .585, -.03, .014, .065, .014, .45, "m", "d"],
    ["neck_sp", "neck_sp", .03, .68, -.04, .02, .06, .018, -.3, "m", "d"],
    ["neck_so", "neck_so", .03, .725, -.065, .028, .014, .014, 0, "m", "d"],

    // ----- الصدر -----
    ["chest_up", "chest_up", .09, .475, .092, .095, .04, .038, 0, "m", "s"],
    ["chest_mid", "chest_mid", .095, .425, .097, .10, .042, .038, 0, "m", "s"],
    ["chest_low", "chest_low", .093, .372, .093, .095, .04, .036, 0, "m", "s"],
    ["chest_min", "chest_min", .115, .44, .055, .05, .035, .02, -.5, "m", "d"],
    ["chest_sub", "chest_sub", .08, .525, .06, .045, .012, .012, -.12, "m", "d"],

    // ----- الأكتاف -----
    ["delt_f", "delt_f", .27, .475, .06, .05, .075, .05, 0, "ma", "s"],
    ["delt_s", "delt_s", .325, .47, 0, .042, .075, .058, 0, "ma", "s"],
    ["delt_r", "delt_r", .27, .475, -.065, .05, .07, .045, 0, "ma", "s"],

    // ----- كفّة الكتف ولوح الكتف -----
    ["rc_ss", "rc_ss", .14, .52, -.085, .055, .026, .02, .1, "m", "d"],
    ["rc_is", "rc_is", .15, .45, -.098, .055, .045, .02, 0, "m", "s"],
    ["rc_tm", "rc_tm", .195, .405, -.09, .036, .018, .018, -.35, "m", "s"],
    ["rc_tM", "rc_tM", .19, .35, -.108, .042, .026, .022, -.4, "m", "s"],
    ["rc_sub", "rc_sub", .13, .43, -.05, .055, .06, .02, 0, "m", "d"],
    ["sc_rh", "sc_rh", .065, .43, -.09, .045, .075, .018, .4, "m", "d"],
    ["sc_rm", "sc_rm", .05, .525, -.085, .035, .025, .016, .2, "m", "d"],
    ["sa", "sa", .19, .30, .04, .032, .095, .03, .05, "m", "s"],

    // ----- الترابيس والظهر العريض -----
    ["trap_up", "trap_up", 0, .57, -.075, .12, .075, .045, 0, "", "s"],
    ["trap_mid", "trap_mid", 0, .43, -.105, .095, .085, .03, 0, "", "s"],
    ["trap_low", "trap_low", .045, .30, -.108, .05, .08, .022, .25, "m", "s"],
    ["lat_up", "lat_up", .135, .33, -.10, .075, .085, .03, -.3, "m", "s"],
    ["lat_low", "lat_low", .105, .22, -.092, .06, .08, .03, -.15, "m", "s"],

    // ----- الذراع -----
    ["bi_long", "bi_long", .325, .35, .043, .026, .105, .032, 0, "ma", "s"],
    ["bi_short", "bi_short", .29, .35, .045, .026, .10, .03, 0, "ma", "s"],
    ["bi_br", "bi_br", .31, .27, .028, .028, .06, .03, 0, "ma", "d"],
    ["bi_cb", "bi_cb", .288, .42, .02, .016, .05, .02, 0, "ma", "d"],
    ["tri_long", "tri_long", .295, .36, -.045, .028, .115, .033, 0, "ma", "s"],
    ["tri_lat", "tri_lat", .335, .35, -.03, .024, .105, .03, 0, "ma", "s"],
    ["tri_med", "tri_med", .318, .26, -.04, .024, .05, .03, 0, "ma", "s"],
    ["tri_anc", "tri_anc", .325, .215, -.035, .016, .03, .02, 0, "ma", "s"],

    // ----- الساعد واليد -----
    ["fa_flex", "fa_flex", .335, .12, .03, .03, .14, .028, 0, "ma", "s"],
    ["fa_ext", "fa_ext", .342, .14, -.03, .03, .13, .028, 0, "ma", "s"],
    ["fa_br", "fa_br", .358, .22, .012, .022, .09, .022, 0, "ma", "s"],
    ["fa_pt", "fa_pt", .318, .20, .028, .018, .045, .018, .6, "ma", "s"],
    ["fa_df", "fa_df", .335, .10, .005, .022, .11, .02, 0, "ma", "d"],
    ["fa_sp", "fa_sp", .348, .20, -.005, .018, .035, .018, 0, "ma", "d"],
    ["fa_de", "fa_de", .34, .08, -.02, .02, .09, .018, 0, "ma", "d"],
    ["hand_th", "hand_th", .325, -.065, .02, .014, .03, .012, 0, "ma", "s"],
    ["hand_hy", "hand_hy", .37, -.065, .02, .012, .03, .012, 0, "ma", "s"],
    ["hand_in", "hand_in", .345, -.085, 0, .025, .035, .012, 0, "ma", "d"],

    // ----- البطن والجذع -----
    ["abs1", "abs_up", .043, .30, .095, .042, .033, .03, 0, "m", "s"],
    ["abs2", "abs_up", .043, .23, .09, .042, .033, .03, 0, "m", "s"],
    ["abs3", "abs_low", .043, .16, .085, .042, .033, .03, 0, "m", "s"],
    ["abs4", "abs_low", .043, .09, .08, .042, .033, .03, 0, "m", "s"],
    ["abs_py", "abs_py", 0, .045, .085, .016, .025, .016, 0, "", "s"],
    ["abs_tr", "abs_tr", .08, .13, .02, .075, .085, .07, 0, "m", "d"],
    ["obl", "obl", .14, .19, .055, .04, .10, .045, 0, "m", "s"],
    ["obl_in", "obl_in", .12, .14, .03, .05, .08, .05, 0, "m", "d"],
    ["core_dia", "core_dia", 0, .31, 0, .15, .045, .085, 0, "", "d"],
    ["core_ic", "core_ic", .165, .42, 0, .03, .12, .09, 0, "m", "d"],
    ["core_pf", "core_pf", 0, -.1, 0, .07, .025, .06, 0, "", "d"],

    // ----- أسفل الظهر والعمود الفقري -----
    ["lb", "lb", .04, .10, -.085, .034, .115, .03, 0, "m", "s"],
    ["sp_ic", "sp_ic", .075, .24, -.08, .022, .12, .018, 0, "m", "d"],
    ["sp_lo", "sp_lo", .048, .30, -.085, .022, .14, .018, 0, "m", "d"],
    ["sp_sp", "sp_sp", .014, .36, -.09, .01, .12, .014, 0, "m", "d"],
    ["sp_mu", "sp_mu", .02, .12, -.075, .015, .12, .016, 0, "m", "d"],
    ["sp_ql", "sp_ql", .09, .12, -.06, .03, .075, .02, 0, "m", "d"],
    ["sp_sps", "sp_sps", .07, .50, -.09, .04, .02, .012, 0, "m", "d"],
    ["sp_spi", "sp_spi", .075, .19, -.085, .045, .02, .012, 0, "m", "d"],

    // ----- المؤخرة والورك -----
    ["glute_max", "glute_max", .088, -.07, -.095, .088, .095, .06, 0, "m", "s"],
    ["glute_med", "glute_med", .15, .0, -.06, .045, .05, .045, 0, "m", "s"],
    ["glute_mi", "glute_mi", .14, .015, -.045, .04, .035, .035, 0, "m", "d"],
    ["glute_pf", "glute_pf", .075, -.025, -.07, .05, .016, .016, .2, "m", "d"],
    ["glute_gem", "glute_gem", .11, -.06, -.07, .03, .014, .015, 0, "m", "d"],
    ["glute_qf", "glute_qf", .11, -.09, -.06, .03, .015, .015, 0, "m", "d"],
    ["hip_ps", "hip_ps", .05, .04, -.005, .03, .12, .03, .25, "m", "d"],
    ["hip_il", "hip_il", .115, 0, .04, .04, .05, .025, 0, "m", "d"],
    ["hip_tfl", "hip_tfl", .165, -.08, .045, .025, .06, .03, -.1, "m", "s"],
    ["hip_sar", "hip_sar", .10, -.28, .098, .016, .24, .018, -.25, "m", "s"],
    ["hip_pec", "hip_pec", .075, -.1, .045, .03, .025, .02, .3, "m", "d"],

    // ----- الفخذ -----
    ["add_lo", "add_lo", .065, -.22, .05, .025, .09, .025, .25, "m", "s"],
    ["add_br", "add_br", .07, -.17, .03, .025, .055, .02, .2, "m", "d"],
    ["add_ma", "add_ma", .08, -.33, -.01, .035, .17, .03, 0, "m", "d"],
    ["add_gr", "add_gr", .055, -.35, .01, .015, .2, .02, 0, "m", "s"],
    ["quad_rf", "quad_rf", .10, -.30, .075, .055, .22, .04, -.04, "m", "s"],
    ["quad_vl", "quad_vl", .15, -.31, .04, .038, .20, .045, -.04, "m", "s"],
    ["quad_vm", "quad_vm", .07, -.47, .06, .04, .085, .04, 0, "m", "s"],
    ["quad_vi", "quad_vi", .10, -.32, .045, .045, .16, .03, 0, "m", "d"],
    ["ham_bf", "ham_bf", .125, -.33, -.065, .045, .20, .042, -.04, "m", "s"],
    ["ham_st", "ham_st", .08, -.33, -.07, .04, .20, .04, -.04, "m", "s"],
    ["ham_sm", "ham_sm", .095, -.35, -.045, .03, .19, .03, 0, "m", "d"],

    // ----- الساق والقدم -----
    ["calf_g1", "calf_g", .075, -.62, -.04, .035, .10, .035, 0, "m", "s"],
    ["calf_g2", "calf_g", .125, -.62, -.04, .035, .10, .035, 0, "m", "s"],
    ["calf_s", "calf_s", .10, -.73, -.03, .04, .07, .03, 0, "m", "d"],
    ["leg_ta", "leg_ta", .115, -.64, .055, .03, .13, .028, 0, "m", "s"],
    ["leg_ed", "leg_ed", .145, -.63, .035, .02, .12, .02, 0, "m", "s"],
    ["leg_eh", "leg_eh", .115, -.74, .05, .012, .07, .014, 0, "m", "d"],
    ["leg_pl", "leg_pl", .155, -.64, 0, .022, .12, .024, 0, "m", "s"],
    ["leg_pb", "leg_pb", .15, -.74, 0, .015, .07, .018, 0, "m", "d"],
    ["leg_tp", "leg_tp", .095, -.63, -.005, .025, .12, .022, 0, "m", "d"],
    ["leg_fd", "leg_fd", .085, -.66, -.018, .016, .10, .016, 0, "m", "d"],
    ["leg_fh", "leg_fh", .115, -.67, -.022, .016, .10, .016, 0, "m", "d"],
    ["leg_po", "leg_po", .105, -.5, -.04, .03, .025, .022, .3, "m", "d"],
    ["foot_ex", "foot_ex", .10, -.865, .065, .03, .015, .04, 0, "m", "s"],
    ["foot_ab", "foot_ab", .075, -.878, .035, .015, .014, .05, 0, "m", "s"],
    ["foot_pl", "foot_pl", .10, -.888, .04, .035, .012, .06, 0, "m", "d"]
  ];

  var ARM_PIVOT = [.27, .47], ARM_PSI = .1;
  var PARTS = [], HEAD_PARTS = {}, HEAD_LAYER = {};

  function sigma(a, b, c, tz) {
    var cs = Math.cos(tz), sn = Math.sin(tz);
    var xa = [cs, sn, 0], ya = [-sn, cs, 0], za = [0, 0, 1];
    var S = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], i, j;
    for (i = 0; i < 3; i++) for (j = 0; j < 3; j++)
      S[i][j] = a * a * xa[i] * xa[j] + b * b * ya[i] * ya[j] + c * c * za[i] * za[j];
    return S;
  }

  (function buildParts() {
    RAW.forEach(function (r) {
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
        var p = {
          id: r[0] + (side === 1 ? "" : "_L"), head: r[1], layer: r[10], base: r[1] === null,
          c: [side === 1 ? x : -x, y, z], ext: [r[5], r[6], r[7]],
          S: sigma(r[5], r[6], r[7], side === 1 ? tz : -tz), order: PARTS.length
        };
        PARTS.push(p);
        if (p.head) (HEAD_PARTS[p.head] = HEAD_PARTS[p.head] || []).push(p);
      }
      mk(1);
      if (mirror) mk(-1);
    });
    Object.keys(HEAD_PARTS).forEach(function (h) {
      HEAD_LAYER[h] = HEAD_PARTS[h].every(function (p) { return p.layer === "d"; }) ? "d" : "s";
    });
  })();

  /* ---------- ألوان ---------- */
  function hex(h) { return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)]; }
  function mix(c, t, w) {
    var o = hex(c), tt = t === "w" ? [255, 255, 255] : [0, 0, 0];
    return "rgb(" + Math.round(o[0] + (tt[0] - o[0]) * w) + "," + Math.round(o[1] + (tt[1] - o[1]) * w) + "," + Math.round(o[2] + (tt[2] - o[2]) * w) + ")";
  }
  var PAL = {
    dark: { base: "#5d6573", edge: "rgba(0,0,0,.45)", muscle: "#b4574d", deep: "#a24e92", dim: "#5f4d4c", sel: "#2dd4bf", selSoft: "#1f9d90", prim: "#fb7a1e", sec: "#f2c744", label: "#ffffff", labelInk: "#111", pin: "#ffffff" },
    light: { base: "#b9c0ca", edge: "rgba(0,0,0,.28)", muscle: "#c9665b", deep: "#a8509a", dim: "#d9c9c6", sel: "#0f9488", selSoft: "#5bbfb4", prim: "#ea580c", sec: "#e0a800", label: "#111", labelInk: "#fff", pin: "#111" }
  };
  var mq = global.matchMedia ? global.matchMedia("(prefers-color-scheme: dark)") : null;
  function pal() {
    var dark = (global.Dola && Dola.isDark) ? Dola.isDark() : !!(mq && mq.matches);
    return dark ? PAL.dark : PAL.light;
  }

  /* ---------- حالة ---------- */
  var S = {
    muscles: null, plan: {}, headGroup: {}, headName: {}, headInfo: {}, exById: {},
    group: null, head: null, exs: [], external: false, layer: "sup",
    theta: 0.5, pitch: 0.12, target: null, auto: true,
    fx: 0, fy: 0, zoom: 1, tz: null,
    heat: null, heatOn: true, heatBtn: null, heatLegend: null, canvas: null, ctx: null, w: 0, h: 0, scale: 1, frame: [], drag: null, ptrs: {}, t0: 0, dirty: true,
    panel: null, chips: null, root: null, layerBtns: {}, sres: null
  };
  var reduce = global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) S.auto = false;
  function inv() { S.dirty = true; }

  function el(tag, props) {
    var n = document.createElement(tag);
    props = props || {};
    Object.keys(props).forEach(function (k) {
      if (k === "class") n.className = props[k];
      else if (k.indexOf("on") === 0) n.addEventListener(k.slice(2), props[k]);
      else n.setAttribute(k, props[k]);
    });
    for (var i = 2; i < arguments.length; i++) { var c = arguments[i]; if (c != null && c !== false) n.append(c); }
    return n;
  }
  function norm(s) { return (global.Dola && Dola.util) ? Dola.util.norm(s) : String(s || "").toLowerCase(); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* ---------- إسقاط ورسم ---------- */
  function matrix() {
    var c = Math.cos(S.theta), s = Math.sin(S.theta), cp = Math.cos(S.pitch), sp = Math.sin(S.pitch);
    return [[c, 0, s], [sp * s, cp, -sp * c], [-cp * s, sp, cp * c]];
  }

  function shown(p) { return !(S.layer === "sup" && p.layer === "d"); }

  function project() {
    var M = matrix(), out = [], i, p, k, l, K = S.scale * S.zoom;
    for (i = 0; i < PARTS.length; i++) {
      p = PARTS[i];
      if (!shown(p)) continue;
      var rx0 = p.c[0] - S.fx, ry0 = p.c[1] - S.fy, rz0 = p.c[2];
      var X = M[0][0] * rx0 + M[0][1] * ry0 + M[0][2] * rz0;
      var Y = M[1][0] * rx0 + M[1][1] * ry0 + M[1][2] * rz0;
      var Z = M[2][0] * rx0 + M[2][1] * ry0 + M[2][2] * rz0;
      var MS = [[0, 0, 0], [0, 0, 0]];
      for (k = 0; k < 2; k++) for (l = 0; l < 3; l++)
        MS[k][l] = M[k][0] * p.S[0][l] + M[k][1] * p.S[1][l] + M[k][2] * p.S[2][l];
      var sxx = MS[0][0] * M[0][0] + MS[0][1] * M[0][1] + MS[0][2] * M[0][2];
      var syy = MS[1][0] * M[1][0] + MS[1][1] * M[1][1] + MS[1][2] * M[1][2];
      var sxy = -(MS[0][0] * M[1][0] + MS[0][1] * M[1][1] + MS[0][2] * M[1][2]);
      var half = (sxx + syy) / 2, dif = Math.sqrt(Math.pow((sxx - syy) / 2, 2) + sxy * sxy);
      var l1 = Math.max(half + dif, 1e-9), l2 = Math.max(half - dif, 1e-9);
      out.push({
        part: p, x: S.w / 2 + K * X, y: S.h / 2 - K * Y, z: Z,
        rx: Math.sqrt(l1) * K, ry: Math.sqrt(l2) * K, ang: 0.5 * Math.atan2(2 * sxy, sxx - syy)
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

  function isHl(p, hs) {
    if (p.base) return false;
    if (hs.mode === "ex") return !!(hs.prim[p.head] || hs.sec[p.head]);
    if (hs.mode === "grp") return S.headGroup[p.head] === S.group;
    return false;
  }

  function colorFor(p, hs, P) {
    if (p.base) return P.base;
    if (hs.mode === "ex") return hs.prim[p.head] ? P.prim : hs.sec[p.head] ? P.sec : P.dim;
    if (hs.mode === "grp") {
      if (S.head) return S.head === p.head ? P.sel : (S.headGroup[p.head] === S.group ? P.selSoft : P.dim);
      return S.headGroup[p.head] === S.group ? P.sel : P.dim;
    }
    if (S.heatOn && S.heat && Object.keys(S.heat).length) return S.heat[p.head] != null ? heatColor(S.heat[p.head]) : P.dim;
    return p.layer === "d" ? P.deep : P.muscle;
  }
  /* لون الإجهاد حسب أيام الراحة: أحمر = متمرنة حالًا، أخضر = جاهزة */
  function heatColor(days) {
    return days <= 1 ? "#ef4444" : days === 2 ? "#f97316" : days === 3 ? "#eab308" : days <= 6 ? "#22c55e" : "#38bdf8";
  }

  function wrap(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }

  function draw(ts) {
    S.raf = global.requestAnimationFrame(draw);
    if (S.root && S.root.offsetParent === null) { S.t0 = ts; return; }
    var hs = highlight(), animating = false;
    if (S.drag === null && S.target === null && S.auto) {
      S.theta += Math.min(0.05, (ts - S.t0) / 1000) * 0.5; animating = true;
    }
    S.t0 = ts;
    if (S.target !== null) {
      var d = wrap(S.target - S.theta);
      if (Math.abs(d) < 0.01) { S.theta = S.target; S.target = null; } else S.theta += d * 0.14;
      animating = true;
    }
    if (S.tz) {
      S.fx += (S.tz.x - S.fx) * 0.15; S.fy += (S.tz.y - S.fy) * 0.15; S.zoom += (S.tz.zoom - S.zoom) * 0.15;
      if (Math.abs(S.tz.x - S.fx) + Math.abs(S.tz.y - S.fy) + Math.abs(S.tz.zoom - S.zoom) < 0.004) {
        S.fx = S.tz.x; S.fy = S.tz.y; S.zoom = S.tz.zoom; S.tz = null;
      }
      animating = true;
    }
    if (hs.mode !== "none" || S.drag) animating = true;
    if (!animating && !S.dirty) return;
    S.dirty = false;

    var ctx = S.ctx, P = pal(), t = ts / 1000;
    ctx.clearRect(0, 0, S.w, S.h);
    S.frame = project();
    var pulse = 0.5 + 0.5 * Math.sin(t * 4), deepMode = S.layer === "deep";
    S.frame.forEach(function (f) {
      var p = f.part, R = Math.max(f.rx, f.ry);
      if (f.x + R < 0 || f.x - R > S.w || f.y + R < 0 || f.y - R > S.h) return;
      var hl = isHl(p, hs), col = colorFor(p, hs, P);
      var alpha = 1;
      if (deepMode && p.layer !== "d" && !hl) alpha = p.layer === "b" ? 0.1 : 0.16;
      var glow = (hs.mode === "ex" && hs.prim[p.head]) || (hs.mode === "grp" && S.head === p.head);
      var hi = mix(col, "w", glow ? 0.35 + 0.15 * pulse : 0.32), lo = mix(col, "b", 0.38), mid = glow ? mix(col, "w", 0.08 * pulse) : col;
      ctx.save();
      ctx.globalAlpha = alpha;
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
  }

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
        var cz = f.part.c[2], nz = (f.part.layer === "d" && S.layer === "deep") || Math.abs(cz) < 0.03 ? 1 : (cz > 0 ? M[2][2] : -M[2][2]);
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

  /* ---------- اختيار وتركيز ---------- */
  function pick(px, py) {
    for (var i = S.frame.length - 1; i >= 0; i--) {
      var f = S.frame[i], p = f.part;
      if (S.layer === "deep" && p.layer !== "d") continue;
      var dx = px - f.x, dy = py - f.y, c = Math.cos(-f.ang), s = Math.sin(-f.ang);
      var u = (dx * c - dy * s) / f.rx, v = (dx * s + dy * c) / f.ry;
      if (u * u + v * v <= 1) return p;
    }
    return null;
  }

  function faceHeads(heads) {
    if (!heads.length) return;
    var sum = 0, n = 0;
    heads.forEach(function (h) { (HEAD_PARTS[h] || []).forEach(function (p) { sum += p.c[2]; n++; }); });
    if (!n) return;
    var want = sum / n >= -0.005 ? 0 : Math.PI;
    S.target = S.theta + wrap(want - S.theta);
    S.auto = false; syncAuto();
  }

  function fitHeads(heads) {
    var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, n = 0;
    heads.forEach(function (h) {
      (HEAD_PARTS[h] || []).forEach(function (p) {
        if (p.c[0] < -0.001) return;
        x0 = Math.min(x0, p.c[0] - p.ext[0]); x1 = Math.max(x1, p.c[0] + p.ext[0]);
        y0 = Math.min(y0, p.c[1] - p.ext[1]); y1 = Math.max(y1, p.c[1] + p.ext[1]); n++;
      });
    });
    if (!n) return;
    var W = x1 - x0, H = y1 - y0;
    var z = clamp(Math.min(2.0 / (H * 1.5 + 0.12), (S.w / S.scale) / (W * 1.5 + 0.12)), 1, 4.2);
    S.tz = z <= 1.05 ? { x: 0, y: 0, zoom: 1 } : { x: (x0 + x1) / 2, y: (y0 + y1) / 2, zoom: z };
    inv();
  }

  function setLayer(l) {
    if (S.layer === l) return;
    S.layer = l; inv();
    Object.keys(S.layerBtns).forEach(function (k) { S.layerBtns[k].classList.toggle("on", k === l); });
  }
  function ensureLayer(heads) {
    if (heads.length && heads.every(function (h) { return HEAD_LAYER[h] === "d"; })) setLayer("deep");
  }

  function groupHeads(g) { return Object.keys(S.muscles.groups[g].heads); }

  function selectPart(part) {
    if (!part || part.base) { clearSel(); return; }
    S.group = S.headGroup[part.head]; S.head = part.head; S.exs = []; S.external = false; S.auto = false; syncAuto();
    render();
  }
  function selectGroup(g, head) {
    S.group = g; S.head = head || null; S.exs = []; S.external = false;
    var hs = head ? [head] : groupHeads(g);
    ensureLayer(hs); faceHeads(hs); fitHeads(hs);
    render();
  }
  function selectExercises(ids, external) {
    S.exs = ids.slice(); S.external = !!external;
    if (!external && ids.length === 1 && !S.group) S.group = S.headGroup[S.exById[ids[0]].primary[0]];
    var heads = [];
    ids.forEach(function (id) { if (S.exById[id]) heads = heads.concat(S.exById[id].primary); });
    ensureLayer(heads); faceHeads(heads); fitHeads(heads);
    render();
  }
  function clearSel() { S.group = null; S.head = null; S.exs = []; S.external = false; render(); }

  /* ---------- فيديو ---------- */
  function videoLinks(e) {
    if (e.video) return [{ label: "🎬 شوف الفيديو", url: e.video }];
    var en = e.en || e.ar || e.name || "";
    return [
      { label: "🎬 فيديو (إنجليزي)", url: "https://www.youtube.com/results?search_query=" + encodeURIComponent(en + " exercise proper form") },
      { label: "🎬 بالعربي", url: "https://www.youtube.com/results?search_query=" + encodeURIComponent((e.ar || e.name || en) + " شرح التمرين") }
    ];
  }

  /* ---------- اللوحة ---------- */
  function chip(text, cls, onclick) { return el("button", { type: "button", class: "b3-chip " + (cls || ""), onclick: onclick }, text); }

  function layerTag(h) {
    return el("span", { class: "b3-lay " + (HEAD_LAYER[h] === "d" ? "deep" : "sup") }, HEAD_LAYER[h] === "d" ? "🫀 عميقة" : "🧍 سطحية");
  }

  function exCard(e, active) {
    var main = el("button", {
      type: "button", class: "b3-ex-main", "aria-pressed": active ? "true" : "false",
      onclick: function () { if (active) { S.exs = []; S.external = false; render(); } else selectExercises([e.id], false); }
    });
    main.append(el("div", { class: "b3-ex-top" }, el("b", {}, e.ar), el("span", { class: "b3-en" }, e.en)));
    if (S.plan[e.id]) main.append(el("span", { class: "b3-badge" }, "في برنامجك: " + S.plan[e.id]));
    var row1 = el("div", { class: "b3-row" }, el("span", { class: "b3-lbl" }, "بتستهدف:"));
    e.primary.forEach(function (h) { row1.append(el("span", { class: "b3-tag prim" }, S.headName[h])); });
    main.append(row1);
    if (e.secondary.length) {
      var row2 = el("div", { class: "b3-row" }, el("span", { class: "b3-lbl" }, "بتساعد:"));
      e.secondary.forEach(function (h) { row2.append(el("span", { class: "b3-tag sec" }, S.headName[h])); });
      main.append(row2);
    }
    main.append(el("div", { class: "b3-where" }, "📍 " + e.where));
    var links = el("div", { class: "b3-links" });
    videoLinks(e).forEach(function (v) {
      links.append(el("a", { class: "b3-vid", href: v.url, target: "_blank", rel: "noopener noreferrer" }, v.label));
    });
    return el("div", { class: "b3-ex" + (active ? " on" : "") }, main, links);
  }

  function exercisesFor(heads) {
    var prim = S.muscles.exercises.filter(function (e) { return e.primary.some(function (h) { return heads.indexOf(h) >= 0; }); });
    if (prim.length) return { list: prim, kind: "p" };
    var sec = S.muscles.exercises.filter(function (e) { return e.secondary.some(function (h) { return heads.indexOf(h) >= 0; }); });
    return { list: sec, kind: "s" };
  }

  function headCard(h) {
    var info = S.headInfo[h] || {}, gr = S.muscles.groups[S.headGroup[h]];
    var box = el("div", { class: "b3-hcard" },
      el("div", { class: "b3-hrow" }, el("b", {}, S.headName[h]), layerTag(h)),
      info.en ? el("div", { class: "b3-en", style: "margin:0 0 4px" }, info.en) : null,
      el("p", { class: "b3-info" }, el("b", {}, "مكانها: "), info.where || gr.where),
      el("p", { class: "b3-info" }, el("b", {}, "وظيفتها: "), info.fn || gr.function));
    return box;
  }

  function render() {
    var P = S.panel; P.textContent = "";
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
      inv(); return;
    }
    if (!S.group) {
      P.append(el("p", { class: "b3-hint" }, "دوس على أي عضلة في المجسم، أو دوّر عليها بالاسم، أو اختار من الأزرار. اسحب المجسم عشان تلفه، وكبّر بصباعين أو بأزرار الزوم. زرار \"عميقة\" بيوريك العضلات اللي تحت."));
      inv(); return;
    }
    var g = S.muscles.groups[S.group];
    P.append(el("div", { class: "b3-head" }, el("h3", {}, g.ar, el("span", { class: "b3-en" }, g.en)),
      el("button", { type: "button", class: "b3-x", onclick: clearSel }, "إلغاء")));
    if (S.head) P.append(headCard(S.head));
    else {
      P.append(el("p", { class: "b3-info" }, el("b", {}, "مكانها: "), g.where));
      P.append(el("p", { class: "b3-info" }, el("b", {}, "وظيفتها: "), g.function));
    }

    var hk = Object.keys(g.heads);
    if (hk.length > 1) {
      var hrow = el("div", { class: "b3-heads" });
      hrow.append(chip("كل الأجزاء", S.head ? "" : "on", function () { selectGroup(S.group, null); }));
      hk.forEach(function (h) { hrow.append(chip((HEAD_LAYER[h] === "d" ? "🫀 " : "") + g.heads[h], S.head === h ? "on" : "", function () { selectGroup(S.group, h); })); });
      P.append(hrow);
    }

    var heads = S.head ? [S.head] : hk, r = exercisesFor(heads);
    P.append(el("h4", {}, r.kind === "p" ? "التمارين (" + r.list.length + ")" : "التمارين اللي بتشغّلها كعضلة مساعدة (" + r.list.length + ")"));
    if (!r.list.length) P.append(el("p", { class: "b3-hint" }, "مفيش تمارين متسجلة للعضلة دي. المعلومات التشريحية بس."));
    else if (r.kind === "s") P.append(el("p", { class: "b3-note" }, "العضلة دي صغيرة أو عميقة ومفيش تمرين بيستهدفها لوحدها، لكنها بتشتغل مع التمارين دي."));
    var wrapEl = el("div", { class: "b3-list" });
    r.list.forEach(function (e) { wrapEl.append(exCard(e, S.exs.length === 1 && S.exs[0] === e.id)); });
    P.append(wrapEl);
    inv();
  }

  /* ---------- بحث وفهرس ---------- */
  function searchHeads(q) {
    var tokens = norm(q).split(/\s+/).filter(Boolean), out = [];
    if (!tokens.length) return out;
    Object.keys(S.muscles.groups).forEach(function (g) {
      var gr = S.muscles.groups[g];
      Object.keys(gr.heads).forEach(function (h) {
        var info = gr.info && gr.info[h] || {};
        var hay = norm(gr.heads[h] + " " + (info.en || "") + " " + gr.ar);
        if (tokens.every(function (t) { return hay.indexOf(t) >= 0; })) out.push({ g: g, h: h });
      });
    });
    return out.slice(0, 12);
  }
  function drawSearch(q) {
    S.sres.textContent = "";
    if (!q.trim()) return;
    var r = searchHeads(q);
    if (!r.length) { S.sres.append(el("span", { class: "b3-note" }, "مفيش عضلة بالاسم ده.")); return; }
    r.forEach(function (x) {
      S.sres.append(chip((HEAD_LAYER[x.h] === "d" ? "🫀 " : "") + S.headName[x.h], "", function () { selectGroup(x.g, x.h); }));
    });
  }

  function buildIndex() {
    var total = Object.keys(S.headGroup).length;
    var det = el("details", { class: "b3-idx" }, el("summary", {}, "📚 فهرس كل العضلات (" + total + ")"));
    Object.keys(S.muscles.groups).forEach(function (g) {
      var gr = S.muscles.groups[g], row = el("div", { class: "b3-heads" });
      Object.keys(gr.heads).forEach(function (h) {
        row.append(chip((HEAD_LAYER[h] === "d" ? "🫀 " : "") + gr.heads[h], "", function () {
          selectGroup(g, h); S.root.scrollIntoView({ behavior: "smooth", block: "start" });
        }));
      });
      det.append(el("h5", { class: "b3-gh" }, gr.ar + " · " + gr.en), row);
    });
    return det;
  }

  /* ---------- تهيئة ---------- */
  function resize() {
    var cv = S.canvas, box = cv.parentNode, w = Math.max(240, box.clientWidth);
    var h = Math.round(Math.min(w * 1.45, Math.max(380, global.innerHeight * 0.78)));
    var dpr = Math.min(global.devicePixelRatio || 1, 2);
    cv.style.width = w + "px"; cv.style.height = h + "px";
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    S.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    S.w = w; S.h = h; S.scale = Math.min(h / 2.0, w / 0.95);
    inv();
  }

  function setView(theta) { S.target = S.theta + wrap(theta - S.theta); S.auto = false; syncAuto(); inv(); }
  var autoBtn;
  function syncAuto() { if (autoBtn) autoBtn.classList.toggle("on", S.auto); }
  function zoomBy(f) {
    var z = clamp(S.zoom * f, 1, 7);
    S.tz = z <= 1.02 ? { x: 0, y: 0, zoom: 1 } : { x: S.fx, y: S.fy, zoom: z }; inv();
  }
  function goRegion(x, y, z) { S.tz = { x: x, y: y, zoom: z }; inv(); }

  var REGIONS = [
    ["🧍 كامل", 0, 0, 1], ["🙂 الوجه", 0, .78, 4.6], ["الرقبة والكتف", 0, .6, 2.8], ["الجذع", 0, .3, 1.7],
    ["الذراع", .36, .25, 2.4], ["✋ اليد", .40, -.07, 6.2], ["الحوض والفخذ", .08, -.15, 2.0], ["الساق", .1, -.66, 2.6], ["🦶 القدم", .1, -.86, 6.2]
  ];

  function syncHeat() {
    if (S.heatBtn) S.heatBtn.classList.toggle("on", S.heatOn);
    if (S.heatLegend) S.heatLegend.hidden = !(S.heatOn && S.heat && Object.keys(S.heat).length);
  }

  function init(root, data) {
    S.root = root; S.muscles = data.muscles; S.plan = data.plan || {};
    Object.keys(S.muscles.groups).forEach(function (g) {
      var gr = S.muscles.groups[g];
      Object.keys(gr.heads).forEach(function (h) {
        S.headGroup[h] = g; S.headName[h] = gr.heads[h]; S.headInfo[h] = gr.info ? gr.info[h] : null;
      });
    });
    S.muscles.exercises.forEach(function (e) { S.exById[e.id] = e; });

    root.textContent = "";
    var canvas = el("canvas", { class: "b3-canvas", role: "img", "aria-label": "مجسم جسم ثلاثي الأبعاد، دوس على أي عضلة" });
    var stage = el("div", { class: "b3-stage" }, canvas);
    var side = el("div", { class: "b3-zoom" },
      el("button", { type: "button", "aria-label": "تكبير", onclick: function () { zoomBy(1.5); } }, "＋"),
      el("button", { type: "button", "aria-label": "تصغير", onclick: function () { zoomBy(1 / 1.5); } }, "－"));
    stage.append(side);

    autoBtn = el("button", { type: "button", class: "b3-tool" + (S.auto ? " on" : ""), onclick: function () { S.auto = !S.auto; S.target = null; syncAuto(); inv(); } }, "لفّ تلقائي");
    var tools = el("div", { class: "b3-tools" },
      el("button", { type: "button", class: "b3-tool", onclick: function () { setView(0); } }, "أمام"),
      el("button", { type: "button", class: "b3-tool", onclick: function () { setView(Math.PI); } }, "خلف"), autoBtn);

    var lay = el("div", { class: "b3-tools" });
    [["sup", "🧍 الطبقة السطحية"], ["deep", "🫀 الطبقة العميقة"]].forEach(function (a) {
      var b = el("button", { type: "button", class: "b3-tool" + (S.layer === a[0] ? " on" : ""), onclick: function () { setLayer(a[0]); } }, a[1]);
      S.layerBtns[a[0]] = b; lay.append(b);
    });

    try { var hv = localStorage.getItem("dola.heat"); if (hv != null) S.heatOn = hv === "1"; } catch (e) {}
    S.heatBtn = el("button", { type: "button", class: "b3-tool" + (S.heatOn ? " on" : ""), onclick: function () {
      S.heatOn = !S.heatOn; try { localStorage.setItem("dola.heat", S.heatOn ? "1" : "0"); } catch (e) {}
      syncHeat(); inv();
    } }, "🔥 الإجهاد");
    lay.append(S.heatBtn);
    S.heatLegend = el("div", { class: "b3-heatleg" });
    [["#ef4444", "النهاردة/إمبارح"], ["#f97316", "من يومين"], ["#eab308", "من 3 أيام"], ["#22c55e", "جاهزة (4-6)"], ["#38bdf8", "أسبوع+"]].forEach(function (a) {
      var d = el("i", {}); d.style.background = a[0]; S.heatLegend.append(el("span", {}, d, a[1]));
    });
    syncHeat();
    var regions = el("div", { class: "scroller" });
    REGIONS.forEach(function (r) { regions.append(el("button", { type: "button", class: "chip", onclick: function () { goRegion(r[1], r[2], r[3]); } }, r[0])); });

    var search = el("input", { type: "search", class: "b3-search", placeholder: "🔎 دوّر على عضلة بالاسم (عربي أو إنجليزي)", autocomplete: "off", "aria-label": "بحث عن عضلة" });
    S.sres = el("div", { class: "b3-heads" });
    search.addEventListener("input", function () { drawSearch(search.value); });

    S.chips = el("div", { class: "b3-chips scroller" });
    Object.keys(S.muscles.groups).forEach(function (g) {
      var b = chip(S.muscles.groups[g].ar, "", function () { selectGroup(g, null); });
      b.setAttribute("data-g", g); S.chips.append(b);
    });
    S.panel = el("div", { class: "b3-panel", "aria-live": "polite" });
    root.append(stage, tools, lay, S.heatLegend, regions, search, S.sres, S.chips, S.panel, buildIndex());

    S.canvas = canvas; S.ctx = canvas.getContext("2d");
    resize();
    global.addEventListener("resize", resize);
    try {
      new MutationObserver(inv).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
      if (mq && mq.addEventListener) mq.addEventListener("change", inv);
    } catch (e) {}

    var pinch = null;
    function ptrCount() { return Object.keys(S.ptrs).length; }
    canvas.addEventListener("pointerdown", function (e) {
      try { canvas.setPointerCapture(e.pointerId); } catch (x) {}
      S.ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
      S.auto = false; S.target = null; syncAuto();
      if (ptrCount() === 1) S.drag = { x: e.clientX, y: e.clientY, moved: 0 };
      else if (ptrCount() === 2) {
        var k = Object.keys(S.ptrs).map(function (i) { return S.ptrs[i]; });
        pinch = { d: Math.hypot(k[0].x - k[1].x, k[0].y - k[1].y), z: S.zoom };
        if (S.drag) S.drag.moved = 999;
      }
      inv();
    });
    canvas.addEventListener("pointermove", function (e) {
      if (!S.ptrs[e.pointerId]) return;
      S.ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (ptrCount() === 2 && pinch) {
        var k = Object.keys(S.ptrs).map(function (i) { return S.ptrs[i]; });
        var d = Math.hypot(k[0].x - k[1].x, k[0].y - k[1].y);
        S.tz = null; S.zoom = clamp(pinch.z * d / pinch.d, 1, 7);
        if (S.zoom <= 1.02) { S.fx = 0; S.fy = 0; }
        inv(); return;
      }
      if (!S.drag) return;
      var dx = e.clientX - S.drag.x, dy = e.clientY - S.drag.y;
      S.drag.x = e.clientX; S.drag.y = e.clientY; S.drag.moved += Math.abs(dx) + Math.abs(dy);
      S.theta += dx * 0.012;
      if (S.zoom > 1.05) S.fy = clamp(S.fy + dy / (S.scale * S.zoom), -0.95, 0.95);
      else S.pitch = clamp(S.pitch + dy * 0.004, -0.3, 0.5);
      inv();
    });
    function up(e) {
      var had = !!S.ptrs[e.pointerId];
      delete S.ptrs[e.pointerId];
      if (ptrCount() < 2) pinch = null;
      if (!S.drag || !had) { if (!ptrCount()) S.drag = null; return; }
      var moved = S.drag.moved; S.drag = null;
      if (moved < 7 && e.type === "pointerup") {
        var r = canvas.getBoundingClientRect();
        selectPart(pick(e.clientX - r.left, e.clientY - r.top));
      }
      inv();
    }
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    canvas.addEventListener("wheel", function (e) { e.preventDefault(); zoomBy(e.deltaY < 0 ? 1.18 : 1 / 1.18); }, { passive: false });

    render();
    S.t0 = performance.now();
    if (S.raf) global.cancelAnimationFrame(S.raf);
    S.raf = global.requestAnimationFrame(draw);
  }

  global.DolaBody = {
    init: init,
    setHeat: function (h) { S.heat = h || {}; syncHeat(); inv(); },
    setPlan: function (p) { S.plan = p || {}; if (S.panel) render(); },
    show: function (ids) {
      ids = (ids || []).filter(function (id) { return S.exById[id]; });
      if (!ids.length) return;
      S.group = null; S.head = null; selectExercises(ids, true);
    },
    exercise: function (id) { return S.exById[id] || null; },
    videoLinks: videoLinks,
    resize: function () { if (S.canvas) resize(); },
    stats: function () { return { heads: Object.keys(HEAD_PARTS).length, parts: PARTS.length, deep: Object.keys(HEAD_LAYER).filter(function (h) { return HEAD_LAYER[h] === "d"; }).length }; },
    _state: S, _parts: PARTS, _heads: HEAD_PARTS, _select: function (g, h) { selectGroup(g, h); }, _setLayer: setLayer, _region: goRegion
  };
})(window);
