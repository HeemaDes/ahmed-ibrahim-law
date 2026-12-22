(() => {
  "use strict";
  const root = document.documentElement;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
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
    $$(".blocks .rise,.deeds .rise").forEach((el) => el.style.setProperty("--i", [...el.parentElement.children].indexOf(el)));
    watch($$(".rise"), (el) => el.classList.add("is-in"), .12);
    if (!off) watch($$(".live"), (el) => { el.classList.add("is-in"); setTimeout(() => el.classList.add("done"), 2600); }, .5);
    watch($$(".signature"), (el) => el.classList.add("is-in"), .7);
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

    /* ── الدستور: صفحاته تُقلب مع التمرير أو بالضغط ── */
    let hands = off || again;
    const turn = () => { hands = true; stages.book?.stage?.api.next(); };
    on($(".turn"), "click", turn);
    on($(".model-book"), "click", turn);
    if (!off) on($(".model-book"), "pointermove", (ev) => { if (ev.pointerType === "mouse") stages.book?.stage?.api.point((ev.clientX / innerWidth - .5) * 2); });
    ready("book");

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

    /* ── درج المحكمة: النور يصعد درجة درجة، وكل أيقونة تتحرك حين يصلها ── */
    watch($$(".stairs"), async (stairs) => {
      stairs.classList.add("is-in");
      if (off) return;
      if (!still) await sleep(950);
      for (const li of stairs.children) {
        if (signal.aborted) return;
        li.classList.add("live");
        if (!still) { li.classList.add("is-in"); setTimeout(() => li.classList.add("done"), 2600); await sleep(800); }
      }
    }, .3);

    /* ── لمعة النحاس على اليافطة ── */
    const door = $(".door"), plaque = $(".plaque");
    if (!off) on(door, "pointermove", (ev) => {
      const r = plaque.getBoundingClientRect();
      plaque.style.setProperty("--mx", ((ev.clientX - r.left) / r.width * 100).toFixed(1) + "%");
      plaque.style.setProperty("--my", ((ev.clientY - r.top) / r.height * 100).toFixed(1) + "%");
    });

    /* ── التمرير ── */
    const links = $$(".nav a:not(.btn)"), targets = links.map((a) => $(a.getAttribute("href"))), about = $(".about"), up = $(".to-top"), quick = $(".quick");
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
      if (about && !hands) {
        const r = about.getBoundingClientRect();
        if (r.top < vh && r.bottom > 0) stages.book?.stage?.api.progress((vh * .42 - r.top) / (r.height * .62));
      }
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

    /* ── صيغ التعاقد: علامة بالقلم ثم ختم الشمع ── */
    $$(".deed").forEach((deed) => {
      const picked = () => $$("input:checked", deed).map((x) => x.value);
      on(deed, "change", () => deed.classList.toggle("is-sealed", picked().length > 0));
      on($("[data-engage]", deed), "click", () => {
        if (!form) return;
        const label = "عرض أتعاب: " + deed.dataset.title;
        if (![...topic.options].some((o) => o.value === label)) topic.add(new Option(label, label));
        topic.value = label;
        setWho($("header small", deed).textContent.includes("شرك"));
        const msg = form.elements.msg, list = picked();
        if (list.length && (!msg.value.trim() || msg.value.startsWith("المطلوب: "))) msg.value = "المطلوب: " + list.join("، ");
      });
    });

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
        const live = ev.target.closest("button,input,select,textarea,label,canvas") || (a && !a.matches(".btn,.brand"));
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
