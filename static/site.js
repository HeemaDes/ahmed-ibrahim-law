(() => {
  "use strict";
  const root = document.documentElement;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const level = () => (reduced.matches ? "off" : root.dataset.motion || "full");

  let abort = null;                                  // ينهي كل المستمعات عند إعادة البناء داخل المعاينة
  const keep = { slide: 0, group: "a", qa: 0 };      // ما كان معروضًا قبل إعادة البناء
  const stages = {};                                 // المجسمات تبقى كما هي بين تعديل وآخر

  async function mount(canvas) {
    const name = canvas.dataset.scene, key = (canvas.dataset.opt || "") + getComputedStyle(root).getPropertyValue("--f-head");
    const old = stages[name];
    if (old && old.key === key && old.stage && !old.stage.dead) {
      canvas.replaceWith(old.stage.c);
      old.stage.setMotion(level() !== "off");
      return old.stage;
    }
    old?.stage?.destroy();
    if (!window.LawScene) { canvas.classList.add("no-gl"); return null; }
    const mine = stages[name] = { key };
    const opt = canvas.dataset.opt ? JSON.parse(canvas.dataset.opt) : { court: true };
    const stage = await LawScene.create(canvas, name, opt);
    if (stages[name] !== mine || !canvas.isConnected) { stage?.destroy(); if (stages[name] === mine) delete stages[name]; return null; }
    mine.stage = stage;
    stage?.setMotion(level() !== "off");
    return stage;
  }

  /* ── التوقيع: يُقرأ شكل الحروف نفسها، فيمشي القلم على خطها والحبر يظهر من تحت سنّه ── */
  // يرتب نقاط الحبر كما تُكتب: من اليمين إلى الشمال، كل حرف من أوله إلى آخره، ثم نقاطه وهمزته
  function penPlan(alpha, W, H, dpr) {
    const N = W * H, step = 1.6 * dpr, BIN = 5 * step, near = [-1, 1, -W, W, -W - 1, -W + 1, W - 1, W + 1];
    const mark = new Int32Array(N).fill(-1), time = new Float32Array(N).fill(-1), dist = new Int32Array(N).fill(-1), pen = [];
    const solid = (i) => alpha[i] >= 96, parts = [];
    for (let i = 0; i < N; i++) {
      if (!solid(i) || mark[i] >= 0) continue;
      const px = [i], c = { px, l: W, r: 0, t: H, b: 0 };
      mark[i] = parts.length;
      for (let k = 0; k < px.length; k++) {
        const q = px[k], x = q % W, y = (q / W) | 0;
        c.l = Math.min(c.l, x); c.r = Math.max(c.r, x); c.t = Math.min(c.t, y); c.b = Math.max(c.b, y);
        for (const d of near) if (solid(q + d) && mark[q + d] < 0) { mark[q + d] = parts.length; px.push(q + d); }
      }
      if (px.length > 3 * dpr) parts.push(c); else px.forEach((q) => { mark[q] = -2; });
    }
    if (!parts.length) return null;
    const mid = [...parts].sort((a, b) => a.px.length - b.px.length)[parts.length >> 1].px.length, tall = Math.max(...parts.map((c) => c.b - c.t));
    const small = (c) => c.px.length < mid * .42 && c.b - c.t < tall * .4, main = parts.filter((c) => !small(c)).sort((a, b) => b.r - a.r);
    parts.filter(small).sort((a, b) => b.r - a.r).forEach((c) => {
      const x = (c.l + c.r) / 2, away = (m) => Math.max(0, m.l - x, x - m.r) * 9 + Math.abs(x - (m.l + m.r) / 2);
      const home = main.reduce((a, b) => (away(b) < away(a) ? b : a));
      (home.dots ||= []).push(c);
    });
    let T = 0, run = 0;
    const jump = (x, y, fast, lift) => {
      const last = pen[pen.length - 1];
      run++;
      if (last) T += Math.hypot(x - last.x, y - last.y) / fast + (lift ? 7 * dpr : 0);
    };
    for (const c of main.flatMap((m) => [m, ...(m.dots || [])])) {
      // المسافة داخل الحبر من أول الحرف
      const from = c.px.reduce((a, b) => (b % W - ((b / W) | 0) > a % W - ((a / W) | 0) ? b : a)), rings = [[from]];
      dist[from] = 0;
      for (let d = 0; d < rings.length; d++) for (const q of rings[d] || []) {
        if (dist[q] !== d) continue;
        near.forEach((o, k) => {
          const n = q + o, v = d + (k < 4 ? 5 : 7);
          if (solid(n) && (dist[n] < 0 || dist[n] > v)) { dist[n] = v; (rings[v] ||= []).push(n); }
        });
      }
      // مقاطع متتالية على طول الخط، وكل مقطع يعرف الذي قبله
      const node = new Map(), nodes = [];
      for (const q of [...c.px].sort((a, b) => dist[a] - dist[b])) {
        if (node.has(q)) continue;
        const bin = Math.floor(dist[q] / BIN), me = { bin, px: [q], x: 0, y: 0, kids: [], up: null };
        node.set(q, me);
        for (let k = 0; k < me.px.length; k++) {
          const z = me.px[k];
          me.x += z % W; me.y += (z / W) | 0;
          for (const o of near) {
            const n = z + o;
            if (!solid(n)) continue;
            const b = Math.floor(dist[n] / BIN);
            if (b === bin && !node.has(n)) { node.set(n, me); me.px.push(n); }
            else if (b === bin - 1 && !me.up) me.up = node.get(n) || null;
          }
        }
        me.x /= me.px.length; me.y /= me.px.length; me.size = me.px.length;
        me.up?.kids.push(me); nodes.push(me);
      }
      [...nodes].reverse().forEach((n) => { if (n.up) n.up.size += n.size; });
      const wide = c.px.length / Math.max(1, nodes[nodes.length - 1].bin + 1) / step, tiny = wide * wide * 1.6;
      jump(nodes[0].x, nodes[0].y, 2.4, true);
      const stack = [nodes[0]];
      let last = null;
      while (stack.length) {
        const n = stack.pop();
        if (n.quiet) n.t = n.up.t + step;
        else {
          if (last && last !== n.up) jump(n.x, n.y, 3.2, false);
          n.t = T; pen.push({ t: T, x: n.x, y: n.y, run }); T += step; last = n;
        }
        n.kids.sort((a, b) => b.size - a.size).forEach((k, i) => { k.quiet = n.quiet || (i > 0 && k.size < tiny); stack.push(k); });
        for (const q of n.px) time[q] = n.t + (dist[q] % BIN) / BIN * step;
      }
    }
    // حواف الحروف الناعمة تظهر مع أقرب حبر لها
    for (let pass = 0; pass < 3; pass++) {
      const add = [];
      for (let i = W + 1; i < N - W - 1; i++) if (alpha[i] && time[i] < 0) { let t = -1; for (const o of near) if (time[i + o] >= 0 && (t < 0 || time[i + o] < t)) t = time[i + o]; if (t >= 0) add.push(i, t); }
      for (let k = 0; k < add.length; k += 2) time[add[k]] = add[k + 1];
    }
    const order = [];
    for (let i = 0; i < N; i++) if (alpha[i]) { if (time[i] < 0) time[i] = T; order.push(i); }
    order.sort((a, b) => time[a] - time[b]);
    const path = pen.map((p, i) => {
      let x = 0, y = 0, n = 0;
      for (let k = i - 3; k <= i + 3; k++) if (pen[k]?.run === p.run) { x += pen[k].x; y += pen[k].y; n++; }
      return { t: p.t, x: x / n, y: y / n, run: p.run };
    });
    return { order, time, path, total: T };
  }

  async function write(box, signal) {
    const span = $("span", box), nib = $(".nib", box), img = $("img", span), done = () => box.classList.add("is-in");
    if (!nib) return done();
    const cs = getComputedStyle(span), font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`, PAD = 34;
    try { await (img ? img.decode() : document.fonts.load(font, span.textContent)); } catch { /* يظهر التوقيع بالخط المتاح */ }
    if (signal.aborted) return;
    const b = box.getBoundingClientRect(), r = span.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    const cv = document.createElement("canvas"), W = cv.width = Math.round((r.width + PAD * 2) * dpr), H = cv.height = Math.round((r.height + PAD * 2) * dpr), g = cv.getContext("2d");
    g.scale(dpr, dpr);
    if (img) { const m = img.getBoundingClientRect(); g.drawImage(img, m.left - r.left + PAD, m.top - r.top + PAD, m.width, m.height); }
    else {
      const foot = span.appendChild(Object.assign(document.createElement("i"), { style: "display:inline-block;width:0;height:0" })), base = foot.getBoundingClientRect().bottom - r.top;
      foot.remove();
      g.font = font; g.direction = "rtl"; g.textAlign = "right"; g.fillStyle = cs.color;
      // كل كلمة في مكانها على الصفحة بالضبط، فلا يتحرك النص حين تنتهي الكتابة
      const node = span.firstChild, word = document.createRange(), text = node.data, end = /\S\s*$/.exec(text)?.index ?? 0;
      word.setStart(node, end); word.setEnd(node, end + 1);
      const last = word.getBoundingClientRect().top;
      for (const m of text.matchAll(/\S+/g)) {
        word.setStart(node, m.index); word.setEnd(node, m.index + m[0].length);
        const at = word.getBoundingClientRect();
        g.fillText(m[0], at.right - r.left + PAD, base + at.top - last + PAD);
      }
    }
    const src = g.getImageData(0, 0, W, H), alpha = new Uint8Array(W * H);
    for (let i = 0; i < alpha.length; i++) { const x = i % W, y = (i / W) | 0; alpha[i] = x && y && x < W - 1 && y < H - 1 ? src.data[i * 4 + 3] : 0; }
    const plan = penPlan(alpha, W, H, dpr);
    if (!plan || plan.order.length > alpha.length * .6) return done();     // صورة بلا خلفية شفافة: تظهر كما هي
    Object.assign(cv.style, { width: `${W / dpr}px`, height: `${H / dpr}px`, left: `${r.left - b.left - PAD}px`, top: `${r.top - b.top - PAD}px` });
    const out = g.createImageData(W, H), from = new Uint32Array(src.data.buffer), to = new Uint32Array(out.data.buffer), { order, time, path, total } = plan;
    g.clearRect(0, 0, W, H);
    box.append(cv);
    const place = (x, y) => { nib.style.transform = `translate(${(x / dpr + r.left - b.left - PAD - 42.5).toFixed(2)}px,${(y / dpr + r.top - b.top - PAD - 42.5).toFixed(2)}px) scaleX(-1)`; };
    const span_ms = clamp(total / dpr / .3, 2600, 4800), wide = innerWidth;
    let begin = 0, k = 0, n = 0;
    place(path[0].x, path[0].y);
    box.classList.add("is-writing");
    const end = () => { done(); box.classList.remove("is-writing"); cv.remove(); };
    const frame = (now) => {
      if (signal.aborted || innerWidth !== wide) return end();
      begin ||= now + 260;
      const p = clamp((now - begin) / span_ms), t = (p - Math.sin(p * 2 * Math.PI) / (2 * Math.PI) * .3) * total;
      if (k < order.length) { while (k < order.length && time[order[k]] <= t) { to[order[k]] = from[order[k]]; k++; } g.putImageData(out, 0, 0); }
      while (n < path.length - 2 && path[n + 1].t <= t) n++;
      const a = path[n], c = path[n + 1] || a, f = c === a ? 0 : clamp((t - a.t) / (c.t - a.t)), hop = a.run !== c.run && c.t - a.t > 6 * dpr ? Math.sin(f * Math.PI) * Math.min(12 * dpr, (c.t - a.t) * .5) : 0;
      place(a.x + (c.x - a.x) * f, a.y + (c.y - a.y) * f - hop);
      p < 1 ? requestAnimationFrame(frame) : end();
    };
    requestAnimationFrame(frame);
  }

  function init(again) {
    abort?.abort();
    abort = new AbortController();
    const { signal } = abort;
    const on = (el, ev, fn, o) => el?.addEventListener(ev, fn, { signal, ...o });
    const off = level() === "off", still = off || again, full = level() === "full";
    root.classList.toggle("still", off);
    const scene = {};
    const ready = (name) => scene[name] ||= (() => { const c = $(`canvas[data-scene=${name}]`); return c ? mount(c) : Promise.resolve(null); })();

    function watch(els, fn, threshold = .2) {
      if (still) return els.forEach(fn);
      const io = new IntersectionObserver((list) => list.forEach((en) => {
        if (en.isIntersecting) { io.unobserve(en.target); fn(en.target); }
      }), { threshold, rootMargin: "0px 0px -7% 0px" });
      els.forEach((el) => io.observe(el));
      signal.addEventListener("abort", () => io.disconnect());
    }
    $$(".blocks .rise,.steps .rise").forEach((el) => el.style.setProperty("--i", [...el.parentElement.children].indexOf(el)));
    watch($$(".rise"), (el) => el.classList.add("is-in"), .12);
    if (!off) watch($$(".live"), (el) => { el.classList.add("is-in"); setTimeout(() => el.classList.add("done"), 2600); }, .5);
    watch($$(".signature"), (el) => (still ? el.classList.add("is-in") : write(el, signal)), .7);
    watch($$(".court"), (el) => el.classList.add("is-in"), .25);

    /* ── الواجهة: القضية تميل الكفة، وقانونها يعيد التوازن ── */
    const hero = $(".hero"), slides = $$(".slide"), tabs = $$(".slide-tabs [data-object]"), pause = $(".pause");
    let auto = full && !again && tabs.length > 1, timer, seen = true;
    const show = (i, instant) => {
      keep.slide = i;
      slides.forEach((s, j) => { s.classList.toggle("is-on", i === j); i === j ? s.removeAttribute("aria-hidden") : s.setAttribute("aria-hidden", "true"); });
      tabs.forEach((t, j) => t.setAttribute("aria-pressed", i === j));
      const { object, law, page } = slides[i]?.dataset || {};
      if (object) ready("scales").then((s) => !signal.aborted && s?.api.set(object, instant, law, page));
    };
    const plan = () => {
      clearTimeout(timer);
      hero?.classList.toggle("is-auto", auto && seen && !document.hidden);
      if (auto && seen && !document.hidden) timer = setTimeout(() => { show((keep.slide + 1) % tabs.length); plan(); }, 12000);
    };
    const setAuto = (v) => { auto = v; if (pause) { pause.textContent = v ? pause.dataset.pause : pause.dataset.play; pause.setAttribute("aria-pressed", !v); } plan(); };
    if (slides.length) show(again ? Math.min(keep.slide, slides.length - 1) : 0, still);
    if (again && pause) setAuto(false);
    tabs.forEach((t, i) => on(t, "click", () => { show(i); setAuto(false); }));
    on(pause, "click", () => setAuto(!auto));
    on(document, "visibilitychange", plan);
    signal.addEventListener("abort", () => clearTimeout(timer));
    if (hero) {
      const io = new IntersectionObserver(([en]) => { seen = en.isIntersecting; plan(); }, { threshold: .25 });
      io.observe(hero);
      signal.addEventListener("abort", () => io.disconnect());
      if (!off) {
        on(hero, "pointermove", (ev) => { if (ev.pointerType === "mouse") stages.scales?.stage?.api.point(ev.clientX / innerWidth * 2 - 1, ev.clientY / innerHeight * 2 - 1); });
        on(hero, "pointerleave", () => stages.scales?.stage?.api.point(0, 0));
        on($(".model-scales"), "click", (ev) => {
          const r = ev.currentTarget.getBoundingClientRect(), mid = innerWidth > 1000 ? .275 : .5;
          stages.scales?.stage?.api.push((ev.clientX - r.left) / r.width < mid ? 1 : -1);
        });
      }
    }

    /* ── الدستور: صفحة واحدة تُقلب عند أول ظهور، والباقي بالضغط ── */
    const turn = () => stages.book?.stage?.api.next();
    on($(".turn"), "click", turn);
    on($(".model-book"), "click", turn);
    if (!off) on($(".model-book"), "pointermove", (ev) => { if (ev.pointerType === "mouse") stages.book?.stage?.api.point((ev.clientX / innerWidth - .5) * 2); });
    const book = ready("book");
    if (!still) watch($$(".model-book"), () => book.then((b) => !signal.aborted && b?.api.next()), .6);

    /* ── ملف القضية: قصته تُعرض وحدها، والضغط يعيدها ── */
    const desk = $(".model-file canvas") ? $(".model-file") : null;
    if (desk) {
      const folder = () => stages.file?.stage?.api;
      const file = ready("file");
      watch([desk], () => file.then((g) => !signal.aborted && (still ? g?.api.still() : g?.api.play())), .5);
      if (!off) {
        on(desk, "click", () => folder()?.replay());
        on(desk, "pointermove", (ev) => { if (ev.pointerType === "mouse") folder()?.point((ev.clientX / innerWidth - .5) * 2); });
      }
    }

    /* ── لمعة النحاس على اليافطة ── */
    const door = $(".door"), plaque = $(".plaque");
    if (!off) on(door, "pointermove", (ev) => {
      const r = plaque.getBoundingClientRect();
      plaque.style.setProperty("--mx", ((ev.clientX - r.left) / r.width * 100).toFixed(1) + "%");
      plaque.style.setProperty("--my", ((ev.clientY - r.top) / r.height * 100).toFixed(1) + "%");
    });

    /* ── التمرير ── */
    const links = $$(".nav a:not(.btn)"), targets = links.map((a) => $(a.getAttribute("href"))), up = $(".to-top"), quick = $(".quick");
    let queued = false, lastY = scrollY, settle;
    const onScroll = () => {
      queued = false;
      const vh = innerHeight, y = scrollY;
      up.classList.toggle("is-up", y > vh * .8);
      quick?.classList.toggle("is-up", y > vh * .6);
      up.style.setProperty("--p", clamp(y / Math.max(1, root.scrollHeight - vh)).toFixed(3));
      if (!off) {
        up.style.setProperty("--tilt", clamp((y - lastY) * .35, -17, 17).toFixed(1) + "deg");
        clearTimeout(settle);
        settle = setTimeout(() => up.style.setProperty("--tilt", "0deg"), 130);
      }
      lastY = y;
      if (plaque && !off && !matchMedia("(hover:hover)").matches) {
        const r = plaque.getBoundingClientRect();
        if (r.top < vh && r.bottom > 0) plaque.style.setProperty("--mx", clamp(1 - r.top / vh) * 110 - 5 + "%");
      }
      let here = 0;
      targets.forEach((s, i) => { if (s && s.getBoundingClientRect().top < vh * .42) here = i; });
      links.forEach((a, i) => a.classList.toggle("is-here", i === here));
    };
    on(window, "scroll", () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } }, { passive: true });
    on(window, "resize", onScroll);
    onScroll();

    /* ── القائمة على الموبايل ── */
    const menu = $(".menu"), nav = $(".nav"), menuText = menu.textContent;
    const toggle = (open) => {
      nav.classList.toggle("is-open", open);
      menu.setAttribute("aria-expanded", open);
      menu.textContent = open ? menu.dataset.close : menuText;
      document.body.style.overflow = open ? "hidden" : "";
    };
    on(menu, "click", () => toggle(!nav.classList.contains("is-open")));
    on(nav, "click", (ev) => { if (ev.target.closest("a")) toggle(false); });
    on(document, "keydown", (ev) => { if (ev.key === "Escape" && nav.classList.contains("is-open")) { toggle(false); menu.focus(); } });

    /* ── الخدمات ── */
    const groups = $$(".switch button");
    const pickGroup = (g) => {
      keep.group = g;
      groups.forEach((b) => b.setAttribute("aria-pressed", b.dataset.group === g));
      $$(".cards").forEach((c) => { c.hidden = c.dataset.group !== g; });
    };
    groups.forEach((b) => on(b, "click", () => pickGroup(b.dataset.group)));
    if (again && groups.some((b) => b.dataset.group === keep.group)) pickGroup(keep.group);

    const form = $(".ask"), topic = $("#f-topic");
    const setWho = (company) => { const r = $$("[name=who]", form || document).find((x) => (x.dataset.who === "b") === company); if (r) r.checked = true; };
    $$("[data-topic]").forEach((a) => on(a, "click", () => { if (topic) topic.value = a.dataset.topic; setWho(a.closest(".cards").dataset.group === "b"); }));

    /* ── الأسئلة: لكل سؤال كتابه على الرف ── */
    const qas = $$(".qa"), tomes = $$(".tome");
    const open = (i) => {
      keep.qa = i;
      qas.forEach((q, j) => { q.classList.toggle("is-open", i === j); $("button", q).setAttribute("aria-expanded", i === j); });
      tomes.forEach((t, j) => t.classList.toggle("is-out", i === j));
    };
    qas.forEach((q, i) => on($("button", q), "click", () => open(q.classList.contains("is-open") ? -1 : i)));
    tomes.forEach((t, i) => on(t, "click", () => open(i)));
    if (qas.length) again ? open(Math.min(keep.qa, qas.length - 1)) : watch([$(".shelf")], () => open(0), .4);

    /* ── النموذج: الطلب يصل إلى صفحة المكتب. وفي النسخة الثابتة تُجهَّز الرسالة ويرسلها الزائر عبر واتساب ── */
    let sending = false;
    on(form, "submit", async (ev) => {
      ev.preventDefault();
      if (sending) return;
      const note = $(".form-note", form), { wa, mail, api } = form.dataset, say = JSON.parse(form.dataset.say), v = (n) => form.elements[n]?.value.trim() || "";
      const bad = [["name", !v("name")], ["tel", v("tel").replace(/[^\d٠-٩]/g, "").length < 7]].filter(([n, b]) => { form.elements[n].setAttribute("aria-invalid", b); return b; });
      if (bad.length) { note.textContent = bad[0][0] === "name" ? say.needName : say.needPhone; form.elements[bad[0][0]].focus(); return; }
      const text = ["السلام عليكم، أطلب حجز استشارة.", `الاسم: ${v("name")} (${v("who")})`, `الهاتف: ${v("tel")}`, `الموضوع: ${v("topic")}`, v("how") && `طريقة الاستشارة: ${v("how")}`, v("msg") && `\n${v("msg")}`].filter(Boolean).join("\n");
      const waLink = wa && `https://wa.me/${wa}?text=${encodeURIComponent(text)}`;
      const done = (no) => {
        const page = $("template.done", form).content.cloneNode(true), copy = $(".wa-copy", page), ref = $(".ref", page);
        if (copy) copy.href = waLink;
        if (no) ref.append(`${say.ref}: `, Object.assign(document.createElement("b"), { textContent: Number(no).toLocaleString("ar-EG", { useGrouping: false }) })); else ref.remove();
        form.replaceChildren(page);
        form.tabIndex = -1; form.focus({ preventScroll: true });
        if (form.getBoundingClientRect().top < 0) form.scrollIntoView({ block: "center" });
      };
      if (api === "preview") return done(1);
      if (api) {
        const btn = $("[type=submit]", form);
        sending = btn.disabled = true; note.textContent = "";
        try {
          const r = await fetch(api, { method: "POST", headers: { "Content-Type": "application/json", "X-Form": "1" }, body: JSON.stringify(Object.fromEntries(["name", "tel", "who", "topic", "how", "msg", "site"].map((n) => [n, v(n)]))) });
          const data = await r.json().catch(() => ({}));
          if (r.ok) return done(data.no);
          note.textContent = data.error || say.failed;
          if (r.status < 500) return;
        } catch { note.textContent = say.failed; } finally { sending = btn.disabled = false; }
        if (wa) note.append(" ", Object.assign(document.createElement("a"), { href: waLink, target: "_blank", rel: "noopener", className: "textlink", textContent: "أرسله عبر واتساب" }));
        return;
      }
      if (wa) window.open(waLink, "_blank", "noopener");
      else if (mail) location.href = `mailto:${mail}?subject=${encodeURIComponent(v("topic"))}&body=${encodeURIComponent(text)}`;
      else { note.textContent = "الإرسال غير مفعّل بعد: أضف رقم واتساب أو بريدًا من لوحة التحكم."; return; }
      note.textContent = wa ? "فُتح واتساب ورسالتك جاهزة للإرسال." : "فُتح برنامج البريد ورسالتك جاهزة للإرسال.";
    });

    /* ── داخل لوحة التحكم: الضغط على أي كلمة يفتح خانتها ── */
    if (root.dataset.preview && parent !== window) {
      on(document, "click", (ev) => {
        const a = ev.target.closest("a");
        if (a && !a.getAttribute("href").startsWith("#")) ev.preventDefault();
        const sec = ev.target.closest("[data-edit]");
        const word = ev.target.closest("a,button,label,legend,h1,h2,h3,p,li,dt,dd,small,strong,b,span,option") || ev.target;
        const live = ev.target.closest("button,input,select,textarea,label,canvas") || (a && a.getAttribute("href").startsWith("#") && !a.matches(".btn,.brand"));
        if (sec && !live) parent.postMessage({ edit: sec.dataset.edit, text: word.children.length > 3 ? "" : word.textContent.trim().slice(0, 600) }, location.origin);
      });
    }
  }

  // تستخدمها لوحة التحكم لتحديث المعاينة دون إعادة تحميل الصفحة
  async function swap(html) {
    const d = new DOMParser().parseFromString(html, "text/html");
    const fonts = $("#fonts"), next = d.getElementById("fonts").getAttribute("href");
    if (fonts.getAttribute("href") !== next) await new Promise((r) => { fonts.onload = fonts.onerror = r; setTimeout(r, 2500); fonts.setAttribute("href", next); });
    $("#theme").textContent = d.getElementById("theme").textContent;
    for (const n of ["data-motion", "data-tone"]) {
      const v = d.documentElement.getAttribute(n);
      v === null ? root.removeAttribute(n) : root.setAttribute(n, v);
    }
    if (d.querySelector("[data-scene]") && !window.LawScene) return location.reload();
    document.body.innerHTML = d.body.innerHTML;
    init(true);
  }

  // تنقل المعاينة إلى القسم الجاري تعديله
  function focus(id, index) {
    const sec = document.getElementById(id);
    if (!sec) return;
    let target = sec;
    if (id === "top" && index >= 0) $$(".slide-tabs [data-object]")[index]?.click();
    if (id === "faq" && index >= 0) { const b = $$(".qa button")[index]; if (b?.getAttribute("aria-expanded") === "false") b.click(); }
    if (id === "areas" && index >= 0) {
      const card = $(`.card[data-i="${index}"]`);
      if (card) { $(`.switch [data-group="${card.parentElement.dataset.group}"]`)?.click(); target = card; }
    }
    const r = target.getBoundingClientRect();
    if (index === undefined || r.top < 80 || r.top > innerHeight * .75) scrollTo({ top: scrollY + r.top - (target === sec ? 60 : 140), behavior: "smooth" });
  }

  window.Site = { swap, focus };
  init(false);
})();
