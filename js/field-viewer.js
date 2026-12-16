// Image carousels of the FlowCalib page. The folder holds the photos, qualitative.json and uncertainty.json.
// <div class="field-viewer" data-view="fields" data-src="folder/"></div>
//   FoV fields of FlowCalib and AnyCalib on either side of a draggable split, the ground truth dashed on top
// <div class="field-viewer" data-view="uncertainty" data-src="folder/" data-start="id"></div>
//   where fixed viewing directions land under the cameras fitted to the single hypotheses
(() => {
  const NS = "http://www.w3.org/2000/svg";
  const NAMES = { gt: "Ground truth", flowcalib: "FlowCalib", anycalib: "AnyCalib" };
  const FIELDS = { polar: "Polar angle", horizontal: "Horizontal FoV", vertical: "Vertical FoV" };
  const SIDES = ["flowcalib", "anycalib"]; // the two sides of the split
  const COLORS = { flowcalib: "#FF8A4C", anycalib: "#62CBEF", gt: "#FFF" };
  const ICONS = { slide: "M-5 -5L-10 0L-5 5M5 -5L10 0L5 5", rotate: "M-9 3Q0 -5 9 3M-3 3L-9 3L-7 -3M3 3L9 3L7 -3" };
  const SPREAD_MAX = 2; // top of the uncertainty colour scale, 1σ in % of the image width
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
  const button = (className, onclick, ...children) => {
    const b = htmlEl("button", className, ...children);
    b.type = "button";
    b.onclick = onclick;
    return b;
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

  // ---- The two sliders, each with a single value. Both work in image coordinates; `v.k` is the size
  // of a screen pixel there and `v.font` the font size in screen pixels. `layout` returns the two
  // regions {who, clip, guide (ray the labels sit on), tag, room (width for the name, optional)},
  // the seam and the knob.
  const nameWidth = (v, who) => 0.62 * v.font * v.k * NAMES[who].length;

  // A line through the principal point, so that it crosses the rings at a right angle
  const radial = {
    hint: "Drag to rotate the split",
    initial: 120,
    layout(v, a) {
      const c = v.ex.center, [w, h] = v.ex.size, far = 2 * (w + h), r = 0.34 * Math.min(w, h);
      const at = (deg, len) => unit(deg).map((u, i) => c[i] + len * u);
      return {
        regions: SIDES.map((who, i) => {
          const d = unit(a + 90 + 180 * i), corners = [0, 60, 120, 180].map((b) => at(a + 180 * i + b, far).join(" "));
          // the name sits where the side's centre line leaves the image
          const margin = [nameWidth(v, who) / 2 + 6 * v.k, v.font * v.k];
          const exit = Math.min(...[0, 1].map((j) => ((d[j] > 0 ? [w, h][j] - c[j] : c[j]) - margin[j]) / Math.max(Math.abs(d[j]), 1e-6)));
          return { who, clip: `M${corners.join("L")}Z`, guide: [c, d], tag: [c[0] + exit * d[0], c[1] + exit * d[1], "middle"] };
        }),
        seam: `M${at(a, far).join(" ")}L${at(a + 180, far).join(" ")}`,
        knob: { at: at(a, r), angle: a + 90, icon: "rotate", value: Math.round(mod(a)), max: 359, text: `${Math.round(mod(a))} degrees` },
      };
    },
    angle: (v, p) => (Math.atan2(p[1] - v.ex.center[1], p[0] - v.ex.center[0]) * 180) / Math.PI,
    start(v, a, p) { return a - this.angle(v, p); },
    move(v, p, offset) { return offset + this.angle(v, p); },
    nudge: (a, step) => a + 3 * step,
  };

  // A straight divider across the contours: upright for the vertical field, flat for the horizontal one
  const linear = {
    hint: "Drag the divider",
    initial: 0.5,
    layout(v, stop) {
      const [w, h] = v.ex.size, flat = v.field === "horizontal", len = flat ? h : w, k = v.k, f = v.font * k;
      const q = stop * len, shown = clamp(q, 16 * k, len - 16 * k);
      return {
        regions: SIDES.map((who, i) => {
          const [a, b] = [[0, q], [q, len]][i], mid = (a + b) / 2;
          return {
            who,
            clip: flat ? `M0 ${a}H${w}V${b}H0Z` : `M${a} 0H${b}V${h}H${a}Z`,
            guide: flat ? [[0, mid], [1, 0]] : [[mid, 0], [0, 1]],
            tag: flat ? [8 * k, mid, "start"] : [mid, 1.1 * f, "middle"],
            room: flat ? (b - a < 1.5 * f ? 0 : w) : b - a,
          };
        }),
        seam: flat ? `M0 ${q}H${w}` : `M${q} 0V${h}`,
        knob: { at: flat ? [w / 2, shown] : [shown, h / 2], angle: flat ? 90 : 0, icon: "slide", value: Math.round(100 * stop), max: 100, text: `${Math.round(100 * stop)} %` },
      };
    },
    start: () => 0,
    move: (v, p) => clamp(v.field === "horizontal" ? p[1] / v.ex.size[1] : p[0] / v.ex.size[0], 0, 1),
    nudge: (stop, step) => clamp(stop + 0.02 * step, 0, 1),
  };

  let uid = 0;

  // Shared frame: controls, image, legend, info with arrows, thumbnails.
  // Subclasses provide facts(ex) -> [[term, value, highlighted], ...] and draw().
  class Carousel {
    constructor(root, data, src, examples) {
      Object.assign(this, { root, data, src, examples, id: `fv${uid++}` });
      this.photo = svgEl("image");
      this.frame = svgEl("rect");
      this.svg = svgEl("svg", { class: "fv-image" }, svgEl("defs", {}, svgEl("clipPath", { id: `${this.id}-frame` }, this.frame)), this.photo);
    }

    assemble(controls, legend) {
      this.info = htmlEl("div", "fv-info");
      this.info.setAttribute("aria-live", "polite");
      const arrow = (step, text, label) => {
        const b = button("fv-arrow", () => this.show(this.i + step), text);
        b.setAttribute("aria-label", label);
        return b;
      };
      this.thumbs = this.examples.map((ex, i) => {
        const img = set(htmlEl("img", ""), { src: `${this.src}${ex.id}_thumb.jpg`, alt: "" });
        return button("fv-thumb", () => this.show(i), img, htmlEl("span", "", ex.dataset));
      });
      this.root.replaceChildren(
        controls, htmlEl("div", "fv-stage", this.svg), htmlEl("div", "fv-legend", ...legend),
        htmlEl("div", "fv-caption", arrow(-1, "‹", "Previous example"), this.info, arrow(1, "›", "Next example")), htmlEl("div", "fv-thumbs", ...this.thumbs));
      this.show(Math.max(0, this.examples.findIndex((ex) => ex.id === this.root.dataset.start)));
      new ResizeObserver(() => this.draw()).observe(this.svg);
    }

    show(i) {
      const n = this.examples.length;
      this.i = (i + n) % n;
      const ex = (this.ex = this.examples[this.i]), [width, height] = ex.size;
      this.svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
      set(this.photo, { width, height, href: `${this.src}${ex.id}.jpg` });
      set(this.frame, { width, height });
      this.thumbs.forEach((t, j) => t.setAttribute("aria-current", j === this.i));
      const facts = [["Camera model", ex.camera], ["FoV (h × v)", ex.fov.gt.map((f) => `${f}°`).join(" × ")], ...this.facts(ex)];
      this.info.replaceChildren(
        htmlEl("div", "fv-dataset", ex.dataset),
        htmlEl("dl", "", ...facts.map(([term, value, best]) => htmlEl("div", best ? "fv-best" : "", htmlEl("dt", "", term), htmlEl("dd", "", value)))));
      this.draw();
    }

    // size of a screen pixel in image coordinates, or null while the image is not laid out
    measure() {
      const scale = this.svg.getScreenCTM()?.a;
      if (scale) this.font = clamp(this.svg.clientWidth / 44, 14, 24);
      return (this.k = scale ? 1 / scale : null);
    }
  }

  class FieldViewer extends Carousel {
    constructor(...args) {
      super(...args);
      this.field = "polar";
      this.state = new Map([radial, linear].map((s) => [s, s.initial]));
      const tabs = Object.entries(FIELDS).map(([field, text]) => {
        const b = button("", () => {
          this.field = field;
          tabs.forEach((t) => t.setAttribute("aria-pressed", t === b));
          this.draw();
        }, text);
        b.setAttribute("aria-pressed", field === this.field);
        return b;
      });

      this.layers = {};
      for (const who of SIDES) {
        const clip = svgEl("path"), lines = svgEl("g", { "clip-path": `url(#${this.id}-${who})` });
        this.svg.firstChild.append(svgEl("clipPath", { id: `${this.id}-${who}` }, clip));
        this.layers[who] = { clip, lines };
      }
      this.layers.gt = { lines: svgEl("g", { "clip-path": `url(#${this.id}-frame)` }) };
      this.seam = svgEl("g", { "clip-path": `url(#${this.id}-frame)` });
      this.labels = svgEl("g");
      this.knob = svgEl("g", { class: "fv-knob", tabindex: 0, role: "slider", "aria-label": "Split between FlowCalib and AnyCalib", "aria-valuemin": 0 },
        svgEl("circle", { r: 24, class: "fv-hit" }), svgEl("circle", { r: 15, class: "fv-disc" }), svgEl("path", { class: "fv-icon" }));
      this.svg.append(...Object.values(this.layers).map((l) => l.lines), this.seam, this.labels, this.knob);
      this.hint = htmlEl("span", "fv-hint");
      const legend = ["flowcalib", "anycalib", "gt"].map((who) => htmlEl("span", `fv-key fv-key-${who}`, NAMES[who]));
      this.listen();
      this.assemble(htmlEl("div", "fv-tabs", ...tabs), [...legend, this.hint]);
    }

    get slider() { return this.field === "polar" ? radial : linear; }
    get value() { return this.state.get(this.slider); }
    set value(v) {
      this.state.set(this.slider, v);
      this.drawSplit();
    }

    facts(ex) {
      const best = Math.min(...Object.values(ex.error));
      return Object.entries(ex.error).map(([who, e]) => [`${NAMES[who]} error`, `${e.toFixed(1)}°`, e === best]);
    }

    listen() {
      const point = (e) => {
        const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(this.svg.getScreenCTM().inverse());
        return [p.x, p.y];
      };
      let offset = null;
      this.svg.addEventListener("pointerdown", (e) => {
        const knob = e.target.closest(".fv-knob");
        // on touch screens only the knob drags, so that the page still scrolls over the image
        if (e.button || (e.pointerType === "touch" && !knob)) return;
        offset = this.slider.start(this, this.value, point(e));
        if (!knob) this.value = this.slider.move(this, point(e), offset);
        this.svg.setPointerCapture(e.pointerId);
        e.preventDefault();
      });
      this.svg.addEventListener("pointermove", (e) => {
        if (offset !== null) this.value = this.slider.move(this, point(e), offset);
      });
      for (const t of ["pointerup", "pointercancel"]) this.svg.addEventListener(t, () => (offset = null));
      this.knob.addEventListener("keydown", (e) => {
        const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
        if (!step) return;
        e.preventDefault();
        this.value = this.slider.nudge(this.value, step);
      });
    }

    draw() {
      const k = this.measure();
      if (!k) return;
      for (const [who, { lines }] of Object.entries(this.layers)) {
        const dash = who === "gt" ? { "stroke-dasharray": `${7 * k} ${5 * k}`, style: "stroke-linecap: butt" } : {}, width = who === "gt" ? 2 : 3.2;
        const d = Object.values(this.ex.fields[who][this.field]).flat().map((l) => "M" + l.join(" ")).join("");
        lines.replaceChildren(
          svgEl("path", { d, class: "fv-outline", "stroke-width": (width + 1.6) * k, ...dash }),
          svgEl("path", { d, class: "fv-contour", stroke: COLORS[who], "stroke-width": width * k, ...dash }));
      }
      this.hint.textContent = this.slider.hint;
      this.drawSplit();
    }

    drawSplit() {
      const { k, ex } = this, f = this.font * k, { regions, seam, knob } = this.slider.layout(this, this.value);
      const labels = [], [w, h] = ex.size;
      for (const { who, clip, guide, tag: [x, y, anchor], room = Infinity } of regions) {
        this.layers[who].clip.setAttribute("d", clip);
        const width = nameWidth(this, who);
        if (width > room) continue;
        const middle = anchor === "start" ? x + width / 2 : x;
        labels.push(svgEl("text", { x, y, "text-anchor": anchor, class: "fv-tag", "font-size": f, "stroke-width": 0.3 * f }, NAMES[who]));
        const spots = Object.entries(ex.fields[who][this.field]).map(([level, polylines]) => [+level, polylines.map((l) => crossing(l, ...guide)).find(Boolean)])
          .filter(([, p]) => p && p[0] > 1.2 * f && p[1] > 0.8 * f && p[0] < w - 1.2 * f && p[1] < h - 0.8 * f &&
            (Math.abs(p[0] - middle) > width / 2 + 1.3 * f || Math.abs(p[1] - y) > 1.2 * f))
          .sort((a, b) => a[0] - b[0]);
        // every 10°, or in larger steps where the labels would touch
        const apart = ([, p], [, q]) => Math.hypot((p[0] - q[0]) / 2.3, (p[1] - q[1]) / 1.2) > f;
        const shown = [10, 20, 30, 60].map((step) => spots.filter(([level]) => level % step === 0)).find((l) => l.every((s, i) => !i || apart(l[i - 1], s))) ?? [];
        for (const [level, p] of shown) labels.push(svgEl("text", { x: p[0], y: p[1], class: "fv-level", "font-size": 0.9 * f, "stroke-width": 0.25 * f }, `${level}°`.replace("-", "−")));
      }
      this.labels.replaceChildren(...labels);
      this.seam.replaceChildren(...["fv-seam-outline", "fv-seam"].map((c, i) => svgEl("path", { d: seam, class: c, "stroke-width": (4 - 2 * i) * k })));
      set(this.knob, { transform: `translate(${knob.at.join(" ")}) rotate(${knob.angle}) scale(${k})`, "aria-valuenow": knob.value, "aria-valuemax": knob.max, "aria-valuetext": knob.text });
      this.knob.lastChild.setAttribute("d", ICONS[knob.icon]);
    }
  }

  // Mean, and standard deviation along the major (first) and minor axis, of 2D offsets [x, y, x, y, ...]
  function spread(offsets, n) {
    let mx = 0, my = 0, xx = 0, xy = 0, yy = 0;
    for (let i = 0; i < n; i++) { mx += offsets[2 * i] / n; my += offsets[2 * i + 1] / n; }
    for (let i = 0; i < n; i++) {
      const x = offsets[2 * i] - mx, y = offsets[2 * i + 1] - my;
      xx += x * x; xy += x * y; yy += y * y;
    }
    const mid = (xx + yy) / 2, r = Math.hypot((xx - yy) / 2, xy);
    const sd = [mid + r, mid - r].map((v) => Math.sqrt(Math.max(v, 0) / (n - 1)));
    return { mean: [mx, my], sd, angle: (Math.atan2(2 * xy, xx - yy) * 90) / Math.PI };
  }

  class UncertaintyViewer extends Carousel {
    constructor(root, data, src) {
      super(root, data, src, data.examples.filter((ex) => ex.uncertainty));
      this.total = this.examples[0].uncertainty.offsets[0].length / 2;
      this.n = this.total;
      this.marks = svgEl("g", { "clip-path": `url(#${this.id}-frame)` });
      this.svg.append(this.marks);
      this.range = set(htmlEl("input", ""), { type: "range", min: 2, max: this.total, value: this.n, "aria-label": "Number of hypotheses" });
      this.range.oninput = () => { this.stop(); this.n = +this.range.value; this.draw(); };
      this.count = htmlEl("output", "");
      this.playButton = button("fv-play", () => (this.timer ? this.stop() : this.play()), "▶");
      const scale = htmlEl("span", "fv-scale", "0 %", htmlEl("i", ""), `${SPREAD_MAX} %`);
      scale.lastElementChild.style.background = `linear-gradient(to right, ${Object.values(data.colors).join(", ")})`;
      this.stop();
      this.assemble(htmlEl("div", "fv-range", this.playButton, this.range, this.count),
        [htmlEl("span", "fv-key fv-key-dot", "One hypothesis"), htmlEl("span", "fv-key fv-key-ellipse", "2σ ellipse"),
          htmlEl("span", "", "1σ in image widths: ", scale)]);
      // play once when the image comes into view
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
        const seen = new IntersectionObserver(([e]) => {
          if (!e.isIntersecting) return;
          seen.disconnect();
          this.play();
        }, { threshold: 0.6 });
        seen.observe(this.svg);
      }
    }

    facts(ex) {
      const sd = ex.uncertainty.offsets.map((o) => spread(o, this.total).sd[0]).sort((a, b) => a - b);
      const percent = (v) => `${((100 * v) / ex.size[0]).toFixed(1)} %`;
      return [["Median 1σ", percent(sd[sd.length >> 1])], ["Largest 1σ", percent(sd[sd.length - 1])]];
    }

    play() {
      this.stop();
      this.n = 2; // a covariance needs two samples
      this.draw();
      this.timer = setInterval(() => {
        this.n++;
        this.draw();
        if (this.n >= this.total) this.stop();
      }, 70);
      this.playButton.textContent = "❚❚";
      this.playButton.setAttribute("aria-label", "Pause");
    }
    stop() {
      clearInterval(this.timer);
      this.timer = null;
      this.playButton.textContent = "▶";
      this.playButton.setAttribute("aria-label", "Add the hypotheses one by one");
    }

    draw() {
      const k = this.measure();
      if (!k) return;
      this.range.value = this.n;
      this.count.textContent = `${this.n} of ${this.total} hypotheses`;
      const colors = Object.values(this.data.colors), ellipses = [], dots = [];
      this.ex.uncertainty.mean.forEach(([x, y], i) => {
        const offsets = this.ex.uncertainty.offsets[i], { mean, sd, angle } = spread(offsets, this.n);
        const color = colors[Math.min(colors.length - 1, Math.floor(((100 * sd[0]) / this.ex.size[0] / SPREAD_MAX) * colors.length))];
        const at = { transform: `translate(${x + mean[0]} ${y + mean[1]}) rotate(${angle})`, rx: 2 * sd[0] + 2 * k, ry: 2 * sd[1] + 2 * k };
        ellipses.push(svgEl("ellipse", { ...at, class: "fv-outline", "stroke-width": 4 * k }), svgEl("ellipse", { ...at, class: "fv-contour", stroke: color, "stroke-width": 2 * k }));
        // zero-length round strokes: one path instead of fifty circles
        let d = "";
        for (let j = 0; j < this.n; j++) d += `M${(x + offsets[2 * j]).toFixed(2)} ${(y + offsets[2 * j + 1]).toFixed(2)}h0`;
        dots.push(svgEl("path", { d, class: "fv-dots", "stroke-width": 2.4 * k }));
      });
      this.marks.replaceChildren(...ellipses, ...dots);
    }
  }

  const load = (url) => fetch(url).then((r) => r.json());
  const cache = {};
  for (const root of document.querySelectorAll(".field-viewer")) {
    const { src, view } = root.dataset;
    cache[src] ??= Promise.all([load(`${src}qualitative.json`), load(`${src}uncertainty.json`)]).then(([data, uncertainty]) => {
      for (const ex of data.examples) ex.uncertainty = uncertainty[ex.id];
      return data;
    });
    cache[src].then((data) => (view === "uncertainty" ? new UncertaintyViewer(root, data, src) : new FieldViewer(root, data, src, data.examples)));
  }
})();
