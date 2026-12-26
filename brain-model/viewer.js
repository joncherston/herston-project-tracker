/* ============================================================================
   BRAIN MODEL - 3D VIEWER
   Draws the brain with three.js and answers "what is under the pointer?".
   It knows nothing about the page around it: app.js tells it what state to
   show (setState) and it calls back when something is picked or hovered.
   ========================================================================== */
(function () {
  "use strict";
  var THREE = window.THREE;

  var TISSUE = "#D9B5A6";
  var WALL = "#BFA79B";
  var CORE = new THREE.Vector3(0, 2, 14);      // rough centre of the deep structures
  var CENTRE = new THREE.Vector3(0, 3, 17);    // what the camera orbits
  var FIT_RADIUS = 108;
  var BRAINSTEM = { midbrain: 1, pons: 1, medulla: 1 };
  var HIDDEN_GYRI = { insula: 1, transversetemporal: 1 };
  var MEDIAL_LINES = { "parieto-occipital-sulcus": 1, "cingulate-sulcus": 1, "calcarine-sulcus": 1 };

  function hex(c) { return new THREE.Color(c); }
  function mni(p, sign) { return new THREE.Vector3(p[0] * (sign || 1), p[2], -p[1]); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* ------------------------------------------------------------ shaders */
  var GHOST_VERT = [
    "#include <clipping_planes_pars_vertex>",
    "varying vec3 vN; varying vec3 vV;",
    "void main(){",
    "  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);",
    "  vN = normalize(normalMatrix * normal);",
    "  vV = normalize(-mvPosition.xyz);",
    "  gl_Position = projectionMatrix * mvPosition;",
    "  #include <clipping_planes_vertex>",
    "}"].join("\n");
  var GHOST_FRAG = [
    "#include <clipping_planes_pars_fragment>",
    "uniform vec3 uColor; uniform float uOpacity; uniform float uFloor;",
    "varying vec3 vN; varying vec3 vV;",
    "void main(){",
    "  #include <clipping_planes_fragment>",
    "  float f = 1.0 - abs(dot(normalize(vN), normalize(vV)));",
    "  float a = uOpacity * (uFloor + (1.0 - uFloor) * f * f);",
    "  gl_FragColor = vec4(uColor, a);",
    "  #include <colorspace_fragment>",
    "}"].join("\n");

  var FLOW_VERT = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }";
  var FLOW_FRAG = [
    "uniform vec3 uColor; uniform float uTime; uniform float uLen; uniform float uDash;",
    "varying vec2 vUv;",
    "void main(){",
    "  float s = vUv.x * uLen;",
    "  float t = fract((s - uTime * 20.0) / 11.0);",
    "  float pulse = smoothstep(0.0, 0.14, t) * (1.0 - smoothstep(0.5, 0.66, t));",
    "  if (uDash > 0.5 && pulse < 0.45) discard;",
    "  float round = 0.72 + 0.28 * sin(vUv.y * 6.2831853);",
    "  gl_FragColor = vec4(uColor * (0.5 + 0.8 * pulse) * round, 1.0);",
    "  #include <colorspace_fragment>",
    "}"].join("\n");

  /* ============================================================ viewer */
  function BrainViewer(opts) {
    var self = this;
    this.opts = opts;
    this.content = opts.content;
    this.E = opts.content.entities;
    this.host = opts.host;
    this.labelLayer = opts.labelLayer;
    this.reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    this.state = { map: "whole", view: "solid", expand: 0, selection: null, hover: null, isolate: false, labels: false, hideNames: false };
    this.theme = { ghost: hex("#BFD4F2"), ghostOpacity: 0.5 };

    var canvas = this.canvas = opts.canvas;
    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
    } catch (e) {
      throw new Error("WebGL is not available in this browser.");
    }
    this.renderer = renderer;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.localClippingEnabled = true;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(30, 1, 5, 3000);
    this.hemiLight = new THREE.HemisphereLight(0xffffff, 0x8088a0, 1.55);
    this.scene.add(this.hemiLight);
    this.keyLight = new THREE.DirectionalLight(0xffffff, 2.5);
    this.fillLight = new THREE.DirectionalLight(0xdfe8ff, 0.7);
    this.scene.add(this.keyLight, this.fillLight);
    this.root = new THREE.Group();
    this.scene.add(this.root);
    this.overlay = new THREE.Group();   // sulcus lines, pathways, markers
    this.scene.add(this.overlay);

    this.cam = { theta: -1.95, phi: 1.3, radius: 420, target: CENTRE.clone() };
    this.camGoal = { theta: -1.95, phi: 1.3, radius: 420, target: CENTRE.clone() };
    this.fitDist = 420;

    this.pieces = [];
    this.pieceByKey = {};
    this.meshes = [];
    this.raycaster = new THREE.Raycaster();
    this.clock = performance.now();
    this.time = 0;
    this.dirty = true;
    this.labelEls = {};
    this.labelList = [];
    this.lastOcclusion = 0;
    this.pathObjs = [];
    this.lineObjs = {};

    this._decode(opts.data);
    this._buildCortex();
    this._buildDeep();
    this._indexEntities();
    this._buildLines();
    this._bindPointer();

    if (window.ResizeObserver) {
      new ResizeObserver(function () { self.resize(); }).observe(this.host);
    } else {
      window.addEventListener("resize", function () { self.resize(); });
    }
    this.resize();
    this._apply(true);
    this._loop = this._loop.bind(this);
    requestAnimationFrame(this._loop);
  }

  var P = BrainViewer.prototype;

  /* ---------------------------------------------------------- data */
  P._decode = function (data) {
    var b = atob(data.b64), n = b.length, u8 = new Uint8Array(n);
    for (var i = 0; i < n; i++) u8[i] = b.charCodeAt(i);
    this.bin = u8.buffer;
    this.meta = data.meta;
    data.b64 = null; // free the big string
  };
  P._pos = function (ref) {
    var u = new Uint16Array(this.bin, ref[0], ref[1]), f = new Float32Array(u.length), q = this.meta.qrange, k = 2 * q / 65535;
    for (var i = 0; i < u.length; i++) f[i] = u[i] * k - q;
    return f;
  };

  P._solidMaterial = function (vertexColors, folia) {
    var m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.56, metalness: 0.0, vertexColors: !!vertexColors });
    m.userData.cap = { value: new THREE.Color(0xffffff) };
    m.onBeforeCompile = function (shader) {
      shader.uniforms.uCap = m.userData.cap;
      shader.fragmentShader = "uniform vec3 uCap;\n" + shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        "#include <opaque_fragment>\n if (!gl_FrontFacing) gl_FragColor.rgb = uCap;");
      if (folia) {
        shader.vertexShader = "varying vec3 vObj;\n" + shader.vertexShader.replace(
          "#include <begin_vertex>", "#include <begin_vertex>\n vObj = position;");
        shader.fragmentShader = "varying vec3 vObj;\n" + shader.fragmentShader.replace(
          "#include <color_fragment>",
          ["#include <color_fragment>",
           " { vec2 q = vec2(vObj.z - 44.0, vObj.y + 30.0);",
           "   float ang = atan(q.y, q.x);",
           "   float s = sin(ang * 64.0 + sin(vObj.x * 0.11) * 1.4 + length(q) * 0.06);",
           "   float groove = smoothstep(0.5, 0.97, s);",
           "   diffuseColor.rgb *= 1.0 - 0.36 * groove; }"].join("\n"));
      }
    };
    m.customProgramCacheKey = function () { return folia ? "folia" : "plain"; };
    return m;
  };
  P._ghostMaterial = function () {
    return new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color(0xffffff) }, uOpacity: { value: 0.5 }, uFloor: { value: 0.08 } },
      vertexShader: GHOST_VERT, fragmentShader: GHOST_FRAG,
      transparent: true, depthWrite: false, side: THREE.FrontSide, clipping: true
    });
  };

  P._addPiece = function (p) {
    p.offset = new THREE.Vector3();
    p.target = new THREE.Vector3();
    p.state = "solid";
    p.plane = new THREE.Plane(new THREE.Vector3(1, 0, 0), 0);
    p.ghostMat = this._ghostMaterial();
    p.mesh.userData.piece = p;
    p.baseColor = new THREE.Color();
    this.pieces.push(p);
    this.pieceByKey[p.key] = p;
    this.meshes.push(p.mesh);
    this.root.add(p.mesh);
  };

  P._buildCortex = function () {
    var self = this, E = this.E;
    this.hemis = {};
    // which lobe and which gyrus entry owns each atlas region
    var lobeOf = {}, gyrusOf = {};
    Object.keys(E).forEach(function (id) {
      var e = E[id], c = e.pieces && e.pieces.cortex;
      if (!c || c === "*" || e.pieces.hemi) return;
      if (e.kind === "lobe") c.forEach(function (n) { lobeOf[n] = id; });
      if (e.kind === "gyrus" || (e.kind === "lobe" && c.length === 1)) gyrusOf[c[0]] = id;
    });
    this.lobeOf = lobeOf; this.gyrusOf = gyrusOf;

    ["lh", "rh"].forEach(function (h) {
      var H = self.meta.cortex[h];
      var pos = self._pos(H.pos);
      var index = new Uint16Array(self.bin, H.index[0], H.index[1]);
      var posAttr = new THREE.BufferAttribute(pos, 3);
      var colAttr = new THREE.BufferAttribute(new Float32Array(pos.length), 3);
      var whole = new THREE.BufferGeometry();
      whole.setAttribute("position", posAttr);
      whole.setIndex(new THREE.BufferAttribute(index, 1));
      whole.computeVertexNormals();
      var norAttr = whole.getAttribute("normal");
      var hemi = self.hemis[h] = {
        key: h, sign: h === "lh" ? -1 : 1, pos: pos, nor: norAttr.array,
        shade: new Uint8Array(self.bin, H.shade[0], H.shade[1]),
        net: new Uint8Array(self.bin, H.net[0], H.net[1]),
        colAttr: colAttr, centre: new THREE.Vector3().fromArray(H.centre), pieces: [], lines: H.lines
      };
      H.regions.forEach(function (R) {
        var sub = index.subarray(R.start, R.start + R.count);
        var geo = new THREE.BufferGeometry();
        geo.setAttribute("position", posAttr);
        geo.setAttribute("normal", norAttr);
        geo.setAttribute("color", colAttr);
        geo.setIndex(new THREE.BufferAttribute(sub, 1));
        var c = new THREE.Vector3().fromArray(R.centroid);
        geo.boundingSphere = new THREE.Sphere(c.clone(), R.radius + 0.5);
        var mat = self._solidMaterial(true, false);
        var mesh = new THREE.Mesh(geo, mat);
        // normal at the label anchor
        var a = new THREE.Vector3().fromArray(R.anchor), best = 1e9, bi = sub[0];
        for (var i = 0; i < sub.length; i += 2) {
          var v = sub[i], dx = pos[3 * v] - a.x, dy = pos[3 * v + 1] - a.y, dz = pos[3 * v + 2] - a.z, d = dx * dx + dy * dy + dz * dz;
          if (d < best) { best = d; bi = v; }
        }
        var nrm = new THREE.Vector3(norAttr.array[3 * bi], norAttr.array[3 * bi + 1], norAttr.array[3 * bi + 2]);
        var wall = R.name === "medialwall";
        var p = {
          key: h + ":" + R.name, type: "cortex", hemi: h, side: h === "lh" ? "L" : "R", name: R.name, wall: wall,
          mesh: mesh, solidMat: mat, centroid: c, anchor: a, normal: nrm, weight: R.nverts, radius: R.radius,
          lobe: lobeOf[R.name] || null, gyrus: gyrusOf[R.name] || null, index: sub,
          medial: !wall && (HIDDEN_GYRI[R.name] || nrm.x * (h === "lh" ? -1 : 1) < -0.35)
        };
        hemi.pieces.push(p);
        self._addPiece(p);
      });
      // lobe centres, for the exploded view
      var sums = {};
      hemi.pieces.forEach(function (p) {
        if (!p.lobe) return;
        var s = sums[p.lobe] || (sums[p.lobe] = { v: new THREE.Vector3(), w: 0 });
        s.v.addScaledVector(p.centroid, p.weight); s.w += p.weight;
      });
      hemi.pieces.forEach(function (p) {
        p.lobeDir = new THREE.Vector3(); p.gyrusDir = new THREE.Vector3();
        if (!p.lobe) return;
        var lc = sums[p.lobe].v.clone().multiplyScalar(1 / sums[p.lobe].w);
        var d = lc.clone().sub(hemi.centre);
        if (d.x * hemi.sign < 0) d.x = 0;              // never push a lobe into the other hemisphere
        if (p.lobe === "limbic-lobe") d.set(0, 0.5, 0);
        if (p.lobe === "insula") d.set(hemi.sign * 0.35, 0, 0);
        p.lobeDir.copy(d.lengthSq() > 1 ? d.normalize() : d);
        var g = p.centroid.clone().sub(lc);
        if (g.x * hemi.sign < 0) g.x *= 0.3;
        p.gyrusDir.copy(g.lengthSq() > 1e-6 ? g.normalize() : g);
      });
    });
  };

  P._buildDeep = function () {
    var self = this;
    this.meta.deep.forEach(function (d) {
      var geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(self._pos(d.pos), 3));
      geo.setIndex(new THREE.BufferAttribute(new Uint16Array(self.bin, d.index[0], d.index[1]), 1));
      geo.computeVertexNormals();
      geo.computeBoundingSphere();
      var mat = self._solidMaterial(false, d.id === "cerebellum");
      var mesh = new THREE.Mesh(geo, mat);
      var mn = new THREE.Vector3().fromArray(d.min), mx = new THREE.Vector3().fromArray(d.max);
      var half = mx.clone().sub(mn).multiplyScalar(0.5);
      self._addPiece({
        key: d.id + ":" + d.side, type: "deep", id: d.id, side: d.side, mesh: mesh, solidMat: mat,
        centroid: new THREE.Vector3().fromArray(d.centroid), schematic: d.schematic,
        radius: Math.min(half.x, half.y, half.z), size: half.length(), entity: d.id
      });
    });
  };

  /* Resolve every content entry to the set of meshes it lights up. */
  P._indexEntities = function () {
    var self = this, E = this.E, C = this.content;
    this.keysOf = {};
    function entityKeys(id) {
      if (self.keysOf[id]) return self.keysOf[id];
      var e = E[id], out = [];
      if (!e || !e.pieces) return (self.keysOf[id] = out);
      var pc = e.pieces;
      if (pc.cortex) {
        (pc.hemi ? [pc.hemi] : ["lh", "rh"]).forEach(function (h) {
          self.hemis[h].pieces.forEach(function (p) {
            if (pc.cortex === "*" || pc.cortex.indexOf(p.name) >= 0) out.push(p.key);
          });
        });
      }
      if (pc.deep) {
        self.pieces.forEach(function (p) {
          if (p.type === "deep" && (pc.deep === "*" || pc.deep.indexOf(p.id) >= 0)) out.push(p.key);
        });
      }
      return (self.keysOf[id] = out);
    }
    Object.keys(E).forEach(entityKeys);
    this.entityKeys = entityKeys;

    // deep pieces: depth, containers and what they travel with when exploded
    this.pieces.forEach(function (p) {
      if (p.type !== "deep") return;
      var e = E[p.id] || {};
      p.depth = e.depth || "deep";
      p.inside = e.inside || [];
      p.follow = p.inside[0] || (BRAINSTEM[e.parent] ? e.parent : null);
    });
    // entity -> is it hidden from the outside?
    this.hiddenOutside = {};
    Object.keys(E).forEach(function (id) {
      var keys = self.keysOf[id]; if (!keys.length) return;
      var w = 0, hid = 0, deep = false, surfaceOnly = true, deepOnly = true;
      keys.forEach(function (k) {
        var p = self.pieceByKey[k];
        if (p.type === "deep") { deep = true; if (p.depth !== "surface") surfaceOnly = false; if (p.depth !== "deep") deepOnly = false; }
        else if (!p.wall) { w += p.weight; if (p.medial) hid += p.weight; deepOnly = false; }
      });
      self.hiddenOutside[id] = { solid: (deep && !surfaceOnly) || (w > 0 && hid / w > 0.6), cut: deep && deepOnly };
    });
    // systems and drugs
    Object.keys(C.systems).forEach(function (id) {
      var s = C.systems[id], keys = [], colors = {};
      (s.members || []).forEach(function (m) {
        entityKeys(m.id).forEach(function (k) {
          var p = self.pieceByKey[k];
          if (s.side && p.side !== s.side && p.side !== "M") return;
          if (keys.indexOf(k) < 0) keys.push(k);
        });
      });
      self.keysOf["system:" + id] = keys;
    });
    Object.keys(C.drugs).forEach(function (id) {
      var keys = [];
      C.drugs[id].sites.forEach(function (m) { entityKeys(m.id).forEach(function (k) { if (keys.indexOf(k) < 0) keys.push(k); }); });
      self.keysOf["drug:" + id] = keys;
    });
  };

  /* --------------------------------------------------- colours */
  P.gyrusColor = function (name) {
    var lobe = this.lobeOf[name]; if (!lobe) return hex(WALL);
    var list = this.E[lobe].pieces.cortex, i = list.indexOf(name), n = list.length;
    var c = hex(this.E[lobe].color), hsl = {}; c.getHSL(hsl);
    var t = n > 1 ? i / (n - 1) : 0.5;
    var zig = (i % 2 ? 1 : -1);
    c.setHSL((hsl.h + (t - 0.5) * 0.085 + 1) % 1, clamp(hsl.s * (0.82 + 0.3 * ((i * 7) % 5) / 4), 0, 1), clamp(hsl.l + zig * 0.085 + (t - 0.5) * 0.1, 0.3, 0.8));
    return c;
  };
  P.entityColor = function (id) {
    var e = this.E[id]; if (!e) return hex(TISSUE);
    if (e.color) return hex(e.color);
    if (e.kind === "gyrus") return this.gyrusColor(e.pieces.cortex[0]);
    return hex(TISSUE);
  };
  P.functionOf = function (name, hemi) {
    var g = this.gyrusOf[name], e = g && this.E[g]; if (!e || !e.fn) return null;
    return typeof e.fn === "string" ? e.fn : e.fn[hemi];
  };
  P._mapColor = function (p) {
    var m = this.state.map;
    if (p.type === "deep") return this.entityColor(p.id);
    if (p.wall) return hex(WALL);
    if (m === "whole") return hex(TISSUE);
    if (m === "hemi") return hex(this.E[p.hemi === "lh" ? "left-hemisphere" : "right-hemisphere"].color);
    if (m === "lobes") return p.lobe ? hex(this.E[p.lobe].color) : hex(WALL);
    if (m === "function") { var f = this.functionOf(p.name, p.hemi); return f ? hex(this.content.functions[f].color) : hex(WALL); }
    if (m === "networks") return this.netPaint ? new THREE.Color(1, 1, 1) : hex(TISSUE);
    return this.gyrusColor(p.name);
  };

  /* Per-vertex colours: sulcal shading, times the network colour in the Networks map. */
  P._paintVertices = function () {
    var self = this, nets = this.netPaint;
    var sel = this.state.selection, selNet = 0;
    if (nets && sel && sel.type === "system" && this.content.systems[sel.id] && this.content.systems[sel.id].net) selNet = this.content.systems[sel.id].net;
    var hov = this.state.hover, hovNet = (nets && hov && hov.indexOf("system:net-") === 0) ? this.content.systems[hov.slice(7)].net : 0;
    var netCol = [hex("#8C8580")];
    for (var i = 1; i <= 7; i++) netCol[i] = hex("#888888");
    Object.keys(this.content.systems).forEach(function (id) { var s = self.content.systems[id]; if (s.net) netCol[s.net] = hex(s.color); });
    var gray = hex("#6F6A70");
    ["lh", "rh"].forEach(function (h) {
      var H = self.hemis[h], a = H.colAttr.array, n = H.shade.length;
      for (var v = 0; v < n; v++) {
        var s = Math.pow(H.shade[v] / 255, 1.7), r = s, g = s, b = s;
        if (nets) {
          var k = H.net[v], c = netCol[k];
          if (selNet && k !== selNet) { c = gray; }
          var boost = (hovNet && k === hovNet) ? 1.25 : 1;
          r = s * c.r * boost; g = s * c.g * boost; b = s * c.b * boost;
        }
        a[3 * v] = r; a[3 * v + 1] = g; a[3 * v + 2] = b;
      }
      H.colAttr.needsUpdate = true;
    });
  };

  /* ------------------------------------------------------ sulcus lines */
  P._buildLines = function () {
    var self = this;
    function make(points, id, hemi) {
      var sign = hemi === "lh" ? -1 : 1, centre = hemi ? self.hemis[hemi].centre : null;
      var pts = points.map(function (p) {
        var v = new THREE.Vector3().fromArray(p);
        // the atlas boundary runs along the bottom of the groove: lift it to the surface so it
        // does not appear to slide sideways when the brain is turned
        if (hemi && !MEDIAL_LINES[id]) v.addScaledVector(v.clone().sub(centre).normalize(), 9);
        else if (hemi) v.x -= sign * Math.max(0, Math.min(6, Math.abs(v.x) - 2));
        return v;
      });
      var curve = new THREE.CatmullRomCurve3(pts);
      var geo = new THREE.TubeGeometry(curve, pts.length * 3, 0.85, 6, false);
      var mat = new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true, opacity: 0.95 });
      var mesh = new THREE.Mesh(geo, mat);
      mesh.renderOrder = 20; mesh.visible = false;
      self.overlay.add(mesh);
      var mid = curve.getPoint(0.5);
      (self.lineObjs[id] || (self.lineObjs[id] = [])).push({ mesh: mesh, hemi: hemi, mid: mid, medial: !!MEDIAL_LINES[id] });
    }
    ["lh", "rh"].forEach(function (h) {
      var L = self.meta.cortex[h].lines;
      Object.keys(L).forEach(function (id) { make(L[id], id, h); });
    });
    Object.keys(this.meta.lines).forEach(function (id) { make(self.meta.lines[id], id, null); });
  };

  /* ============================================================ state */
  P.setState = function (patch) {
    var s = this.state, changed = false, k;
    for (k in patch) if (patch[k] !== s[k]) { s[k] = patch[k]; changed = true; }
    if (changed) this._apply(false);
  };
  P.setTheme = function (t) {
    this.theme.ghost = hex(t.ghost); this.theme.ghostOpacity = t.ghostOpacity;
    this.theme.line = hex(t.line);
    this._apply(false);
  };

  P._selectionInfo = function () {
    var sel = this.state.selection, E = this.E, C = this.content, self = this;
    if (!sel) return null;
    var info = { keys: {}, colors: {}, containers: {}, xray: false, line: null, net: 0, any: false, noDim: false };
    function addEntity(id, color) {
      (self.keysOf[id] || []).forEach(function (k) { info.keys[k] = true; info.any = true; if (color) info.colors[k] = color; });
      var e = E[id];
      if (e && e.inside) e.inside.forEach(function (c) { info.containers[c] = true; });
    }
    if (sel.type === "structure") {
      var e = E[sel.id]; if (!e) return null;
      if (e.pieces && e.pieces.line) { info.line = e.pieces.line; info.noDim = true; return info; }
      addEntity(sel.id, e.color || e.kind === "gyrus" ? this.entityColor(sel.id) : null);
      if (sel.id === "brain") { info.noDim = true; info.keys = {}; info.any = false; return info; }
      var hid = this.hiddenOutside[sel.id] || {};
      var v = this.state.view;
      info.xray = (v === "solid" && hid.solid) || (v === "cut" && hid.cut) || (v === "glass" && false);
      if (v === "glass" || v === "deep") info.xray = false;
      // groups of deep structures: colour each member its own colour
      if (e.kind === "group" || e.kind === "division") { for (var k in info.colors) delete info.colors[k]; }
    } else if (sel.type === "system") {
      var s = C.systems[sel.id]; if (!s) return null;
      if (s.net) { info.net = s.net; info.noDim = true; return info; }
      (s.members || []).forEach(function (m) {
        var me = E[m.id];
        (self.keysOf[m.id] || []).forEach(function (k) {
          var p = self.pieceByKey[k];
          if (s.side && p.side !== s.side && p.side !== "M") return;
          info.keys[k] = true; info.any = true;
          if (p.type === "cortex") info.colors[k] = self.entityColor(m.id);
        });
        if (me && me.inside) me.inside.forEach(function (c) { info.containers[c] = true; });
      });
      info.xray = true;
    } else if (sel.type === "drug") {
      var d = C.drugs[sel.id]; if (!d) return null;
      d.sites.forEach(function (m) {
        var me = E[m.id];
        (self.keysOf[m.id] || []).forEach(function (k) {
          info.keys[k] = true; info.any = true;
          if (self.pieceByKey[k].type === "cortex") info.colors[k] = self.entityColor(m.id);
        });
        if (me && me.inside) me.inside.forEach(function (c) { info.containers[c] = true; });
      });
      info.xray = true;
    }
    return info;
  };

  P._hoverKeys = function () {
    var h = this.state.hover, out = {};
    if (!h || h.indexOf("system:") === 0) return out;
    (this.keysOf[h] || []).forEach(function (k) { out[k] = true; });
    return out;
  };

  /* Work out, for every mesh, whether it is solid, dimmed, glass or hidden,
     what colour it is and where it sits in the exploded view. */
  P._apply = function (instant) {
    var self = this, st = this.state, info = this._selectionInfo();
    var hov = this._hoverKeys();
    var pathMode = !!(st.selection && (st.selection.type === "system" || st.selection.type === "drug") && !(info && info.net));
    var e = pathMode ? 0 : st.expand;
    var lvl = st.map;
    // network colours give way to the highlight when a structure, circuit or drug is selected
    this.netPaint = st.map === "networks" && (!info || !!info.net || !!info.line);
    var paintKey = this.netPaint + "|" + (info && info.net || 0) + "|" + ((st.hover && st.hover.indexOf("system:net-") === 0) ? this.content.systems[st.hover.slice(7)].net : 0);
    if (paintKey !== this._paintKey) { this._paintKey = paintKey; this._paintVertices(); }

    var deepSpread = (st.view === "glass" || st.view === "deep" || lvl === "lobes" || lvl === "gyri" || lvl === "function" || lvl === "networks") ? e
      : (lvl === "hemi" ? 0.3 * e : 0.55 * e);
    var divSpread = lvl === "hemi" ? 0.25 * e : e;
    this.zoomGoal = 1 + e * (st.view === "deep" ? 0.3 : lvl === "whole" ? 0.22 : lvl === "hemi" ? 0.3 : lvl === "lobes" ? 0.55 : 0.72);
    var gray = hex("#77757C");

    this.pieces.forEach(function (p) {
      /* ---- visibility ---- */
      var state;
      var selected = info && info.keys[p.key];
      var base = "solid";
      if (p.type === "cortex" && st.view === "glass") base = "ghost";
      if (p.type === "cortex" && st.view === "deep") base = "hidden";
      if (st.view === "cut" && p.side === "L") base = "hidden";
      if (!info || info.noDim) state = base;
      else if (selected) state = (st.view === "cut" && p.side === "L") ? "hidden" : "solid";
      else if (base === "hidden") state = "hidden";
      else if (st.isolate && info.any) state = "hidden";
      else if (info.xray) state = "ghost";
      else state = base === "ghost" ? "ghost" : "dim";
      if (info && !selected && p.type === "deep" && info.containers[p.id] && state !== "hidden") state = "ghost";
      // in a circuit, cortical members become tinted glass so the arrows and deep parts show through
      var tint = pathMode && selected && p.type === "cortex" && state === "solid";
      if (tint) state = "ghost";
      p.state = state;
      p.selected = !!selected;

      /* ---- colour ---- */
      var col = (selected && info.colors[p.key]) ? info.colors[p.key].clone() : self._mapColor(p);
      p.baseColor.copy(col);
      var mesh = p.mesh;
      mesh.visible = state !== "hidden";
      var isHover = !!hov[p.key];
      if (state === "ghost") {
        mesh.material = p.ghostMat;
        var u = p.ghostMat.uniforms;
        if (tint) {
          u.uColor.value.copy(col);
          u.uOpacity.value = isHover ? 1 : 0.9;
          u.uFloor.value = isHover ? 0.5 : 0.34;
        } else if (p.type === "cortex") {
          u.uColor.value.copy(self.theme.ghost);
          u.uOpacity.value = self.theme.ghostOpacity * (info && info.xray ? 0.62 : 1) * (isHover ? 1.9 : 1);
          u.uFloor.value = isHover ? 0.16 : 0.05;
        } else {
          u.uColor.value.copy(col).lerp(self.theme.ghost, 0.25);
          u.uOpacity.value = isHover ? 0.95 : 0.42;
          u.uFloor.value = isHover ? 0.3 : 0.07;
        }
        mesh.renderOrder = p.type === "cortex" ? 6 : 4;
      } else if (state !== "hidden") {
        mesh.material = p.solidMat;
        var m = p.solidMat;
        if (state === "dim") col.lerp(gray, 0.72).multiplyScalar(0.8);
        m.color.copy(col);
        var em = selected ? 0.16 : 0;
        if (isHover) em += 0.2;
        m.emissive.copy(p.baseColor).multiplyScalar(em);
        m.userData.cap.value.copy(p.baseColor).lerp(hex("#F4E9DD"), 0.45).multiplyScalar(state === "dim" ? 0.6 : 0.92);
        mesh.renderOrder = 0;
      }

      /* ---- clipping at the midline for the cut view ---- */
      var clip = st.view === "cut" && p.side === "M";
      var want = clip ? 1 : 0;
      if (p.clipOn !== want) {
        p.clipOn = want;
        var planes = clip ? [p.plane] : null;
        p.solidMat.clippingPlanes = planes; p.solidMat.side = clip ? THREE.DoubleSide : THREE.FrontSide; p.solidMat.needsUpdate = true;
        p.ghostMat.clippingPlanes = planes; p.ghostMat.needsUpdate = true;
      }

      /* ---- exploded position ---- */
      var t = p.target.set(0, 0, 0);
      if (p.type === "cortex") {
        var sgn = p.hemi === "lh" ? -1 : 1;
        if (lvl === "whole") t.set(sgn * 24 * e, 20 * e, -6 * e);
        else if (lvl === "hemi") t.set(sgn * 52 * e, 0, 0);
        else {
          t.set(sgn * 34 * e, 0, 0).addScaledVector(p.lobeDir, 34 * e);
          if (lvl !== "lobes") t.addScaledVector(p.gyrusDir, 17 * e);
          if (p.wall) t.set(sgn * 34 * e, 0, 0);
        }
      }
    });
    // deep pieces second, so "follow" can read its container's target
    function deepTarget(p) {
      var t = p.target.set(0, 0, 0), sx = p.side === "L" ? -1 : p.side === "R" ? 1 : 0;
      if (p.id === "cerebellum") return t.set(sx * 9 * divSpread, -16 * divSpread, 36 * divSpread);
      if (p.id === "midbrain") return t.set(0, -14 * divSpread, 5 * divSpread);
      if (p.id === "pons") return t.set(0, -30 * divSpread, 7 * divSpread);
      if (p.id === "medulla") return t.set(0, -48 * divSpread, 12 * divSpread);
      if (p.follow) {
        var c = self.pieceByKey[p.follow + ":M"];
        if (c) { deepTarget(c); t.copy(c.target).addScaledVector(p.centroid.clone().sub(c.centroid), 0.5 * deepSpread); }
        return t;
      }
      t.copy(p.centroid).sub(CORE).multiplyScalar(0.95 * deepSpread);
      t.x += sx * 12 * deepSpread;
      return t;
    }
    this.pieces.forEach(function (p) { if (p.type === "deep") deepTarget(p); });
    if (instant || this.reducedMotion) this.pieces.forEach(function (p) { p.offset.copy(p.target); p.mesh.position.copy(p.offset); p.plane.constant = -p.offset.x; });

    /* ---- sulcus lines ---- */
    var showLines = {};
    if (info && info.line) showLines[info.line] = 1;
    if (st.labels && st.map === "lobes" && !st.selection && !st.hideNames) {
      if (st.view === "cut") { showLines["parieto-occipital-sulcus"] = 1; showLines["cingulate-sulcus"] = 1; showLines["calcarine-sulcus"] = 1; }
      else { showLines["central-sulcus"] = 1; showLines["lateral-sulcus"] = 1; }
    }
    if (st.hover && this.E[st.hover] && this.E[st.hover].pieces && this.E[st.hover].pieces.line) showLines[this.E[st.hover].pieces.line] = 1;
    this.activeLines = showLines;

    this._buildPaths();
    this._collectLabels();
    this.dirty = true;
  };

  /* ---------------------------------------------- pathways and markers */
  P._clearPaths = function () {
    var self = this;
    this.pathObjs.forEach(function (o) { self.overlay.remove(o.obj); if (o.obj.geometry) o.obj.geometry.dispose(); });
    this.pathObjs = [];
    this.pathLabels = [];
    this.markerLabels = [];
  };
  P._anchor = function (spec, side, markers) {
    var sign = side === "L" ? -1 : 1;
    if (Array.isArray(spec)) return { pos: mni(spec, sign), r: 0 };
    var opp = false;
    if (spec.slice(-4) === ":opp") { opp = true; spec = spec.slice(0, -4); }
    var sd = opp ? (side === "L" ? "R" : "L") : side;
    if (spec.indexOf("ext:") === 0) {
      var m = markers[spec.slice(4)]; if (!m) return null;
      return { pos: mni(m.pos, m.paired ? (sd === "L" ? -1 : 1) : 1), r: 4 };
    }
    if (spec.indexOf("ctx:") === 0) {
      var p = this.pieceByKey[(sd === "L" ? "lh" : "rh") + ":" + spec.slice(4)];
      return p ? { pos: p.anchor.clone().addScaledVector(p.normal, -1.5), r: 0 } : null;
    }
    var d = this.pieceByKey[spec + ":" + sd] || this.pieceByKey[spec + ":M"] || this.pieceByKey[spec + ":R"];
    return d ? { pos: d.centroid.clone(), r: d.radius * 0.8 } : null;
  };
  P._buildPaths = function () {
    var self = this, sel = this.state.selection, C = this.content;
    var key = sel && (sel.type === "system" || sel.type === "drug") ? sel.type + ":" + sel.id + "|" + this.state.view : "";
    if (key === this._pathKey) return;
    this._pathKey = key;
    this._clearPaths();
    if (!key) return;
    var systems = sel.type === "system" ? [C.systems[sel.id]] : (C.drugs[sel.id].paths || []).map(function (id) { return C.systems[id]; });
    var cut = this.state.view === "cut";
    systems.forEach(function (sys) {
      if (!sys || !sys.paths) return;
      var markers = {};
      (sys.markers || []).forEach(function (m) { markers[m.id] = m; });
      if (sel.type === "system") (sys.markers || []).forEach(function (m) { self._addMarker(m, cut); });
      sys.paths.forEach(function (path) {
        var sides = path.side ? [path.side] : (sys.side ? [sys.side] : ["L", "R"]);
        sides.forEach(function (side, si) {
          if (cut && side === "L") return;
          var a = self._anchor(path.from, side === "M" ? "R" : side, markers), b = self._anchor(path.to, side === "M" ? "R" : side, markers);
          if (!a || !b) return;
          var pts = [a.pos];
          (path.via || []).forEach(function (v) { pts.push(mni(v, side === "L" ? -1 : 1)); });
          if (!path.via) {
            var mid = a.pos.clone().add(b.pos).multiplyScalar(0.5), out = mid.clone().sub(CORE);
            var len = a.pos.distanceTo(b.pos);
            if (out.lengthSq() > 1) mid.addScaledVector(out.normalize(), len * 0.12);
            pts.push(mid);
          }
          pts.push(b.pos);
          var curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");
          // trim the ends that are buried inside the structures they join
          var N = 64, sm = curve.getSpacedPoints(N), i0 = 0, i1 = N;
          while (i0 < N - 4 && sm[i0].distanceTo(a.pos) < a.r) i0++;
          while (i1 > i0 + 4 && sm[i1].distanceTo(b.pos) < b.r) i1--;
          var cut2 = new THREE.CatmullRomCurve3(sm.slice(i0, i1 + 1));
          var L = cut2.getLength();
          if (L < 3) return;
          var mat = new THREE.ShaderMaterial({
            uniforms: { uColor: { value: hex(path.color || sys.color) }, uTime: { value: 0 }, uLen: { value: L }, uDash: { value: path.dashed ? 1 : 0 } },
            vertexShader: FLOW_VERT, fragmentShader: FLOW_FRAG
          });
          var tube = new THREE.Mesh(new THREE.TubeGeometry(cut2, Math.max(16, Math.round(L / 1.5)), path.dashed ? 0.75 : 1.0, 8, false), mat);
          tube.renderOrder = 2;
          self.overlay.add(tube);
          self.pathObjs.push({ obj: tube, mat: mat });
          var end = cut2.getPoint(1), tan = cut2.getTangent(1);
          var cone = new THREE.Mesh(new THREE.ConeGeometry(2.3, 5.2, 12), new THREE.MeshBasicMaterial({ color: hex(path.color || sys.color) }));
          cone.position.copy(end).addScaledVector(tan, 1.2);
          cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan);
          self.overlay.add(cone);
          self.pathObjs.push({ obj: cone });
          if (path.label && sel.type === "system" && (si === 0 || cut)) {
            self.pathLabels.push({ id: "path:" + self.pathLabels.length, text: path.label, pos: cut2.getPoint(0.5), color: path.color || sys.color });
          }
        });
      });
    });
  };
  P._addMarker = function (m, cut) {
    var self = this, sides = m.paired ? (cut ? [1] : [-1, 1]) : [1];
    sides.forEach(function (sign, i) {
      var g = new THREE.Group(), pos = mni(m.pos, sign);
      function add(geo, color, x, y, z, sx, sy, sz) {
        var mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: hex(color), roughness: 0.5 }));
        mesh.position.set(x || 0, y || 0, z || 0); mesh.scale.set(sx || 1, sy || 1, sz || 1); g.add(mesh);
      }
      if (m.shape === "eye") {
        add(new THREE.SphereGeometry(11, 24, 16), "#F3F1EA");
        add(new THREE.SphereGeometry(5.2, 16, 12), "#4B7FB5", 0, 0, -7.2, 1, 1, 0.75);
        add(new THREE.SphereGeometry(2.4, 12, 8), "#15171C", 0, 0, -10.6, 1, 1, 0.5);
      } else if (m.shape === "ear") {
        add(new THREE.TorusGeometry(3.6, 1.6, 8, 20), "#3FA7A0");
        add(new THREE.TorusGeometry(1.7, 1.3, 8, 16), "#3FA7A0", 0.6, 0.4, 1.6);
      } else if (m.shape === "adrenal") {
        [-1, 1].forEach(function (s) {
          add(new THREE.SphereGeometry(9, 20, 14), "#9C4A44", s * 20, -9, 0, 0.85, 1.35, 0.7);
          add(new THREE.ConeGeometry(6.5, 7, 4), "#F2C94C", s * 19, 6.5, 0, 1, 1, 0.6);
        });
      } else {
        add(new THREE.SphereGeometry(3, 14, 10), "#C3E08A");
      }
      g.position.copy(pos);
      self.overlay.add(g);
      self.pathObjs.push({ obj: g });
      if (i === 0 || cut) self.markerLabels.push({ id: "marker:" + m.id, text: m.name, pos: pos.clone().add(new THREE.Vector3(0, m.shape === "adrenal" ? -24 : -9, 0)), note: m.note });
    });
  };

  /* ---------------------------------------------- what can the camera see?
     A small depth-only render of the solid parts. Labels use it to hide
     themselves when the point they mark is behind something. */
  P._depthPass = function () {
    var r = this.renderer, W = 256, H = Math.max(64, Math.round(256 * this.height / this.width));
    if (!this.depthRT || this.depthRT.height !== H) {
      if (this.depthRT) this.depthRT.dispose();
      this.depthRT = new THREE.WebGLRenderTarget(W, H);
      this.depthBuf = new Uint8Array(W * H * 4);
      this.depthMat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
      this.depthMatClip = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide,
        clippingPlanes: [new THREE.Plane(new THREE.Vector3(1, 0, 0), 0)] });
    }
    var saved = [], i, m, p;
    for (i = 0; i < this.meshes.length; i++) {
      m = this.meshes[i]; p = m.userData.piece;
      if (!m.visible) continue;
      saved.push(m, m.material);
      if (p.state === "ghost") m.visible = false;
      else m.material = p.clipOn ? this.depthMatClip : this.depthMat;
    }
    this.overlay.visible = false;
    var oldColor = r.getClearColor(new THREE.Color()), oldAlpha = r.getClearAlpha();
    r.setRenderTarget(this.depthRT);
    r.setClearColor(0xffffff, 1);
    r.clear();
    r.render(this.scene, this.camera);
    r.readRenderTargetPixels(this.depthRT, 0, 0, W, H, this.depthBuf);
    r.setRenderTarget(null);
    r.setClearColor(oldColor, oldAlpha);
    for (i = 0; i < saved.length; i += 2) { saved[i].visible = true; saved[i].material = saved[i + 1]; }
    this.overlay.visible = true;
    this.depthW = W; this.depthH = H;
  };
  /* Is this point within `slack` mm of the nearest solid surface along its line of sight? */
  P._seen = function (pos, slack) {
    var v = this._tmpV || (this._tmpV = new THREE.Vector3()), cam = this.camera, W = this.depthW, H = this.depthH, b = this.depthBuf;
    v.copy(pos).project(cam);
    if (v.x < -1 || v.x > 1 || v.y < -1 || v.y > 1 || v.z < -1 || v.z > 1) return false;
    var px = Math.min(W - 1, Math.floor((v.x * 0.5 + 0.5) * W)), py = Math.min(H - 1, Math.floor((v.y * 0.5 + 0.5) * H));
    var far = 0;
    for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
      var x = px + dx, y = py + dy; if (x < 0 || y < 0 || x >= W || y >= H) continue;
      var o = (y * W + x) * 4;
      var d = (255 / 256) * (b[o] / 4278190080 + b[o + 1] / 16711680 + b[o + 2] / 65280 + b[o + 3] / 255);
      if (d > far) far = d;
    }
    var n = cam.near, f = cam.far;
    function dist(d) { return n * f / (f - Math.min(d, 0.999999) * (f - n)); }
    return dist(v.z * 0.5 + 0.5) - dist(far) < slack;
  };

  /* ============================================================ labels */
  /* The point a label marks. For a deep structure: the spot on its surface that the
     camera sees in front of its centre (the centre of a curved structure such as the
     corpus callosum is not inside it). */
  P._labelPoint = function (p, camPos) {
    if (p.type === "cortex") return p.anchor;
    var a = p.mesh.geometry.getAttribute("position").array, c = p.centroid;
    var dx = camPos.x - p.offset.x - c.x, dy = camPos.y - p.offset.y - c.y, dz = camPos.z - p.offset.z - c.z;
    var k = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz); dx *= k; dy *= k; dz *= k;
    var best = 1e12, bi = 0, clip = !!p.clipOn;
    for (var i = 0; i < a.length; i += 3) {
      if (clip && a[i] < 0.3) continue;
      var x = a[i] - c.x, y = a[i + 1] - c.y, z = a[i + 2] - c.z, along = x * dx + y * dy + z * dz;
      var score = x * x + y * y + z * z - along * along - 2 * along;
      if (score < best) { best = score; bi = i; }
    }
    return new THREE.Vector3(a[bi], a[bi + 1], a[bi + 2]);
  };

  /* One label position per entity: the side that faces the camera. */
  P._entityAnchor = function (id, camPos) {
    var keys = this.keysOf[id] || [], self = this, best = null;
    var groups = {};
    keys.forEach(function (k) {
      var p = self.pieceByKey[k]; if (p.wall || p.state === "hidden") return;
      var g = p.type === "cortex" ? p.hemi : p.side;
      (groups[g] || (groups[g] = [])).push(p);
    });
    Object.keys(groups).forEach(function (g) {
      var list = groups[g], c = new THREE.Vector3(), w = 0;
      list.forEach(function (p) { var ww = p.weight || Math.pow(p.size, 3); c.addScaledVector(p.centroid, ww); w += ww; });
      c.multiplyScalar(1 / w);
      // the piece nearest the middle of the group, preferring one that faces the camera
      var near = list[0], nd = 1e9;
      list.forEach(function (p) {
        var d = p.centroid.distanceTo(c);
        if (p.type === "cortex") d -= 45 * p.normal.dot(camPos.clone().sub(p.anchor).sub(p.offset).normalize());
        if (d < nd) { nd = d; near = p; }
      });
      var local = self._labelPoint(near, camPos), pos = local.clone().add(near.offset);
      var score = -pos.distanceTo(camPos);
      if (near.type === "cortex") score += 60 * near.normal.dot(camPos.clone().sub(pos).normalize());
      if (!best || score > best.score) best = { pos: pos, local: local, score: score, piece: near };
    });
    return best;
  };

  P._collectLabels = function () {
    var st = this.state, E = this.E, C = this.content, self = this, list = [];
    function push(id, pri, cls, text) { if (!list.some(function (l) { return l.id === id; })) list.push({ id: id, pri: pri, cls: cls || "", text: text || (E[id] && E[id].name) }); }
    if (!st.hideNames) {
      var sel = st.selection;
      if (sel && sel.type === "structure" && E[sel.id]) {
        if (E[sel.id].pieces && E[sel.id].pieces.line) push(sel.id, 100, "is-selected");
        else if (sel.id !== "brain") push(sel.id, 100, "is-selected");
        var e = E[sel.id];
        if (e.kind === "group" || (e.kind === "lobe" && st.labels)) {
          Object.keys(E).forEach(function (cid) { if (E[cid].parent === sel.id && E[cid].kind !== "area") push(cid, 70); });
        }
      } else if (sel && sel.type === "system" && C.systems[sel.id] && !C.systems[sel.id].net) {
        C.systems[sel.id].members.forEach(function (m, i) { push(m.id, 90 - i, "is-member"); });
      } else if (sel && sel.type === "drug" && C.drugs[sel.id]) {
        C.drugs[sel.id].sites.forEach(function (m, i) { push(m.id, 90 - i, "is-member"); });
      }
      if (st.labels) {
        var m = st.map;
        if (m === "whole") { push("cerebrum", 50); push("cerebellum", 50); push("brainstem", 50); }
        if (m === "hemi") { push("left-hemisphere", 50); push("right-hemisphere", 50); }
        if (m === "lobes") Object.keys(E).forEach(function (id) { if (E[id].kind === "lobe") push(id, 50); });
        if (m === "gyri" || m === "function") Object.keys(E).forEach(function (id) { if (E[id].kind === "gyrus" || id === "insula") push(id, 30 + Math.min(19, (self.keysOf[id].length ? self.pieceByKey[self.keysOf[id][0]].weight : 0) / 160)); });
        if (m === "lobes" && !sel) {
          if (st.view === "cut") { push("parieto-occipital-sulcus", 45, "is-line"); push("cingulate-sulcus", 45, "is-line"); push("calcarine-sulcus", 45, "is-line"); }
          else if (st.view !== "deep") { push("central-sulcus", 45, "is-line"); push("lateral-sulcus", 45, "is-line"); }
        }
        Object.keys(E).forEach(function (id) {
          if (E[id].kind === "deep" || id === "cerebellum") push(id, 20 + Math.min(19, (self.pieceByKey[self.keysOf[id][0]] || { size: 0 }).size / 3));
        });
      }
    }
    this.labelList = list;
    this.lastOcclusion = 0;
  };

  P._updateLabels = function (now) {
    var self = this, cam = this.camera, st = this.state, E = this.E;
    var w = this.width, h = this.height, layer = this.labelLayer;
    var camPos = cam.position;
    var recheck = now - this.lastOcclusion > 180;
    if (recheck) { this.lastOcclusion = now; if (this.labelList.length) this._depthPass(); }
    var items = [];
    var v = new THREE.Vector3();

    function place(id, text, pos, pri, cls, color) {
      v.copy(pos).project(cam);
      if (v.z > 1 || v.z < -1) return;
      items.push({ id: id, text: text, x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h, pri: pri, cls: cls, color: color });
    }
    this.labelList.forEach(function (l) {
      var e = E[l.id]; if (!e) return;
      if (e.pieces && e.pieces.line) {
        var lines = self.lineObjs[e.pieces.line] || [], pick = null;
        lines.forEach(function (o) { if (o.mesh.visible && (!pick || o.mid.distanceTo(camPos) < pick.mid.distanceTo(camPos))) pick = o; });
        if (pick) place(l.id, l.text, pick.mid.clone().add(pick.mesh.position), l.pri, l.cls + " is-line");
        return;
      }
      var a = l.anchor;
      if (recheck) {
        a = l.anchor = self._entityAnchor(l.id, camPos);
        if (a && l.pri < 100 && !a.piece.selected) {
          var pc = a.piece;
          if (pc.state === "ghost") a = l.anchor = null;
          else if (!self._seen(a.pos, 5)) a = l.anchor = null;
        }
      }
      if (a) place(l.id, l.text, a.local.clone().add(a.piece.offset), l.pri, l.cls);
    });
    if (!st.hideNames) {
      (this.pathLabels || []).forEach(function (l) { place(l.id, l.text, l.pos, 60, "is-path", l.color); });
      (this.markerLabels || []).forEach(function (l) { place(l.id, l.text, l.pos, 95, "is-marker"); });
    }

    // greedy collision avoidance, most important first
    items.sort(function (a, b) { return b.pri - a.pri; });
    var boxes = [], used = {};
    items.forEach(function (it) {
      var tw = Math.min(260, it.text.length * 7.4 + 26), th = 24;
      var bx = { x0: it.x + 6, y0: it.y - th / 2, x1: it.x + 6 + tw, y1: it.y + th / 2 };
      var flip = bx.x1 > w - 4;
      if (flip) { bx.x0 = it.x - 6 - tw; bx.x1 = it.x - 6; }
      if (bx.x0 < 0 || bx.y0 < 0 || bx.y1 > h) return;
      for (var i = 0; i < boxes.length; i++) { var o = boxes[i]; if (bx.x0 < o.x1 && bx.x1 > o.x0 && bx.y0 < o.y1 && bx.y1 > o.y0) return; }
      boxes.push(bx);
      used[it.id] = true;
      var el = self.labelEls[it.id];
      if (!el) {
        el = self.labelEls[it.id] = document.createElement(it.id.indexOf("path:") === 0 || it.id.indexOf("marker:") === 0 ? "span" : "button");
        if (el.tagName === "BUTTON") { el.type = "button"; el.tabIndex = -1; el.addEventListener("click", function () { self.opts.onPick && self.opts.onPick({ entity: it.id.indexOf(":") < 0 ? it.id : null, fromLabel: true }); }); }
        layer.appendChild(el);
      }
      var cls = "lbl " + it.cls + (flip ? " is-flip" : "");
      if (el.className !== cls) el.className = cls;
      if (el.textContent !== it.text) el.textContent = it.text;
      el.style.transform = "translate(" + Math.round(it.x) + "px," + Math.round(it.y) + "px)";
      if (it.color) el.style.setProperty("--c", it.color);
    });
    Object.keys(this.labelEls).forEach(function (id) {
      if (!used[id]) { layer.removeChild(self.labelEls[id]); delete self.labelEls[id]; }
    });
  };

  /* ============================================================ camera */
  var VIEWS = {
    home: [-1.95, 1.3], left: [-Math.PI / 2, Math.PI / 2], right: [Math.PI / 2, Math.PI / 2],
    front: [Math.PI, Math.PI / 2], back: [0, Math.PI / 2], top: [0, 0.03], bottom: [Math.PI, Math.PI - 0.03]
  };
  P.setView = function (name, instant) {
    var v = VIEWS[name]; if (!v) return;
    this._goto(v[0], v[1], this.fitDist, CENTRE);
    if (instant) this._snapCamera();
  };
  P._goto = function (theta, phi, radius, target) {
    var g = this.camGoal;
    if (theta != null) {
      // take the short way round
      var d = theta - this.cam.theta; d = Math.atan2(Math.sin(d), Math.cos(d));
      g.theta = this.cam.theta + d;
    }
    if (phi != null) g.phi = clamp(phi, 0.03, Math.PI - 0.03);
    if (radius != null) g.radius = radius;
    if (target) g.target.copy(target);
    this.dirty = true;
  };
  P._snapCamera = function () {
    var c = this.cam, g = this.camGoal;
    c.theta = g.theta; c.phi = g.phi; c.radius = g.radius; c.target.copy(g.target);
  };
  P.zoomBy = function (f) { this.camGoal.radius = clamp(this.camGoal.radius * f, this.fitDist * 0.22, this.fitDist * 2.2); this.dirty = true; };
  P.rotateBy = function (dTheta, dPhi) { this.camGoal.theta += dTheta; this.camGoal.phi = clamp(this.camGoal.phi + dPhi, 0.03, Math.PI - 0.03); this.dirty = true; };

  /* Turn the camera so the chosen entry faces the viewer, and frame it. */
  P.focus = function (sel) {
    if (!sel) return;
    var keys = this.keysOf[sel.type === "structure" ? sel.id : sel.type + ":" + sel.id] || [], self = this;
    var pts = [], C = this.content;
    keys.forEach(function (k) { var p = self.pieceByKey[k]; if (!p.wall && !(self.state.view === "cut" && p.side === "L")) pts.push({ c: p.centroid.clone().add(p.target), r: p.type === "cortex" ? p.radius : p.size, n: p.type === "cortex" ? p.normal : null, w: p.weight || 300 }); });
    var sys = sel.type === "system" ? C.systems[sel.id] : null;
    if (sys && sys.net) { this._goto(VIEWS.home[0], VIEWS.home[1], this.fitDist, CENTRE); return; }
    if (sys && sys.markers) sys.markers.forEach(function (m) { pts.push({ c: mni(m.pos), r: 20, w: 300 }); });
    var e = this.E[sel.id];
    if (sel.type === "structure" && e && e.pieces && e.pieces.line) {
      var lo = (this.lineObjs[e.pieces.line] || [])[0];
      if (lo && !lo.medial) this._goto(lo.mid.x < -5 ? -Math.PI / 2 : lo.mid.x > 5 ? Math.PI / 2 : this.cam.theta, lo.hemi ? 1.35 : 0.5, this.fitDist, CENTRE);
      return;
    }
    if (!pts.length) return;
    var box = new THREE.Box3(), c = new THREE.Vector3(), n = new THREE.Vector3(), w = 0;
    pts.forEach(function (p) { box.expandByPoint(p.c.clone().addScalar(p.r)); box.expandByPoint(p.c.clone().addScalar(-p.r)); c.addScaledVector(p.c, p.w); w += p.w; if (p.n) n.addScaledVector(p.n, p.w); });
    c.multiplyScalar(1 / w);
    var sphere = box.getBoundingSphere(new THREE.Sphere());
    var whole = sphere.radius > 70;
    // direction: for one-sided surface regions, face them; otherwise keep the current side
    var theta = null, phi = null;
    var oneSided = keys.every(function (k) { return self.pieceByKey[k].side === self.pieceByKey[keys[0]].side; }) && self.pieceByKey[keys[0]].side !== "M";
    var bil = !oneSided;
    if (sel.type === "structure" && n.lengthSq() > 0 && !(this.hiddenOutside[sel.id] || {}).solid && this.state.view !== "cut") {
      // cortex region(s): choose the hemisphere the camera is already nearer to
      var side = oneSided ? (self.pieceByKey[keys[0]].side === "L" ? -1 : 1) : (Math.sin(this.cam.theta) < 0 ? -1 : 1);
      var cc = new THREE.Vector3(), cw = 0;
      keys.forEach(function (k) { var p = self.pieceByKey[k]; if (!p.wall && (p.hemi === "lh" ? -1 : 1) === side) { cc.addScaledVector(p.centroid, p.weight); cw += p.weight; } });
      if (cw > 0) {
        // look along the line from the middle of the hemisphere out through the region, leaning to the side
        var out = cc.multiplyScalar(1 / cw).sub(self.hemis[side < 0 ? "lh" : "rh"].centre).normalize();
        var dir = out.multiplyScalar(0.75).add(new THREE.Vector3(side * 0.6, 0.12, 0)).normalize();
        var cur = new THREE.Vector3(Math.sin(this.cam.phi) * Math.sin(this.cam.theta), Math.cos(this.cam.phi), Math.sin(this.cam.phi) * Math.cos(this.cam.theta));
        if (cur.dot(dir) < 0.6) { theta = Math.atan2(dir.x, dir.z); phi = clamp(Math.acos(dir.y), 0.55, 1.75); }
      }
    }
    if (sys && sys.markers && sys.markers.some(function (m) { return m.shape === "adrenal"; })) { theta = -1.3; phi = 1.45; }
    var target = whole ? CENTRE.clone() : CENTRE.clone().lerp(sphere.center, 0.55);
    if (sys && sys.markers) target = sphere.center.clone();
    var radius = whole && !(sys && sys.markers) ? this.fitDist : clamp(this.fitDist * Math.max(0.5, (sphere.radius + 38) / FIT_RADIUS), this.fitDist * 0.45, this.fitDist * 1.5);
    if (bil && !whole && !(sys && sys.markers)) radius = Math.max(radius, this.fitDist * 0.72);
    this._goto(theta, phi, radius, target);
  };

  P.resize = function () {
    var w = this.host.clientWidth || 300, h = this.host.clientHeight || 300;
    this.width = w; this.height = h;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    var vf = this.camera.fov * Math.PI / 180, hf = 2 * Math.atan(Math.tan(vf / 2) * this.camera.aspect);
    var old = this.fitDist;
    // on a narrow screen the toolbars cover the top and bottom of the stage: fit between them
    var pad = 0;
    if (w < 620) {
      var tt = this.host.querySelector(".tools-top"), tb = this.host.querySelector(".tools-bottom");
      pad = Math.max(tt ? tt.offsetHeight : 0, tb ? tb.offsetHeight : 0) + 6;
    }
    var vEff = 2 * Math.atan(Math.tan(vf / 2) * Math.max(120, h - 2 * pad) / h);
    this.fitDist = FIT_RADIUS / Math.sin(Math.min(vEff, hf) / 2);
    var k = this.fitDist / (old || this.fitDist);
    this.cam.radius *= k; this.camGoal.radius *= k;
    this.dirty = true;
  };

  /* ============================================================ picking */
  P._ndc = function (cx, cy) {
    var r = this.canvas.getBoundingClientRect();
    return new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
  };
  P.pick = function (cx, cy) {
    var st = this.state, self = this;
    this.raycaster.setFromCamera(this._ndc(cx, cy), this.camera);
    var list = this.meshes.filter(function (m) { return m.visible; });
    var hits = this.raycaster.intersectObjects(list, false);
    var best = null, rank = 9;
    for (var i = 0; i < hits.length; i++) {
      var h = hits[i], p = h.object.userData.piece;
      if (p.clipOn && h.point.x - p.offset.x < 0) continue;      // on the cut-away side
      if (p.wall) { if (p.state !== "ghost") break; else continue; } // the cut surface blocks, but is not a target
      var r = p.state !== "ghost" ? 0 : (p.type === "deep" ? 1 : 2);
      if (r < rank) { rank = r; best = h; if (r === 0) break; }
    }
    if (!best) return null;
    var piece = best.object.userData.piece, entity = null;
    if (piece.type === "deep") entity = piece.id;
    else {
      var m = st.map;
      if (m === "whole") entity = "cerebrum";
      else if (m === "hemi") entity = piece.hemi === "lh" ? "left-hemisphere" : "right-hemisphere";
      else if (m === "lobes") entity = piece.lobe;
      else if (m === "networks") {
        var H = this.hemis[piece.hemi], net = H.net[best.face.a], found = null;
        Object.keys(this.content.systems).forEach(function (id) { if (self.content.systems[id].net === net) found = id; });
        return found ? { system: found, piece: piece.key, point: best.point } : null;
      } else entity = piece.gyrus || piece.lobe;
    }
    return entity ? { entity: entity, piece: piece.key, point: best.point } : null;
  };
  P.hasPiece = function (entityId, pieceKey) { return (this.keysOf[entityId] || []).indexOf(pieceKey) >= 0; };

  P._bindPointer = function () {
    var self = this, el = this.canvas, pts = {}, n = 0, down = null, lastPinch = 0, lastMid = null, hoverQueued = null;
    function count() { return Object.keys(pts).length; }
    el.addEventListener("pointerdown", function (ev) {
      el.setPointerCapture && el.setPointerCapture(ev.pointerId);
      pts[ev.pointerId] = { x: ev.clientX, y: ev.clientY };
      if (count() === 1) down = { x: ev.clientX, y: ev.clientY, t: performance.now(), moved: 0, pan: ev.button === 2 || ev.button === 1 || ev.shiftKey };
      else { down = null; lastPinch = 0; lastMid = null; }
      self.opts.onInteract && self.opts.onInteract();
    });
    el.addEventListener("pointermove", function (ev) {
      var p = pts[ev.pointerId];
      if (!p) { // plain hover
        if (ev.pointerType === "mouse") {
          hoverQueued = { x: ev.clientX, y: ev.clientY };
        }
        return;
      }
      var dx = ev.clientX - p.x, dy = ev.clientY - p.y;
      p.x = ev.clientX; p.y = ev.clientY;
      var c = count();
      if (c === 1 && down) {
        down.moved += Math.abs(dx) + Math.abs(dy);
        if (down.moved < 4) return;
        if (down.pan) self._pan(dx, dy);
        else self.rotateBy(-dx * 0.0085, -dy * 0.0085);
      } else if (c === 2) {
        var ids = Object.keys(pts), a = pts[ids[0]], b = pts[ids[1]];
        var d = Math.hypot(a.x - b.x, a.y - b.y), mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        if (lastPinch) self.zoomBy(lastPinch / d);
        if (lastMid) self._pan(mid.x - lastMid.x, mid.y - lastMid.y);
        lastPinch = d; lastMid = mid;
      }
    });
    function up(ev) {
      var had = pts[ev.pointerId];
      delete pts[ev.pointerId];
      if (had && down && count() === 0 && down.moved < 6 && performance.now() - down.t < 600) {
        var hit = self.pick(ev.clientX, ev.clientY);
        self.opts.onPick && self.opts.onPick(hit || { entity: null });
      }
      if (count() === 0) down = null;
      lastPinch = 0; lastMid = null;
    }
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", function (ev) { delete pts[ev.pointerId]; down = null; });
    el.addEventListener("pointerleave", function () { hoverQueued = null; self.opts.onHover && self.opts.onHover(null); });
    el.addEventListener("contextmenu", function (ev) { ev.preventDefault(); });
    el.addEventListener("wheel", function (ev) {
      ev.preventDefault();
      self.zoomBy(Math.exp(clamp(ev.deltaY, -120, 120) * 0.0016));
      self.opts.onInteract && self.opts.onInteract();
    }, { passive: false });
    el.addEventListener("keydown", function (ev) {
      var k = ev.key, step = 0.14;
      if (k === "ArrowLeft") self.rotateBy(-step, 0);
      else if (k === "ArrowRight") self.rotateBy(step, 0);
      else if (k === "ArrowUp") self.rotateBy(0, -step);
      else if (k === "ArrowDown") self.rotateBy(0, step);
      else if (k === "+" || k === "=") self.zoomBy(0.88);
      else if (k === "-" || k === "_") self.zoomBy(1.14);
      else return;
      ev.preventDefault();
    });
    this._hoverTick = function () {
      if (!hoverQueued || count() > 0) return;
      var q = hoverQueued; hoverQueued = null;
      var hit = self.pick(q.x, q.y);
      self.opts.onHover && self.opts.onHover(hit, q.x, q.y);
    };
  };
  P._pan = function (dx, dy) {
    var cam = this.camera, k = this.cam.radius * 2 * Math.tan(cam.fov * Math.PI / 360) / this.height;
    var right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
    var t = this.camGoal.target;
    t.addScaledVector(right, -dx * k).addScaledVector(up, dy * k);
    var off = t.clone().sub(CENTRE); if (off.length() > 140) t.copy(CENTRE).addScaledVector(off.normalize(), 140);
    this.dirty = true;
  };

  /* ============================================================ frame loop */
  P._loop = function (now) {
    requestAnimationFrame(this._loop);
    var dt = Math.min(0.05, (now - this.clock) / 1000); this.clock = now;
    this._hoverTick();
    var c = this.cam, g = this.camGoal, k = this.reducedMotion ? 1 : 1 - Math.exp(-dt * 9);
    var moving = false;
    var d = Math.abs(g.theta - c.theta) + Math.abs(g.phi - c.phi) + Math.abs(g.radius - c.radius) / 200 + g.target.distanceTo(c.target) / 100;
    if (d > 0.0004) { c.theta += (g.theta - c.theta) * k; c.phi += (g.phi - c.phi) * k; c.radius += (g.radius - c.radius) * k; c.target.lerp(g.target, k); moving = true; }
    for (var i = 0; i < this.pieces.length; i++) {
      var p = this.pieces[i];
      if (p.offset.distanceToSquared(p.target) > 0.0004) {
        p.offset.lerp(p.target, this.reducedMotion ? 1 : 1 - Math.exp(-dt * 7));
        p.mesh.position.copy(p.offset); p.plane.constant = -p.offset.x; moving = true;
      } else if (p.mesh.position.x !== p.target.x || p.mesh.position.y !== p.target.y || p.mesh.position.z !== p.target.z) {
        p.offset.copy(p.target); p.mesh.position.copy(p.target); p.plane.constant = -p.offset.x; moving = true;
      }
    }
    if (this.zoomNow == null) this.zoomNow = this.zoomGoal || 1;
    if (Math.abs(this.zoomNow - (this.zoomGoal || 1)) > 0.0005) { this.zoomNow += ((this.zoomGoal || 1) - this.zoomNow) * (this.reducedMotion ? 1 : 1 - Math.exp(-dt * 7)); moving = true; }
    // one more pass once everything has come to rest, so labels settle on final positions
    if (moving) this.needSettle = true;
    else if (this.needSettle) { this.needSettle = false; this.lastOcclusion = 0; this.dirty = true; }
    var flowing = this.pathObjs.length > 0 && !this.reducedMotion;
    if (!moving && !flowing && !this.dirty) return;
    this.dirty = false;
    this.time += dt;

    var sp = Math.sin(c.phi), rad = c.radius * this.zoomNow;
    this.camera.position.set(c.target.x + rad * sp * Math.sin(c.theta), c.target.y + rad * Math.cos(c.phi), c.target.z + rad * sp * Math.cos(c.theta));
    this.camera.up.set(0, 1, 0);
    this.camera.lookAt(c.target);
    this.camera.updateMatrixWorld();
    var right = new THREE.Vector3().setFromMatrixColumn(this.camera.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(this.camera.matrixWorld, 1);
    this.keyLight.position.copy(this.camera.position).addScaledVector(right, -c.radius * 0.45).addScaledVector(up, c.radius * 0.6);
    this.fillLight.position.copy(this.camera.position).addScaledVector(right, c.radius * 0.8).addScaledVector(up, -c.radius * 0.3);

    // sulcus lines: show the ones on the camera's side
    var camX = this.camera.position.x, self = this, tc = this.theme.line || hex("#FFFFFF");
    Object.keys(this.lineObjs).forEach(function (id) {
      self.lineObjs[id].forEach(function (o) {
        var on = !!self.activeLines[id];
        if (on && self.state.view === "deep" && !self.state.selection) on = false;
        if (on && o.hemi) {
          var sign = o.hemi === "lh" ? -1 : 1, hp = self.hemis[o.hemi].pieces[0];
          if (self.state.view === "cut" && o.hemi === "lh") on = false;
          else if (o.medial) on = self.state.view === "cut" || camX * sign < 0 || self.state.expand > 0.5;
          else on = camX * sign > -30;
          o.mesh.position.set(hp.offset.x, 0, 0);
        }
        o.mesh.visible = on;
        o.mesh.material.color.copy(tc);
      });
    });
    for (var j = 0; j < this.pathObjs.length; j++) if (this.pathObjs[j].mat) this.pathObjs[j].mat.uniforms.uTime.value = this.reducedMotion ? 0 : this.time;

    this.renderer.render(this.scene, this.camera);
    this._updateLabels(now);
  };

  window.BrainViewer = BrainViewer;
})();
