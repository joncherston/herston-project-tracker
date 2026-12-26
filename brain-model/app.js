/* ============================================================================
   BRAIN MODEL - PAGE LOGIC
   Lists, details panel, search, legend, quiz and deep links. The 3D drawing is
   in viewer.js; the words are in content-structures.js and content-systems.js.
   ========================================================================== */
(function () {
  "use strict";

  var C = window.BRAIN_CONTENT, E = C.entities, SYS = C.systems, DRUG = C.drugs;
  var $ = function (id) { return document.getElementById(id); };
  var app = $("app"), info = $("info"), tip = $("tip"), legend = $("legend");
  var viewer = null;

  var state = { map: "whole", view: "solid", expand: 0, selection: null, labels: false, isolate: false };
  var quiz = { active: false };
  var openNodes = {};

  var KIND = {
    division: "Major division", hemisphere: "Hemisphere", lobe: "Lobe", gyrus: "Cortical area", area: "Functional area",
    sulcus: "Sulcus", deep: "Deep structure", group: "Group of structures",
    axis: "Hormone axis", circuit: "Circuit", transmitter: "Neurotransmitter system", pathway: "Pathway", network: "Cortical network"
  };

  /* ------------------------------------------------------------ helpers */
  function el(tag, attrs, kids) {
    var n = document.createElement(tag), k;
    if (attrs) for (k in attrs) {
      if (attrs[k] == null || attrs[k] === false) continue;
      if (k === "class") n.className = attrs[k];
      else if (k === "text") n.textContent = attrs[k];
      else if (k === "on") for (var ev in attrs.on) n.addEventListener(ev, attrs.on[ev]);
      else if (k === "style") n.setAttribute("style", attrs[k]);
      else n.setAttribute(k, attrs[k] === true ? "" : attrs[k]);
    }
    (kids || []).forEach(function (c) { if (c != null) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  function colorOf(sel) {
    if (sel.type === "system") return SYS[sel.id].color;
    if (sel.type === "drug") return DRUG[sel.id].color;
    return viewer ? "#" + viewer.entityColor(sel.id).getHexString() : (E[sel.id].color || "#999");
  }
  function nameOf(sel) { return (sel.type === "system" ? SYS[sel.id] : sel.type === "drug" ? DRUG[sel.id] : E[sel.id]).name; }
  function same(a, b) { return !!a && !!b && a.type === b.type && a.id === b.id; }
  function keys(id) { return (viewer && viewer.keysOf[id]) || []; }
  function covers(a, b) { // does entity a include every mesh of entity b?
    var ka = keys(a), kb = keys(b);
    return kb.length > 0 && kb.every(function (k) { return ka.indexOf(k) >= 0; });
  }
  function related(a, b) { return a === b || covers(a, b) || covers(b, a); }
  function linkTo(sel, text) {
    return el("button", { type: "button", class: "link", text: text || nameOf(sel), on: { click: function () { select(sel, "list"); } } });
  }
  function chip(sel) {
    return el("button", { type: "button", class: "chip", on: { click: function () { select(sel, "list"); } } },
      [el("span", { class: "dot", style: "--c:" + colorOf(sel) }), nameOf(sel)]);
  }
  function section(title, node) { return node ? [el("h3", { text: title }), node] : []; }
  function ul(items, cls) { return items && items.length ? el("ul", { class: cls }, items.map(function (t) { return typeof t === "string" ? el("li", { text: t }) : t; })) : null; }
  function append(parent, list) { list.forEach(function (n) { if (Array.isArray(n)) append(parent, n); else if (n) parent.appendChild(n); }); }

  /* Circuits are clearest in one particular view (most of them in the midline cut).
     Switch to it while the circuit is selected and put the old view back afterwards. */
  var autoView = null;
  function preferredView(sel) {
    if (!sel) return null;
    if (sel.type === "system") return SYS[sel.id].view || null;
    if (sel.type === "drug") { var p = (DRUG[sel.id].paths || [])[0]; return (p && SYS[p] && SYS[p].view) || null; }
    return null;
  }
  function applyPreferredView(sel) {
    var want = preferredView(sel);
    if (want) {
      if (!autoView) autoView = { prev: state.view };
      if (state.view !== want) { setView(want, true); if (want === "cut" && viewer) viewer.setView("left"); }
    } else if (autoView) {
      if (state.view !== autoView.prev) setView(autoView.prev, true);
      autoView = null;
    }
  }

  /* ------------------------------------------------------------ selection */
  function select(sel, from) {
    if (sel && sel.type === "structure" && !E[sel.id]) sel = null;
    if (sel && sel.type === "system" && !SYS[sel.id]) sel = null;
    if (sel && sel.type === "drug" && !DRUG[sel.id]) sel = null;
    if (quiz.active && from !== "quiz") endQuiz(true);
    state.selection = sel;
    state.isolate = false;
    if (sel && sel.type === "system" && SYS[sel.id].net) setMap("networks", true);
    if (!quiz.active) applyPreferredView(sel);
    push();
    if (sel && from !== "model" && viewer) viewer.focus(sel);
    renderInfo();
    markCurrent();
    renderLegend();
    if (sel && from !== "model") setSheet("details");
    if (from !== "hash" && from !== "quiz") writeHash();
    syncSlider();
  }
  function push() {
    if (!viewer) return;
    viewer.setState({
      map: state.map, view: state.view, expand: state.expand / 100, selection: state.selection,
      labels: state.labels, isolate: state.isolate, hideNames: !!(quiz.active && !quiz.answered)
    });
  }
  function setMap(m, quiet) {
    state.map = m;
    Array.prototype.forEach.call($("seg-map").querySelectorAll("button"), function (b) { b.setAttribute("aria-pressed", b.dataset.map === m ? "true" : "false"); });
    if (!quiet) { push(); renderLegend(); }
  }
  function setView(v, quiet) {
    var was = state.view;
    state.view = v;
    Array.prototype.forEach.call($("seg-view").querySelectorAll("button"), function (b) { b.setAttribute("aria-pressed", b.dataset.view === v ? "true" : "false"); });
    if (!quiet) {
      push();
      if (v === "cut" && was !== "cut" && viewer) viewer.setView("left");
    }
  }
  function setExpand(x) {
    state.expand = x;
    $("expand").value = x; $("expand-out").textContent = x + "%";
    push();
  }
  function syncSlider() {
    var s = state.selection, off = !!(s && (s.type === "drug" || (s.type === "system" && !SYS[s.id].net)));
    $("expand").disabled = off;
    $("expand").parentNode.classList.toggle("is-off", off);
    $("expand").parentNode.title = off ? "Pull apart is paused while pathways are shown" : "";
  }
  function setLabels(on) {
    state.labels = on;
    $("btn-labels").setAttribute("aria-pressed", on ? "true" : "false");
    push();
  }
  function setSheet(s) {
    app.dataset.sheet = s;
    Array.prototype.forEach.call(document.querySelectorAll(".sheet-switch button"), function (b) { b.setAttribute("aria-pressed", b.dataset.sheet === s ? "true" : "false"); });
  }

  /* ------------------------------------------------------------ deep links */
  function hashFor(sel) { return sel ? sel.id : ""; }
  function writeHash() {
    var h = hashFor(state.selection);
    try {
      if (history.replaceState) history.replaceState(null, "", h ? "#" + h : location.pathname + location.search);
      else location.hash = h;
    } catch (e) { try { location.hash = h; } catch (e2) { /* sandboxed */ } }
  }
  function readHash() {
    var h = decodeURIComponent((location.hash || "").replace(/^#/, ""));
    if (!h) return null;
    if (E[h]) return { type: "structure", id: h };
    if (SYS[h]) return { type: "system", id: h };
    if (DRUG[h]) return { type: "drug", id: h };
    return null;
  }

  /* ------------------------------------------------------------ browse: parts */
  function renderTree() {
    var panel = $("panel-parts");
    panel.textContent = "";
    function node(n, depth) {
      var id = n.id, kids = n.children, key = id || ("label:" + n.label);
      if (n.open && openNodes[key] == null) openNodes[key] = true;
      var li = el("li");
      var row = el("div", { class: "row", "data-id": id || null });
      var sub = null;
      if (kids) {
        var tw = el("button", { type: "button", class: "twist", "aria-expanded": openNodes[key] ? "true" : "false", "aria-label": "Show or hide what is inside " + (id ? E[id].name : n.label) },
          [el("span", { class: "caret", text: "\u25B6" })]);
        tw.addEventListener("click", function () { openNodes[key] = !openNodes[key]; tw.setAttribute("aria-expanded", openNodes[key] ? "true" : "false"); sub.hidden = !openNodes[key]; });
        row.appendChild(tw);
      } else row.appendChild(el("span", { class: "twist-spacer" }));
      if (id) {
        var b = el("button", { type: "button", class: "item" }, [
          el("span", { class: "dot", style: "--c:" + colorOf({ type: "structure", id: id }) }),
          el("span", { class: "nm", text: E[id].name })]);
        b.addEventListener("click", function () { select({ type: "structure", id: id }, "list"); });
        b.addEventListener("mouseenter", function () { hoverFromList(id); });
        b.addEventListener("mouseleave", function () { hoverFromList(null); });
        row.appendChild(b);
      } else {
        var g = el("button", { type: "button", class: "group-label", text: n.label });
        g.addEventListener("click", function () { row.firstChild.click(); });
        row.appendChild(g);
      }
      li.appendChild(row);
      if (kids) {
        sub = el("ul", { hidden: !openNodes[key] });
        sub.dataset.key = key;
        kids.forEach(function (c) { sub.appendChild(node(c, depth + 1)); });
        li.appendChild(sub);
      }
      return li;
    }
    var root = el("ul", { class: "tree" });
    C.tree.forEach(function (n) { root.appendChild(node(n, 0)); });
    panel.appendChild(root);
  }
  function hoverFromList(id) {
    if (!viewer || (quiz.active && !quiz.answered)) return;
    viewer.setState({ hover: id });
  }
  function markCurrent() {
    var sel = state.selection, hide = quiz.active && !quiz.answered;
    Array.prototype.forEach.call(document.querySelectorAll(".row.is-current, .card-btn.is-current"), function (n) { n.classList.remove("is-current"); });
    if (!sel || hide) return;
    if (sel.type === "structure") {
      var rows = $("panel-parts").querySelectorAll('.row[data-id="' + sel.id + '"]');
      Array.prototype.forEach.call(rows, function (row, i) {
        row.classList.add("is-current");
        // open the branches above it
        var p = row.parentNode.parentNode;
        while (p && p.tagName === "UL" && !p.classList.contains("tree")) {
          if (p.hidden) { p.hidden = false; openNodes[p.dataset.key] = true; var tw = p.parentNode.querySelector(".twist"); if (tw) tw.setAttribute("aria-expanded", "true"); }
          p = p.parentNode.parentNode;
        }
        if (i === 0 && row.scrollIntoView && !$("panel-parts").hidden) row.scrollIntoView({ block: "nearest" });
      });
    } else {
      var b = document.querySelector('.card-btn[data-id="' + sel.type + ":" + sel.id + '"]');
      if (b) b.classList.add("is-current");
    }
  }

  /* ------------------------------------------------------------ browse: systems and drugs */
  function firstSentence(s) { var m = /^.*?[.:](\s|$)/.exec(s); var t = m ? m[0].trim() : s; return t.length > 120 ? t.slice(0, 117) + "..." : t; }
  function card(sel, sub) {
    var b = el("button", { type: "button", class: "card-btn", "data-id": sel.type + ":" + sel.id, style: "--c:" + colorOf(sel) },
      [el("b", { text: nameOf(sel) }), el("small", { text: sub })]);
    b.addEventListener("click", function () { select(sel, "list"); });
    return b;
  }
  function renderSystems() {
    var panel = $("panel-systems");
    panel.textContent = "";
    var groups = [
      ["Circuits", ["axis", "circuit"]], ["Neurotransmitter systems", ["transmitter"]],
      ["Sensory, movement and language pathways", ["pathway"]], ["Large-scale cortical networks", ["network"]]
    ];
    groups.forEach(function (g) {
      panel.appendChild(el("h2", { class: "list-head", text: g[0] }));
      Object.keys(SYS).forEach(function (id) {
        if (g[1].indexOf(SYS[id].kind) >= 0) panel.appendChild(card({ type: "system", id: id }, firstSentence(SYS[id].summary)));
      });
    });
  }
  function renderDrugs() {
    var panel = $("panel-drugs");
    panel.textContent = "";
    panel.appendChild(el("p", { class: "list-note", text: "Choose a class to see where in the brain it acts. Simplified for teaching; not medical advice." }));
    Object.keys(DRUG).forEach(function (id) { panel.appendChild(card({ type: "drug", id: id }, DRUG[id].usedFor)); });
  }

  /* ------------------------------------------------------------ details panel */
  function crumbs(id) {
    var chain = [], p = E[id].parent;
    while (p && E[p]) { chain.unshift(p); p = E[p].parent; }
    if (!chain.length) return null;
    var c = el("div", { class: "crumbs" });
    chain.forEach(function (pid, i) {
      c.appendChild(el("button", { type: "button", text: E[pid].name, on: { click: function () { select({ type: "structure", id: pid }, "list"); } } }));
      c.appendChild(document.createTextNode(" \u203A "));
    });
    return c;
  }
  function actionsRow(sel) {
    var row = el("div", { class: "actions" });
    var hasMesh = sel.type !== "structure" || keys(sel.id).length > 0;
    if (hasMesh && !(sel.type === "system" && SYS[sel.id].net) && sel.id !== "brain") {
      var iso = el("button", { type: "button", class: "btn btn-small", "aria-pressed": state.isolate ? "true" : "false", text: "Show only this" });
      iso.addEventListener("click", function () { state.isolate = !state.isolate; iso.setAttribute("aria-pressed", state.isolate ? "true" : "false"); push(); });
      row.appendChild(iso);
      row.appendChild(el("button", { type: "button", class: "btn btn-small", text: "Centre it", on: { click: function () { viewer.focus(sel); } } }));
    }
    var toast = el("span", { class: "toast", role: "status" });
    row.appendChild(el("button", { type: "button", class: "btn btn-small", text: "Copy link", on: { click: function () {
      var url = location.href.split("#")[0] + "#" + hashFor(sel);
      var done = function (ok) { toast.textContent = ok ? "Link copied" : url; setTimeout(function () { if (ok) toast.textContent = ""; }, 2200); };
      try { navigator.clipboard.writeText(url).then(function () { done(true); }, function () { done(false); }); } catch (e) { done(false); }
    } } }));
    row.appendChild(el("button", { type: "button", class: "btn btn-small", text: "Clear", on: { click: function () { select(null, "list"); } } }));
    row.appendChild(toast);
    return row;
  }
  function drugNotesFor(id) {
    var out = [];
    Object.keys(DRUG).forEach(function (did) {
      var d = DRUG[did], notes = [];
      d.sites.forEach(function (s) {
        if (related(id, s.id)) notes.push((s.id === id ? "" : E[s.id].name + ": ") + s.note);
      });
      if (!notes.length) return;
      var li = el("li", { style: "--c:" + d.color }, [linkTo({ type: "drug", id: did })]);
      notes.slice(0, 3).forEach(function (n) { li.appendChild(el("div", { text: n })); });
      out.push(li);
    });
    return out;
  }
  function systemsFor(id) {
    return Object.keys(SYS).filter(function (sid) {
      return (SYS[sid].members || []).some(function (m) { return related(id, m.id); });
    });
  }

  function renderInfo() {
    info.textContent = "";
    info.scrollTop = 0;
    if (quiz.active) return renderQuizQuestion();
    var sel = state.selection;
    if (!sel) return renderIntro();
    if (sel.type === "structure") renderStructure(sel.id);
    else if (sel.type === "system") renderSystem(sel.id);
    else renderDrug(sel.id);
  }

  function renderIntro() {
    append(info, [
      el("div", { class: "kicker", text: "Start here" }),
      el("h2", { text: "Explore the brain, layer by layer" }),
      el("p", { class: "summary", text: "Rotate the model, then take it apart. Select any part to see what it does, what happens when it is damaged and which medications act on it." }),
      el("ol", { class: "intro-steps" }, [
        el("li", {}, [el("span", {}, [el("b", { text: "Colour by" }), " divides the surface: hemispheres, lobes, gyri, functions or networks."])]),
        el("li", {}, [el("span", {}, [el("b", { text: "Show" }), " looks deeper: a glass brain, a cut down the midline, or the inner structures alone."])]),
        el("li", {}, [el("span", {}, [el("b", { text: "Pull apart" }), " separates the pieces so you can see between them."])]),
        el("li", {}, [el("span", {}, [el("b", { text: "Click any part" }), ", or pick one from the lists, to read about it."])])
      ]),
      el("h3", { text: "Good places to begin" }),
      el("div", { class: "chips" }, [
        chip({ type: "structure", id: "frontal-lobe" }), chip({ type: "structure", id: "hippocampus" }), chip({ type: "structure", id: "amygdala" }),
        chip({ type: "structure", id: "hypothalamus" }), chip({ type: "structure", id: "corpus-callosum" }), chip({ type: "structure", id: "brocas-area" }),
        chip({ type: "system", id: "hpa-axis" }), chip({ type: "system", id: "dopamine-pathways" }), chip({ type: "system", id: "limbic-system" }),
        chip({ type: "system", id: "net-default" }), chip({ type: "drug", id: "ssris" }), chip({ type: "drug", id: "antipsychotics" })
      ]),
      el("h3", { text: "For class" }),
      el("p", { text: "Use Copy link on any part to get an address that opens straight to it. The Quiz tab asks students to find or name structures." }),
      el("p", { class: "fine", text: "A teaching tool. Descriptions are simplified for an introductory course and are not medical advice." })
    ]);
  }

  function header(sel, kind, e) {
    var out = [];
    if (sel.type === "structure") out.push(crumbs(sel.id));
    out.push(el("div", { class: "kicker", text: kind }));
    out.push(el("div", { class: "title-row", style: "--c:" + colorOf(sel) }, [el("span", { class: "dot" }), el("h2", { text: e.name })]));
    if (e.aka) out.push(el("p", { class: "aka", text: "Also called " + e.aka }));
    if (e.say) out.push(el("p", { class: "say", text: "Say it: " + e.say }));
    out.push(el("p", { class: "summary", text: e.summary }));
    out.push(actionsRow(sel));
    return out;
  }

  function renderStructure(id) {
    var e = E[id], sel = { type: "structure", id: id };
    var kids = Object.keys(E).filter(function (k) { return E[k].parent === id; });
    var sys = systemsFor(id), meds = drugNotesFor(id);
    var schematic = viewer && keys(id).length && keys(id).every(function (k) { return viewer.pieceByKey[k].schematic; });
    append(info, [
      header(sel, KIND[e.kind] || "", e),
      section("What it does", ul(e.does)),
      section(e.kind === "sulcus" ? "Why it matters" : "When it is damaged or disrupted", ul(e.damage)),
      meds.length ? section("Medications and drugs that act here", el("ul", { class: "meds" }, meds)) : [],
      e.remember ? section("Remember", el("p", { class: "remember", text: e.remember })) : [],
      sys.length ? section("Part of these systems", el("div", { class: "chips" }, sys.map(function (s) { return chip({ type: "system", id: s }); }))) : [],
      kids.length ? section("Look inside", el("div", { class: "chips" }, kids.map(function (k) { return chip({ type: "structure", id: k }); }))) : [],
      schematic ? el("p", { class: "fine", text: "No open brain atlas outlines this structure, so it is drawn as a simplified shape at its known location." }) : null,
      meds.length ? el("p", { class: "fine", text: "Medication notes are simplified for teaching and are not medical advice." }) : null
    ]);
  }

  function renderSystem(id) {
    var s = SYS[id], sel = { type: "system", id: id };
    var paths = (s.paths || []).filter(function (p) { return p.label; });
    var meds = Object.keys(DRUG).filter(function (d) { return (DRUG[d].paths || []).indexOf(id) >= 0; });
    append(info, [
      header(sel, KIND[s.kind], s),
      section(s.kind === "network" ? "Key facts" : "How it works", el("ol", {}, (s.steps || []).map(function (t) { return el("li", { text: t }); }))),
      s.members ? section("Structures involved", el("ul", { class: "memb" }, s.members.map(function (m) {
        return el("li", {}, [el("span", { class: "dot", style: "--c:" + colorOf({ type: "structure", id: m.id }) }), linkTo({ type: "structure", id: m.id }), el("span", { class: "role", text: m.role })]);
      }))) : [],
      (s.markers || []).length ? section("Outside the brain", ul(s.markers.map(function (m) { return m.name + ". " + m.note + "."; }))) : [],
      section("Worth knowing", ul(s.notes)),
      meds.length ? section("Medications that act on this system", el("div", { class: "chips" }, meds.map(function (d) { return chip({ type: "drug", id: d }); }))) : [],
      s.net ? el("p", { class: "fine", text: "The colours on the surface show all seven networks. Click another colour on the model to switch." }) :
        el("p", { class: "fine", text: "Arrows are schematic: they show what connects to what, not the exact route of the fibres." })
    ]);
  }

  function renderDrug(id) {
    var d = DRUG[id], sel = { type: "drug", id: id };
    append(info, [
      el("div", { class: "kicker", text: "Medication or drug class" }),
      el("div", { class: "title-row", style: "--c:" + d.color }, [el("span", { class: "dot" }), el("h2", { text: d.name })]),
      d.aka ? el("p", { class: "aka", text: "Also called " + d.aka }) : null,
      el("dl", { class: "dl" }, [
        el("dt", { text: "Examples" }), el("dd", { text: d.examples }),
        el("dt", { text: "Used for" }), el("dd", { text: d.usedFor })
      ]),
      actionsRow(sel),
      section("How it works", el("p", { text: d.how })),
      section("Where it acts", el("ul", { class: "memb" }, d.sites.map(function (m) {
        return el("li", {}, [el("span", { class: "dot", style: "--c:" + colorOf({ type: "structure", id: m.id }) }), linkTo({ type: "structure", id: m.id }), el("span", { class: "role", text: m.note })]);
      }))),
      d.caution ? section("Worth knowing", el("p", { class: "caution", text: d.caution })) : [],
      (d.paths || []).length ? section("Related system", el("div", { class: "chips" }, d.paths.map(function (p) { return chip({ type: "system", id: p }); }))) : [],
      el("p", { class: "fine", text: "Simplified for an introductory course. Drugs act on receptors throughout the brain and body, not only at the highlighted sites. This is not medical advice." })
    ]);
  }

  /* ------------------------------------------------------------ legend */
  function renderLegend() {
    legend.textContent = "";
    var items = [], title = "", sel = state.selection;
    function entry(sel2, c, text) { items.push({ sel: sel2, c: c, text: text }); }
    if (quiz.active) { legend.hidden = true; return; }
    if (sel && sel.type === "system" && !SYS[sel.id].net && (SYS[sel.id].paths || []).some(function (p) { return p.label; })) {
      title = "Pathways";
      var seen = {};
      SYS[sel.id].paths.forEach(function (p) { if (p.label && !seen[p.label]) { seen[p.label] = 1; items.push({ c: p.color || SYS[sel.id].color, text: p.label, line: true, dashed: p.dashed }); } });
    } else if (state.map === "hemi") { title = "Hemispheres"; ["left-hemisphere", "right-hemisphere"].forEach(function (id) { entry({ type: "structure", id: id }, E[id].color, E[id].name); }); }
    else if (state.map === "lobes" || state.map === "gyri") {
      title = state.map === "gyri" ? "Gyri, shaded by lobe" : "Lobes";
      ["frontal-lobe", "parietal-lobe", "temporal-lobe", "occipital-lobe", "insula", "limbic-lobe"].forEach(function (id) { entry({ type: "structure", id: id }, E[id].color, E[id].name + (id === "insula" ? " (hidden)" : "")); });
    } else if (state.map === "function") { title = "Main function"; Object.keys(C.functions).forEach(function (f) { items.push({ c: C.functions[f].color, text: C.functions[f].name }); }); }
    else if (state.map === "networks") { title = "Networks"; Object.keys(SYS).forEach(function (id) { if (SYS[id].net) entry({ type: "system", id: id }, SYS[id].color, SYS[id].name); }); }
    if (!items.length) { legend.hidden = true; return; }
    legend.hidden = false;
    legend.appendChild(el("h2", { text: title }));
    legend.appendChild(el("ul", {}, items.map(function (it) {
      var mark = el("span", { class: it.line ? (it.dashed ? "swatch is-dashed" : "swatch") : "dot", style: "--c:" + it.c });
      if (!it.sel) return el("li", {}, [el("span", { class: "lg" }, [mark, it.text])]);
      return el("li", {}, [el("button", { type: "button", on: { click: function () { select(it.sel, "list"); } } }, [mark, it.text])]);
    })));
  }

  /* ------------------------------------------------------------ search */
  var searchIndex = [];
  function buildSearch() {
    Object.keys(E).forEach(function (id) { var e = E[id]; searchIndex.push({ sel: { type: "structure", id: id }, name: e.name, extra: (e.aka || "") + " " + id.replace(/-/g, " "), text: e.summary + " " + (e.does || []).join(" "), kind: KIND[e.kind] || "" }); });
    Object.keys(SYS).forEach(function (id) { var s = SYS[id]; searchIndex.push({ sel: { type: "system", id: id }, name: s.name, extra: (s.aka || "") + " " + id.replace(/-/g, " "), text: s.summary, kind: KIND[s.kind] }); });
    Object.keys(DRUG).forEach(function (id) { var d = DRUG[id]; searchIndex.push({ sel: { type: "drug", id: id }, name: d.name, extra: (d.aka || "") + " " + d.examples + " " + d.usedFor, text: d.how, kind: "Medication" }); });
  }
  function runSearch(q) {
    q = q.trim().toLowerCase();
    if (!q) return [];
    var out = [];
    searchIndex.forEach(function (it) {
      var n = it.name.toLowerCase(), x = it.extra.toLowerCase(), score = 0;
      if (n === q) score = 100;
      else if (n.indexOf(q) === 0) score = 80;
      else if (new RegExp("\\b" + q.replace(/[^a-z0-9 ]/g, "")).test(n)) score = 60;
      else if (n.indexOf(q) >= 0) score = 45;
      else if (new RegExp("\\b" + q.replace(/[^a-z0-9 ]/g, "")).test(x)) score = 30;
      else if (x.indexOf(q) >= 0) score = 15;
      else if (q.length > 2 && it.text && it.text.toLowerCase().indexOf(q) >= 0) score = 8;
      if (score) out.push({ it: it, score: score });
    });
    out.sort(function (a, b) { return b.score - a.score || a.it.name.length - b.it.name.length; });
    return out.slice(0, 9).map(function (o) { return o.it; });
  }
  function bindSearch() {
    var input = $("search"), list = $("search-results"), results = [], active = -1;
    function close() { list.hidden = true; input.setAttribute("aria-expanded", "false"); active = -1; }
    function draw() {
      list.textContent = "";
      if (!input.value.trim()) return close();
      if (!results.length) list.appendChild(el("li", { class: "none", text: "Nothing matches. Try a part, a system or a medication name." }));
      results.forEach(function (r, i) {
        var li = el("li", { role: "option", id: "sr-" + i, "aria-selected": i === active ? "true" : "false" }, [el("span", { text: r.name }), el("span", { class: "kind", text: r.kind })]);
        li.addEventListener("mousedown", function (ev) { ev.preventDefault(); choose(i); });
        list.appendChild(li);
      });
      list.hidden = false; input.setAttribute("aria-expanded", "true");
      input.setAttribute("aria-activedescendant", active >= 0 ? "sr-" + active : "");
    }
    function choose(i) { var r = results[i]; if (!r) return; input.value = ""; close(); input.blur(); select(r.sel, "list"); }
    input.addEventListener("input", function () { results = runSearch(input.value); active = results.length ? 0 : -1; draw(); });
    input.addEventListener("keydown", function (ev) {
      if (ev.key === "ArrowDown") { active = Math.min(results.length - 1, active + 1); draw(); ev.preventDefault(); }
      else if (ev.key === "ArrowUp") { active = Math.max(0, active - 1); draw(); ev.preventDefault(); }
      else if (ev.key === "Enter") { choose(Math.max(0, active)); ev.preventDefault(); }
      else if (ev.key === "Escape") { input.value = ""; close(); }
    });
    input.addEventListener("blur", function () { setTimeout(close, 120); });
  }

  /* ------------------------------------------------------------ quiz */
  var SCOPES = {
    lobes: { name: "Lobes and major divisions", map: "lobes", view: "solid", expand: 0 },
    cortex: { name: "Cortical areas", map: "gyri", view: "solid", expand: 0 },
    deep: { name: "Deep structures and brainstem", map: "whole", view: "deep", expand: 45 },
    all: { name: "Everything", map: "gyri", view: "solid", expand: 0 }
  };
  function quizPool(scope, mode) {
    var ids = Object.keys(E), find = mode === "find";
    function ok(id) {
      var e = E[id];
      if (!keys(id).length || id === "brain") return false;
      if (find && e.kind !== "deep" && viewer.hiddenOutside[id].solid) return false;
      if (find && e.kind === "deep" && e.inside) return false;
      return true;
    }
    var lobes = ["frontal-lobe", "parietal-lobe", "temporal-lobe", "occipital-lobe", "cerebellum", "brainstem"].concat(find ? [] : ["insula", "limbic-lobe"]);
    var cortex = ids.filter(function (id) { return (E[id].kind === "gyrus" || id === "brocas-area" || id === "wernickes-area") && ok(id); });
    var deep = ids.filter(function (id) { return (E[id].kind === "deep" || id === "cerebellum") && ok(id); });
    if (scope === "lobes") return lobes;
    if (scope === "cortex") return cortex;
    if (scope === "deep") return deep;
    return lobes.concat(cortex, deep);
  }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  function renderQuizSetup() {
    var panel = $("panel-quiz");
    panel.textContent = "";
    if (quiz.active) {
      panel.appendChild(el("div", { class: "quiz" }, [
        el("p", { class: "q-ask", text: "Quiz in progress" }),
        el("p", { text: "Question " + (quiz.n + 1) + " of " + quiz.total + ". Score " + quiz.score + "." }),
        el("button", { type: "button", class: "btn", text: "End quiz", on: { click: function () { endQuiz(); } } })
      ]));
      return;
    }
    var form = el("form", { class: "quiz" });
    var fs1 = el("fieldset", {}, [el("legend", { text: "Question type" })]);
    [["find", "Find it: click the part on the model"], ["name", "Name it: identify the highlighted part"]].forEach(function (m, i) {
      fs1.appendChild(el("label", {}, [el("input", { type: "radio", name: "qmode", id: "qmode-" + m[0], value: m[0], checked: i === 0 }), m[1]]));
    });
    var fs2 = el("fieldset", {}, [el("legend", { text: "What to include" })]);
    Object.keys(SCOPES).forEach(function (k, i) {
      fs2.appendChild(el("label", {}, [el("input", { type: "radio", name: "qscope", id: "qscope-" + k, value: k, checked: i === 0 }), SCOPES[k].name]));
    });
    form.appendChild(el("p", { class: "list-note", text: "Ten questions. Names on the model are hidden until you answer." }));
    form.appendChild(fs1); form.appendChild(fs2);
    form.appendChild(el("button", { type: "submit", class: "btn btn-primary", text: "Start quiz" }));
    if (quiz.last) form.appendChild(el("p", { class: "list-note", text: "Last round: " + quiz.last }));
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      startQuiz(form.querySelector('input[name="qmode"]:checked').value, form.querySelector('input[name="qscope"]:checked').value);
    });
    panel.appendChild(form);
  }
  function startQuiz(mode, scope) {
    var pool = shuffle(quizPool(scope, mode).slice());
    quiz = { active: true, mode: mode, scope: scope, pool: pool, total: Math.min(10, pool.length), n: 0, score: 0, last: quiz.last };
    var sc = SCOPES[scope];
    setLabels(false);
    setMap(sc.map, true); setView(sc.view, true);
    var ex = mode === "find" ? sc.expand : 0;
    state.expand = ex; $("expand").value = ex; $("expand-out").textContent = ex + "%";
    autoView = null;
    if (viewer) viewer.setView(scope === "deep" ? "home" : "left");
    askQuestion();
    renderQuizSetup();
    setSheet("details");
  }
  function askQuestion() {
    quiz.target = quiz.pool[quiz.n];
    quiz.answered = false; quiz.tries = 0; quiz.feedback = null; quiz.picked = null;
    if (quiz.mode === "name") {
      var kind = E[quiz.target].kind, all = quizPool(quiz.scope, "name").filter(function (id) { return id !== quiz.target; });
      var sameKind = all.filter(function (id) { return E[id].kind === kind; });
      var d = shuffle((sameKind.length >= 3 ? sameKind : all).slice()).slice(0, 3);
      quiz.choices = shuffle(d.concat([quiz.target]));
      state.selection = { type: "structure", id: quiz.target };
      // make sure the part can be seen
      if (E[quiz.target].kind === "deep" && state.view === "solid") { /* x-ray handles it */ }
    } else {
      state.selection = null;
    }
    state.isolate = false;
    push();
    if (quiz.mode === "name" && viewer) viewer.focus(state.selection);
    renderInfo(); renderLegend(); markCurrent(); syncSlider();
  }
  function answer(correct, pickedId) {
    quiz.tries++;
    if (correct) {
      quiz.answered = true; if (quiz.tries === 1) quiz.score++;
      quiz.feedback = { right: true, head: quiz.tries === 1 ? "Correct." : "Got it.", body: E[quiz.target].summary };
    } else if (quiz.mode === "find" && quiz.tries < 2) {
      quiz.feedback = { right: false, head: "Not quite.", body: (pickedId ? "That is the " + E[pickedId].name.toLowerCase() + ". " : "") + "Try once more." };
    } else {
      quiz.answered = true;
      quiz.feedback = { right: false, head: "The answer is " + E[quiz.target].name + ".", body: E[quiz.target].summary };
    }
    if (quiz.answered) {
      state.selection = { type: "structure", id: quiz.target };
      push();
      if (viewer && quiz.mode === "find") viewer.focus(state.selection);
    }
    renderInfo();
  }
  function renderQuizQuestion() {
    var t = E[quiz.target], box = el("div", { class: "quiz" });
    box.appendChild(el("div", { class: "kicker", text: "Quiz: " + SCOPES[quiz.scope].name }));
    box.appendChild(el("div", { class: "q-score" }, [el("span", { text: "Question " + (quiz.n + 1) + " / " + quiz.total }), el("span", { text: "Score " + quiz.score })]));
    if (quiz.mode === "find") {
      box.appendChild(el("p", { class: "q-ask" }, ["Find the ", el("b", { text: t.name.charAt(0).toLowerCase() + t.name.slice(1) }), "."]));
      if (!quiz.answered) box.appendChild(el("p", { text: "Click it on the model. Rotate and zoom as much as you like." }));
    } else {
      box.appendChild(el("p", { class: "q-ask", text: "Which part is highlighted?" }));
      var ch = el("div", { class: "q-choices" });
      quiz.choices.forEach(function (id) {
        var b = el("button", { type: "button", text: E[id].name, disabled: quiz.answered });
        if (quiz.answered && id === quiz.target) b.className = "is-right";
        if (quiz.answered && id === quiz.picked && id !== quiz.target) b.className = "is-wrong";
        b.addEventListener("click", function () { quiz.picked = id; answer(id === quiz.target, id); });
        ch.appendChild(b);
      });
      box.appendChild(ch);
    }
    if (quiz.feedback) box.appendChild(el("p", { class: "q-feedback " + (quiz.feedback.right ? "is-right" : "is-wrong"), role: "status" }, [el("b", { text: quiz.feedback.head }), quiz.feedback.body]));
    var row = el("div", { class: "actions" });
    if (quiz.answered) {
      var last = quiz.n + 1 >= quiz.total;
      var next = el("button", { type: "button", class: "btn btn-primary", text: last ? "See result" : "Next question" });
      next.addEventListener("click", function () { if (last) finishQuiz(); else { quiz.n++; askQuestion(); renderQuizSetup(); } });
      row.appendChild(next);
      row.appendChild(el("button", { type: "button", class: "btn", text: "Read more about it", on: { click: function () { var id = quiz.target; endQuiz(true); select({ type: "structure", id: id }, "list"); } } }));
    }
    row.appendChild(el("button", { type: "button", class: "btn", text: "End quiz", on: { click: function () { endQuiz(); } } }));
    box.appendChild(row);
    info.appendChild(box);
    var f = box.querySelector(".btn-primary"); if (f && quiz.answered) f.focus();
  }
  function finishQuiz() {
    var s = quiz.score, t = quiz.total;
    quiz.last = s + " of " + t + " correct (" + SCOPES[quiz.scope].name.toLowerCase() + ")";
    var mode = quiz.mode, scope = quiz.scope, last = quiz.last;
    quiz = { active: false, last: last };
    state.selection = null; push();
    info.textContent = "";
    append(info, [
      el("div", { class: "kicker", text: "Quiz complete" }),
      el("h2", { text: s + " of " + t + " correct" }),
      el("p", { class: "summary", text: s === t ? "A perfect round." : s >= t * 0.7 ? "Solid work. Another round will lock it in." : "Keep exploring the model, then try again." }),
      el("div", { class: "actions" }, [
        el("button", { type: "button", class: "btn btn-primary", text: "Play again", on: { click: function () { startQuiz(mode, scope); } } }),
        el("button", { type: "button", class: "btn", text: "Back to exploring", on: { click: function () { select(null, "list"); } } })
      ])
    ]);
    renderQuizSetup(); renderLegend();
  }
  function endQuiz(silent) {
    var last = quiz.last;
    quiz = { active: false, last: last };
    renderQuizSetup();
    if (!silent) { state.selection = null; push(); renderInfo(); renderLegend(); markCurrent(); }
  }

  /* ------------------------------------------------------------ viewer events */
  function onPick(hit) {
    if (quiz.active) {
      if (quiz.mode !== "find" || quiz.answered || !hit || !hit.piece) return;
      var ok = viewer.hasPiece(quiz.target, hit.piece);
      answer(ok, hit.entity);
      return;
    }
    if (!hit || (!hit.entity && !hit.system)) { if (state.selection) select(null, "model"); return; }
    var sel = hit.system ? { type: "system", id: hit.system } : { type: "structure", id: hit.entity };
    select(sel, hit.fromLabel ? "label" : "model");
    setSheet("details");
  }
  function onHover(hit, x, y) {
    var id = hit ? (hit.system ? "system:" + hit.system : hit.entity) : null;
    viewer.setState({ hover: id });
    var hide = !hit || (quiz.active && !quiz.answered);
    tip.hidden = hide;
    if (hide) return;
    var name = hit.system ? SYS[hit.system].name : E[hit.entity].name;
    var kind = hit.system ? "Cortical network" : (KIND[E[hit.entity].kind] || "");
    tip.textContent = "";
    tip.appendChild(document.createTextNode(name));
    tip.appendChild(el("small", { text: kind + " \u00B7 click for details" }));
    var r = $("stage").getBoundingClientRect(), tx = x - r.left + 14, ty = y - r.top + 16;
    if (tx + tip.offsetWidth > r.width - 6) tx = x - r.left - tip.offsetWidth - 10;
    if (ty + tip.offsetHeight > r.height - 6) ty = y - r.top - tip.offsetHeight - 10;
    tip.style.transform = "translate(" + Math.round(tx) + "px," + Math.round(ty) + "px)";
  }

  /* ------------------------------------------------------------ theme */
  function applyTheme() {
    if (!viewer) return;
    var cs = getComputedStyle(document.documentElement);
    viewer.setTheme({ ghost: cs.getPropertyValue("--ghost").trim() || "#BFD4F2", ghostOpacity: parseFloat(cs.getPropertyValue("--ghost-opacity")) || 0.5, line: cs.getPropertyValue("--sulcus").trim() || "#FFFFFF" });
    var dark = isDark();
    $("btn-theme").textContent = dark ? "Light" : "Dark";
    $("btn-theme").title = dark ? "Switch to a light background (better on some projectors)" : "Switch to a dark background";
  }
  function isDark() {
    var t = document.documentElement.getAttribute("data-theme");
    if (t) return t === "dark";
    return !!(window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
  }

  /* ------------------------------------------------------------ start-up */
  function bindControls() {
    $("seg-map").addEventListener("click", function (ev) { var b = ev.target.closest("button[data-map]"); if (b) setMap(b.dataset.map); });
    $("seg-view").addEventListener("click", function (ev) { var b = ev.target.closest("button[data-view]"); if (b) { autoView = null; setView(b.dataset.view); } });
    $("expand").addEventListener("input", function () { setExpand(+this.value); });
    document.querySelector(".cam").addEventListener("click", function (ev) {
      var b = ev.target.closest("button"); if (!b || !viewer) return;
      if (b.dataset.zoom) return viewer.zoomBy(b.dataset.zoom === "in" ? 0.8 : 1.25);
      if (b.dataset.cam === "reset") {
        if (quiz.active) endQuiz(true);
        autoView = null; setExpand(0); setView("solid", true); setMap("whole", true); state.isolate = false; select(null, "list"); viewer.setView("home");
        return;
      }
      viewer.setView(b.dataset.cam);
    });
    $("btn-labels").addEventListener("click", function () { setLabels(!state.labels); });
    $("btn-theme").addEventListener("click", function () {
      var next = isDark() ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      try { localStorage.setItem("brain-model-theme", next); } catch (e) { /* private mode */ }
      applyTheme();
    });
    $("btn-full").addEventListener("click", function () {
      try {
        if (document.fullscreenElement) document.exitFullscreen();
        else document.documentElement.requestFullscreen().catch(function () {});
      } catch (e) { /* not allowed here */ }
    });
    $("btn-help").addEventListener("click", function () { var d = $("help"); if (d.showModal) d.showModal(); else d.setAttribute("open", ""); });
    // tabs
    var tabs = Array.prototype.slice.call(document.querySelectorAll(".tabs [role=tab]"));
    function showTab(t, focus) {
      tabs.forEach(function (b) {
        var on = b === t;
        b.setAttribute("aria-selected", on ? "true" : "false"); b.tabIndex = on ? 0 : -1;
        $(b.getAttribute("aria-controls")).hidden = !on;
      });
      if (focus) t.focus();
    }
    tabs.forEach(function (b, i) {
      b.addEventListener("click", function () { showTab(b); });
      b.addEventListener("keydown", function (ev) {
        if (ev.key === "ArrowRight") showTab(tabs[(i + 1) % tabs.length], true);
        if (ev.key === "ArrowLeft") showTab(tabs[(i + tabs.length - 1) % tabs.length], true);
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll(".sheet-switch button"), function (b) { b.addEventListener("click", function () { setSheet(b.dataset.sheet); }); });
    document.addEventListener("keydown", function (ev) {
      var t = ev.target, typing = t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT");
      if (ev.key === "Escape" && !typing && state.selection && !quiz.active && !$("help").open) select(null, "list");
      if (typing || ev.ctrlKey || ev.metaKey || ev.altKey) return;
      if (ev.key === "/") { $("search").focus(); ev.preventDefault(); }
      if (ev.key === "l" || ev.key === "L") setLabels(!state.labels);
    });
    window.addEventListener("hashchange", function () { var s = readHash(); if (s && !same(s, state.selection)) select(s, "hash"); });
    if (window.matchMedia) {
      var mq = window.matchMedia("(prefers-color-scheme: dark)");
      (mq.addEventListener ? mq.addEventListener.bind(mq, "change") : mq.addListener.bind(mq))(applyTheme);
    }
    if (window.MutationObserver) new MutationObserver(applyTheme).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  }

  function start(saved) {
    try { var t = localStorage.getItem("brain-model-theme"); if (t === "dark" || t === "light") document.documentElement.setAttribute("data-theme", t); } catch (e) { /* ignore */ }
    buildSearch(); bindSearch(); bindControls();
    try {
      if (!window.THREE || !window.BRAIN_DATA) throw new Error("The model files did not load. Check that the vendor and data folders are beside this page.");
      viewer = new window.BrainViewer({
        canvas: $("scene"), host: $("stage"), labelLayer: $("labels"), data: window.BRAIN_DATA, content: C,
        onPick: onPick, onHover: onHover, onInteract: function () { tip.hidden = true; }
      });
      $("load").hidden = true;
    } catch (err) {
      $("load").textContent = "The 3D model could not start (" + err.message + ") You can still read about every part using the lists.";
      if (window.console) console.error(err);
    }
    renderTree(); renderSystems(); renderDrugs(); renderQuizSetup();
    applyTheme();
    saved = saved || {};
    if (saved.map) setMap(saved.map, true);
    if (saved.view) setView(saved.view, true);
    if (saved.expand) { state.expand = saved.expand; $("expand").value = saved.expand; $("expand-out").textContent = saved.expand + "%"; }
    if (saved.labels) { state.labels = true; $("btn-labels").setAttribute("aria-pressed", "true"); }
    var first = readHash() || saved.selection || null;
    push();
    if (first) select(first, "hash"); else { renderInfo(); renderLegend(); }
    if (viewer && first) viewer._snapCamera();
    window.brainApp = { select: select, state: state, viewer: viewer, setMap: setMap, setView: setView, setExpand: setExpand, setLabels: setLabels, startQuiz: startQuiz };
  }

  // Keep the current view when the hosting page hot-reloads (claude.ai artifacts).
  var hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(function () { return { map: state.map, view: state.view, expand: state.expand, labels: state.labels, selection: quiz.active ? null : state.selection }; });
  if (hot && hot.ready) hot.ready(start); else start(hot && hot.data);
})();
