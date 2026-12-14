// Carousel of FoV fields: ground truth, FlowCalib and AnyCalib in one image with draggable splits.
// <div class="field-viewer" data-src="folder/"></div>, the folder holds qualitative.json and the photos
(() => {
  const NS = "http://www.w3.org/2000/svg";
  const NAMES = { gt: "Ground truth", flowcalib: "FlowCalib", anycalib: "AnyCalib" };
  const FIELDS = { polar: "Polar angle", horizontal: "Horizontal FoV", vertical: "Vertical FoV" };
  const DASHES = { flowcalib: null, gt: [9, 5], anycalib: [0.1, 5] }; // solid, dashed, dotted
  const ICONS = { slide: "M-5 -5L-10 0L-5 5M5 -5L10 0L5 5", rotate: "M-9 3Q0 -5 9 3M-3 3L-9 3L-7 -3M3 3L9 3L7 -3" };
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const mod = (a) => ((a % 360) + 360) % 360;
  const unit = (deg) => [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];

  const set = (e, attrs) => {
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    return e;
  };
  const svgEl = (tag, attrs = {}, ...children) => {
    const e = set(document.createElementNS(NS, tag), attrs);
    e.append(...children);
    return e;
  };
  const htmlEl = (tag, className, ...children) => {
    const e = document.createElement(tag);
    e.className = className;
    e.append(...children);
    return e;
  };

  // First point where a polyline [x0, y0, x1, y1, ...] crosses the ray from o in direction d
  function crossing(line, o, d) {
    const side = (i) => (line[i] - o[0]) * d[1] - (line[i + 1] - o[1]) * d[0];
    for (let i = 0; i + 3 < line.length; i += 2) {
      const s0 = side(i), s1 = side(i + 2);
      if (s0 === s1 || s0 * s1 > 0) continue;
      const t = s0 / (s0 - s1);
      const p = [line[i] + t * (line[i + 2] - line[i]), line[i + 1] + t * (line[i + 3] - line[i + 1])];
      if ((p[0] - o[0]) * d[0] + (p[1] - o[1]) * d[1] >= 0) return p;
    }
    return null;
  }

  // ---- The two sliders. Both work in image coordinates; `v.k` is the size of a screen pixel there.
  // `layout` returns the regions {who, clip, guide (ray the labels sit on), tag, room (width for the
  // name, optional)}, the seams and the knobs.

  // Three sectors around the principal point, so that every split crosses the rings at a right angle.
  // Sector i lies between spokes i and i + 1 (clockwise).
  const radial = {
    hint: "Drag a handle, or the image to rotate",
    order: ["gt", "flowcalib", "anycalib"],
    initial: [30, 150, 270],
    gap: 30,
    layout(v, spokes) {
      const c = v.ex.center, [w, h] = v.ex.size, far = 2 * (w + h), r = 0.34 * Math.min(w, h);
      const at = (deg, len) => unit(deg).map((u, i) => c[i] + len * u);
      return {
        regions: this.order.map((who, i) => {
          const a = spokes[i], span = mod(spokes[(i + 1) % 3] - a), d = unit(a + span / 2);
          const rim = Array.from({ length: 9 }, (_, j) => at(a + (span * j) / 8, far).join(" "));
          // the name sits where the sector's centre line leaves the image
          const exit = Math.min(...[0, 1].map((j) => ((d[j] > 0 ? [w, h][j] - c[j] : c[j]) - [44, 14][j] * v.k) / Math.max(Math.abs(d[j]), 1e-6)));
          return { who, clip: `M${c.join(" ")}L${rim.join("L")}Z`, guide: [c, d], tag: [c[0] + exit * d[0], c[1] + exit * d[1], "middle"] };
        }),
        seams: spokes.map((a) => `M${c.join(" ")}L${at(a, far).join(" ")}`),
        knobs: spokes.map((a) => ({ at: at(a, r), angle: a + 90, icon: "rotate", value: Math.round(mod(a)), max: 359, text: `${Math.round(mod(a))} degrees` })),
      };
    },
    angle: (v, p) => (Math.atan2(p[1] - v.ex.center[1], p[0] - v.ex.center[0]) * 180) / Math.PI,
    // a knob moves its own spoke (i >= 0), dragging the image rotates all three
    start(v, spokes, p, i) { return { i, from: [...spokes], a: this.angle(v, p) }; },
    move(v, spokes, p, grab) {
      const turn = this.angle(v, p) - grab.a;
      if (grab.i < 0) grab.from.forEach((a, j) => (spokes[j] = a + turn));
      else this.put(spokes, grab.i, grab.from[grab.i] + turn);
    },
    put(spokes, i, a) {
      const prev = spokes[(i + 2) % 3], span = mod(spokes[(i + 1) % 3] - prev), off = mod(a - prev);
      // beyond the neighbouring spokes: stop at the closer one
      const inside = off <= span ? off : off - span < 360 - off ? span : 0;
      spokes[i] = prev + clamp(inside, this.gap, span - this.gap);
    },
    nudge(v, spokes, i, step) { this.put(spokes, i, spokes[i] + 3 * step); },
  };

  // Three bands with the ground truth in the middle. The dividers cross the contours: they are
  // upright for the vertical field and lie flat for the horizontal one.
  const linear = {
    hint: "Drag the dividers",
    order: ["flowcalib", "gt", "anycalib"],
    initial: [1 / 3, 2 / 3],
    layout(v, stops) {
      const [w, h] = v.ex.size, flat = v.field === "horizontal", len = flat ? h : w, k = v.k;
      const edges = [0, stops[0] * len, stops[1] * len, len];
      return {
        regions: this.order.map((who, i) => {
          const [a, b] = [edges[i], edges[i + 1]], mid = (a + b) / 2;
          return {
            who,
            clip: flat ? `M0 ${a}H${w}V${b}H0Z` : `M${a} 0H${b}V${h}H${a}Z`,
            guide: flat ? [[0, mid], [1, 0]] : [[mid, 0], [0, 1]],
            tag: flat ? [8 * k, mid, "start"] : [mid, 14 * k, "middle"],
            room: flat ? (b - a < 20 * k ? 0 : w) : b - a,
          };
        }),
        seams: [1, 2].map((i) => (flat ? `M0 ${edges[i]}H${w}` : `M${edges[i]} 0V${h}`)),
        knobs: stops.map((s) => {
          const q = clamp(s * len, 16 * k, len - 16 * k), pct = Math.round(100 * s);
          return { at: flat ? [w / 2, q] : [q, h / 2], angle: flat ? 90 : 0, icon: "slide", value: pct, max: 100, text: `${pct} %` };
        }),
      };
    },
    at: (v, p) => (v.field === "horizontal" ? p[1] / v.ex.size[1] : p[0] / v.ex.size[0]),
    // a press on the image takes the closer divider
    start(v, stops, p, i) {
      const q = this.at(v, p);
      return { i: i >= 0 ? i : Math.abs(q - stops[0]) < Math.abs(q - stops[1]) ? 0 : 1 };
    },
    move(v, stops, p, grab) { this.put(v, stops, grab.i, this.at(v, p)); },
    put(v, stops, i, q) {
      const gap = (40 * v.k) / v.ex.size[v.field === "horizontal" ? 1 : 0];
      stops[i] = i ? clamp(q, stops[0] + gap, 1) : clamp(q, 0, stops[1] - gap);
    },
    nudge(v, stops, i, step) { this.put(v, stops, i, stops[i] + 0.02 * step); },
  };

  let uid = 0;
  class Viewer {
    constructor(root, data, src) {
      Object.assign(this, { root, data, src, field: "polar", id: `fv${uid++}` });
      this.state = new Map([radial, linear].map((s) => [s, [...s.initial]]));
      this.build();
      this.listen();
      this.show(0);
      new ResizeObserver(() => this.draw()).observe(this.svg);
    }

    get slider() { return this.field === "polar" ? radial : linear; }

    build() {
      const button = (className, onclick, ...children) => {
        const b = htmlEl("button", className, ...children);
        b.type = "button";
        b.onclick = onclick;
        return b;
      };
      const tabs = Object.entries(FIELDS).map(([field, text]) => {
        const b = button("", () => {
          this.field = field;
          tabs.forEach((t) => t.setAttribute("aria-pressed", t === b));
          this.draw();
        }, text);
        b.setAttribute("aria-pressed", field === this.field);
        return b;
      });

      this.photo = svgEl("image");
      this.frame = svgEl("rect");
      this.layers = {};
      const defs = svgEl("defs", {}, svgEl("clipPath", { id: `${this.id}-frame` }, this.frame));
      for (const who of Object.keys(NAMES)) {
        const clip = svgEl("path"), lines = svgEl("g", { "clip-path": `url(#${this.id}-${who})` });
        defs.append(svgEl("clipPath", { id: `${this.id}-${who}` }, clip));
        this.layers[who] = { clip, lines };
      }
      this.seams = svgEl("g", { "clip-path": `url(#${this.id}-frame)` });
      this.labels = svgEl("g");
      this.knobs = [0, 1, 2].map((i) => svgEl("g", { class: "fv-knob", tabindex: 0, role: "slider", "aria-label": `Divider ${i + 1}`, "aria-valuemin": 0 },
        svgEl("circle", { r: 24, class: "fv-hit" }), svgEl("circle", { r: 15, class: "fv-disc" }), svgEl("path", { class: "fv-icon" })));
      this.svg = svgEl("svg", { class: "fv-image" }, defs, this.photo, ...Object.values(this.layers).map((l) => l.lines), this.seams, this.labels, ...this.knobs);

      this.hint = htmlEl("span", "fv-hint");
      const legend = ["flowcalib", "gt", "anycalib"].map((who) => htmlEl("span", `fv-key fv-key-${who}`, NAMES[who]));
      this.info = htmlEl("div", "fv-info");
      this.info.setAttribute("aria-live", "polite");
      const arrow = (step, text, label) => {
        const b = button("fv-arrow", () => this.show(this.i + step), text);
        b.setAttribute("aria-label", label);
        return b;
      };
      this.thumbs = this.data.examples.map((ex, i) => {
        const img = set(htmlEl("img", ""), { src: `${this.src}${ex.id}_thumb.jpg`, alt: "" });
        return button("fv-thumb", () => this.show(i), img, htmlEl("span", "", ex.dataset));
      });
      this.root.replaceChildren(
        htmlEl("div", "fv-tabs", ...tabs), htmlEl("div", "fv-stage", this.svg), htmlEl("div", "fv-legend", ...legend, this.hint),
        htmlEl("div", "fv-caption", arrow(-1, "‹", "Previous example"), this.info, arrow(1, "›", "Next example")), htmlEl("div", "fv-thumbs", ...this.thumbs));
    }

    listen() {
      const point = (e) => {
        const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(this.svg.getScreenCTM().inverse());
        return [p.x, p.y];
      };
      let grab = null;
      const move = (e) => {
        this.slider.move(this, this.state.get(this.slider), point(e), grab);
        this.drawSplit();
      };
      this.svg.addEventListener("pointerdown", (e) => {
        const i = this.knobs.indexOf(e.target.closest(".fv-knob"));
        // on touch screens only the knobs drag, so that the page still scrolls over the image
        if (e.button || (e.pointerType === "touch" && i < 0)) return;
        grab = this.slider.start(this, this.state.get(this.slider), point(e), i);
        if (i < 0) move(e);
        this.svg.setPointerCapture(e.pointerId);
        e.preventDefault();
      });
      this.svg.addEventListener("pointermove", (e) => grab && move(e));
      for (const t of ["pointerup", "pointercancel"]) this.svg.addEventListener(t, () => (grab = null));
      this.knobs.forEach((knob, i) => knob.addEventListener("keydown", (e) => {
        const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
        if (!step) return;
        e.preventDefault();
        this.slider.nudge(this, this.state.get(this.slider), i, step);
        this.drawSplit();
      }));
    }

    show(i) {
      const n = this.data.examples.length;
      this.i = (i + n) % n;
      const ex = (this.ex = this.data.examples[this.i]), [width, height] = ex.size;
      this.svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
      set(this.photo, { width, height, href: `${this.src}${ex.id}.jpg` });
      set(this.frame, { width, height });
      this.thumbs.forEach((t, j) => t.setAttribute("aria-current", j === this.i));
      const item = (term, value, best) => htmlEl("div", best ? "fv-best" : "", htmlEl("dt", "", term), htmlEl("dd", "", value));
      const best = Math.min(...Object.values(ex.error));
      this.info.replaceChildren(
        htmlEl("div", "fv-dataset", ex.dataset),
        htmlEl("dl", "", item("Camera model", ex.camera), item("FoV (h × v)", ex.fov.gt.map((f) => `${f}°`).join(" × ")),
          ...Object.entries(ex.error).map(([who, e]) => item(`${NAMES[who]} error`, `${e.toFixed(1)}°`, e === best))));
      this.draw();
    }

    draw() {
      const scale = this.svg.getScreenCTM()?.a;
      if (!scale) return;
      const k = (this.k = 1 / scale);
      for (const [who, { lines }] of Object.entries(this.layers)) {
        const dash = DASHES[who] ? { "stroke-dasharray": DASHES[who].map((d) => d * k).join(" ") } : {};
        const outlines = [], strokes = [], width = who === "anycalib" ? 3.2 : 2.5; // dots look thinner than lines
        for (const [level, polylines] of Object.entries(this.ex.fields[who][this.field])) {
          const d = polylines.map((l) => "M" + l.join(" ")).join("");
          outlines.push(svgEl("path", { d, class: "fv-outline", "stroke-width": (width + 2) * k, ...dash }));
          strokes.push(svgEl("path", { d, class: "fv-contour", stroke: this.data.colors[Math.abs(level)], "stroke-width": width * k, ...dash }));
        }
        lines.replaceChildren(...outlines, ...strokes);
      }
      this.hint.textContent = this.slider.hint;
      this.drawSplit();
    }

    drawSplit() {
      const { k, ex } = this, { regions, seams, knobs } = this.slider.layout(this, this.state.get(this.slider));
      const labels = [], [w, h] = ex.size;
      for (const { who, clip, guide, tag: [x, y, anchor], room = Infinity } of regions) {
        this.layers[who].clip.setAttribute("d", clip);
        const name = [NAMES[who], who === "gt" ? "GT" : ""].find((n) => 8.4 * k * n.length < room);
        if (!name) continue;
        const half = 4.2 * k * name.length, middle = anchor === "start" ? x + half : x;
        labels.push(svgEl("text", { x, y, "text-anchor": anchor, class: "fv-tag", "font-size": 13 * k, "stroke-width": 4 * k }, name));
        let last = [-1e6, 0];
        const levels = Object.entries(ex.fields[who][this.field]).sort((a, b) => a[0] - b[0]);
        for (const [level, polylines] of levels) {
          const p = polylines.map((l) => crossing(l, ...guide)).find(Boolean);
          const free = p && p[0] > 14 * k && p[1] > 10 * k && p[0] < w - 14 * k && p[1] < h - 10 * k &&
            (Math.abs(p[0] - middle) > half + 16 * k || Math.abs(p[1] - y) > 16 * k) && Math.hypot(p[0] - last[0], p[1] - last[1]) > 20 * k;
          if (!free) continue;
          last = p;
          labels.push(svgEl("text", { x: p[0], y: p[1], class: "fv-level", "font-size": 12 * k, "stroke-width": 3 * k }, `${level}°`));
        }
      }
      this.labels.replaceChildren(...labels);
      this.seams.replaceChildren(...["fv-seam-outline", "fv-seam"].map((c, i) => svgEl("path", { d: seams.join(""), class: c, "stroke-width": (4 - 2 * i) * k })));
      this.knobs.forEach((g, i) => {
        const knob = knobs[i];
        g.style.display = knob ? "" : "none";
        if (!knob) return;
        set(g, { transform: `translate(${knob.at.join(" ")}) rotate(${knob.angle}) scale(${k})`, "aria-valuenow": knob.value, "aria-valuemax": knob.max, "aria-valuetext": knob.text });
        g.lastChild.setAttribute("d", ICONS[knob.icon]);
      });
    }
  }

  for (const root of document.querySelectorAll(".field-viewer")) {
    const src = root.dataset.src;
    fetch(`${src}qualitative.json`).then((r) => r.json()).then((data) => new Viewer(root, data, src));
  }
})();
