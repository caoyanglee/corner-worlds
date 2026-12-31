// These pages work from disk, too. There are no analytics calls or remote fonts.
(() => {
  "use strict";
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const root = document.documentElement;
  const zh = root.lang === "zh-Hans";
  const t = (a, b) => (zh ? a : b);
  const localeMenu = $(".locale");
  const appearance = $(".appearance");
  const params = new URLSearchParams(location.search);
  let targetID = location.hash.slice(1);
  let currentTopic = "";
  let explicitView = params.get("view") === "day" || params.get("view") === "night";
  const pageLinks = $$('a[href*=".html"]').map((a) => [a, a.getAttribute("href")]);
  const systemMode = matchMedia("(prefers-color-scheme: dark)");
  const mastHeight = () => $(".mast").getBoundingClientRect().height;

  // Carry over appearance and the current article, never a search term.
  function updateLinks() {
    for (const [a, original] of pageLinks) {
      const [path, hash = ""] = original.split("#");
      const language = a.hasAttribute("data-lang");
      const query = new URLSearchParams();
      if (explicitView) query.set("view", root.dataset.mode);
      if (language && currentTopic) query.set("topic", currentTopic);
      const part = language ? targetID : hash;
      a.setAttribute("href", path + (query.toString() ? "?" + query : "") + (part ? "#" + part : ""));
    }
  }
  function changeFragment(id) {
    targetID = id;
    updateLinks();
    // Some browsers only allow a fragment change in file previews.
    try {
      const url = new URL(location.href);
      url.hash = id;
      if (url.protocol !== "file:") {
        if (explicitView) url.searchParams.set("view", root.dataset.mode);
        if (currentTopic) url.searchParams.set("topic", currentTopic);
        else url.searchParams.delete("topic");
      }
      history.replaceState(null, "", url);
    } catch {
      /* Native anchors still work if history is unavailable. */
    }
  }
  function paint(mode) {
    root.dataset.mode = mode;
    const action = mode === "night" ? t("切换到白天", "Switch to day") : t("切换到夜晚", "Switch to night");
    appearance.setAttribute("aria-label", action);
    appearance.title = action;
    updateLinks();
  }
  paint(root.dataset.mode);
  appearance.addEventListener("click", () => {
    explicitView = true;
    paint(root.dataset.mode === "night" ? "day" : "night");
    if (location.protocol !== "file:") changeFragment(targetID);
  });
  systemMode.addEventListener("change", (evt) => {
    if (!explicitView) paint(evt.matches ? "night" : "day");
  });
  function closeLanguages(evt) {
    if (!localeMenu.contains(evt.target)) localeMenu.open = false;
  }
  document.addEventListener("click", closeLanguages);
  document.addEventListener("focusin", closeLanguages);
  document.addEventListener("keydown", (evt) => {
    if (evt.key === "Escape" && localeMenu.open) {
      localeMenu.open = false;
      $("summary", localeMenu).focus();
    }
  });
  $$(".copy-email").forEach((btn) => {
    let timer;
    const mail = $(".address-link", btn.parentElement);
    const alert = $(".notice", btn.parentElement);
    btn.addEventListener("click", async () => {
      let success = false;
      const text = mail.textContent.trim();
      try {
        await navigator.clipboard.writeText(text);
        success = true;
      } catch {
        const selected = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(mail);
        selected.removeAllRanges();
        selected.addRange(range);
        try {
          success = document.execCommand("copy");
        } catch {}
        if (success) selected.removeAllRanges();
      }
      btn.classList.toggle("done", success);
      alert.textContent = success
        ? t("邮箱已复制", "Email copied")
        : t("已选中，请手动复制", "Selected. Copy the address manually.");
      clearTimeout(timer);
      timer = setTimeout(() => {
        btn.classList.remove("done");
        alert.textContent = "";
      }, 2500);
    });
  });

  if (document.body.classList.contains("privacy")) {
    const rows = $$(".contents nav a").map((a) => [a, document.getElementById(a.hash.slice(1))]);
    const updatePosition = () => {
      const top = mastHeight();
      const atBottom = scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
      let active = rows[0];
      for (const pair of rows) if (pair[1].getBoundingClientRect().top <= top + 66 || atBottom) active = pair;
      // Several anchors may lead to the same final scroll position.
      // Keep the chosen heading selected as long as it remains visible.
      const chosen = rows.find(([a]) => a.hash === location.hash);
      if (atBottom && chosen) {
        const y = $("h2", chosen[1]).getBoundingClientRect().top;
        if (y >= top - 1 && y < innerHeight - 20) active = chosen;
      }
      for (const [a, section] of rows) {
        if (section === active[1]) a.setAttribute("aria-current", "location");
        else a.removeAttribute("aria-current");
      }
      const next = scrollY > 100 ? active[1].id : "";
      if (targetID !== next) {
        targetID = next;
        updateLinks();
      }
    };
    addEventListener("scroll", updatePosition, { passive: true });
    addEventListener("resize", updatePosition);
    addEventListener("hashchange", updatePosition);
    addEventListener("pageshow", updatePosition);
    updatePosition();
    $(".print-page").addEventListener("click", () => window.print());
    return;
  }

  // A highlight rectangle in native screenshot pixels, shared across locales.
  const highlights = {
    "find-window": [46, 831, 221, 61],
    "click-through": [242, 612, 218, 75],
    resize: [48, 478, 661, 130],
    "start-focus": [49, 716, 660, 89],
    seasons: [48, 335, 661, 139],
    switch: [47, 238, 182, 71],
    motion: [494, 612, 216, 75],
    hide: [203, 56, 68, 60],
    restore: [647, 655, 144, 55],
    included: [426, 574, 587, 80],
  };
  const dialog = $("#screenshot");
  const frame = $(".shot", dialog);
  for (const a of $$(".guide")) {
    a.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !dialog.showModal) return;
      event.preventDefault();
      const purchase = a.getAttribute("href").endsWith("purchase.webp");
      const [w, h] = purchase ? [1440, 900] : [756, 928];
      const [x, y, width, height] = highlights[a.dataset.guide];
      dialog.classList.toggle("purchase", purchase);
      $("#guide-title").textContent = a.dataset.title;
      $("#guide-caption").textContent = a.dataset.caption;
      const example = $("img", frame);
      example.src = a.getAttribute("href");
      example.alt = purchase
        ? t("主题库内的购买弹窗", "Purchase sheet in the theme library")
        : t("桌角小世界的菜单栏设置", "Corner Worlds menu bar controls");
      Object.assign($("span", frame).style, {
        left: (100 * x) / w + "%",
        top: (100 * y) / h + "%",
        width: (100 * width) / w + "%",
        height: (100 * height) / h + "%",
      });
      dialog.showModal();
      dialog.scrollTop = 0;
    });
  }
  $("#dismiss").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (e) => {
    const r = dialog.getBoundingClientRect();
    if (
      e.target === dialog &&
      (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
    )
      dialog.close();
  });

  const topics = $$(".topic");
  const topicsBlock = $(".categories");
  const list = $("#questions");
  const all = $$(".question");
  const byID = new Map(all.map((item) => [item.id, item]));
  const query = $("#query");
  const widget = $(".searchbox");
  const clear = $(".clear");
  const box = $("#suggestions");
  const title = $("#faq-title");
  const normal = title.textContent;
  const reset = $("#reset");
  const expand = $("#expand");
  const more = $("#more");
  const empty = $("#no-matches");
  const status = $("#results-live");
  const simplify = (s) =>
    s
      .normalize("NFKC")
      .toLowerCase()
      .replace(/[+?？!！,，。·\s_-]+/g, " ")
      .trim();
  const index = all.map((el) => ({
    el,
    heading: $("summary", el).textContent.trim(),
    q: simplify($("summary", el).textContent),
    aliases: simplify(el.dataset.keywords),
    a: simplify($(".answer", el).textContent),
  }));
  const initialCount = 7;
  let showAll = false,
    visible = [],
    matches = [],
    highlighted = -1,
    composing = false;

  function search(value) {
    const parts = value.split(" ").filter(Boolean);
    const ranked = [];
    for (const item of index) {
      let score = 0;
      for (const part of parts) {
        const points = item.q.includes(part)
          ? 8
          : item.aliases.includes(part)
            ? 5
            : item.a.includes(part)
              ? 1
              : 0;
        if (!points) {
          score = 0;
          break;
        }
        score += points;
      }
      if (score) ranked.push({ item, score });
    }
    return ranked.sort((a, b) => b.score - a.score).map((r) => r.item);
  }
  function updateExpand() {
    const expanded = visible.length && visible.every((el) => el.open);
    const label = expanded ? t("全部收起", "Collapse all") : t("全部展开", "Expand all");
    $("span", expand).textContent = label;
    expand.setAttribute("aria-label", label);
    expand.title = label;
    expand.hidden = !visible.length;
  }
  function closeSuggestions() {
    query.removeAttribute("aria-activedescendant");
    query.setAttribute("aria-expanded", "false");
    box.hidden = true;
    highlighted = -1;
  }
  function suggestions() {
    const value = simplify(query.value);
    closeSuggestions();
    if (!value || document.activeElement !== query || composing) return;
    box.replaceChildren();
    const options = matches.slice(0, 4);
    if (!options.length) {
      const row = document.createElement("span");
      row.setAttribute("role", "option");
      row.setAttribute("aria-disabled", "true");
      row.textContent = t(
        "没有匹配的问题，试试「购买」或「专注」。",
        "No matches. Try “purchase” or “focus”.",
      );
      box.append(row);
    }
    for (const [j, item] of options.entries()) {
      const row = document.createElement("div");
      row.setAttribute("role", "option");
      row.setAttribute("aria-selected", "false");
      row.id = "suggestion-" + j;
      row.textContent = item.heading;
      row.addEventListener("mousedown", (e) => e.preventDefault());
      row.addEventListener("click", () => jump(item.el));
      box.append(row);
    }
    query.setAttribute("aria-expanded", "true");
    box.hidden = false;
  }
  function render() {
    const value = simplify(query.value);
    const active = topics.find((b) => b.dataset.filter === currentTopic);
    const filtering = Boolean(active || value);
    title.textContent = value
      ? t("搜索结果", "Search results")
      : active
        ? $(".topic-name", active).textContent
        : normal;
    $(".section-head .leaf").hidden = filtering;
    reset.hidden = !filtering;
    for (const b of topics) b.setAttribute("aria-pressed", String(active === b));
    $("kbd", widget).hidden = !!query.value;
    clear.hidden = !query.value;
    matches = value ? search(value) : [];
    visible = value
      ? matches.map((item) => item.el)
      : active
        ? all.filter((el) => el.dataset.topic === currentTopic)
        : showAll
          ? all
          : all.slice(0, initialCount);
    for (const item of all) {
      item.hidden = !visible.includes(item);
      if (item.hidden) item.open = false;
    }
    const order = value ? [...visible, ...all.filter((el) => el.hidden)] : all;
    // Move nodes only when ranking changes, preserving native details controls.
    order.forEach((item, j) => {
      if (list.children[j] !== item) list.insertBefore(item, list.children[j] || null);
    });
    empty.hidden = !!visible.length;
    more.hidden = filtering || showAll || all.length <= initialCount;
    updateExpand();
    status.textContent = t(
      "共 " + visible.length + " 个问题",
      visible.length + (visible.length === 1 ? " question" : " questions"),
    );
    updateLinks();
  }
  function showTopic(key, go = true) {
    currentTopic = key;
    showAll = false;
    query.value = "";
    closeSuggestions();
    all.forEach((item) => (item.open = false));
    render();
    changeFragment("");
    if (go) {
      const y = topicsBlock.getBoundingClientRect().top;
      const room = $("#questions").getBoundingClientRect().top + 200;
      if (y < mastHeight() + 5 || room > innerHeight) topicsBlock.scrollIntoView({ block: "start" });
      title.focus({ preventScroll: true });
    }
  }
  function jump(item) {
    closeSuggestions();
    if (!visible.includes(item) || simplify(query.value)) {
      currentTopic = "";
      showAll = all.indexOf(item) >= initialCount;
      query.value = "";
      render();
    }
    item.open = true;
    changeFragment(item.id);
    $("summary", item).focus({ preventScroll: true });
    item.scrollIntoView({ block: "start" });
    updateExpand();
  }
  function searchChanged() {
    if (composing) return;
    currentTopic = "";
    showAll = false;
    changeFragment("");
    render();
    suggestions();
  }
  for (const el of all)
    el.addEventListener("toggle", () => {
      updateExpand();
      if (!el.hidden && el.open && document.activeElement === $("summary", el)) changeFragment(el.id);
      else if (!el.open && targetID === el.id) changeFragment("");
    });
  for (const btn of topics)
    btn.addEventListener("click", () =>
      showTopic(currentTopic === btn.dataset.filter ? "" : btn.dataset.filter),
    );
  more.addEventListener("click", () => {
    showAll = true;
    render();
    const next = $("summary", visible[initialCount]);
    next.focus({ preventScroll: true });
    next.scrollIntoView({ block: "nearest" });
  });
  reset.addEventListener("click", () => {
    showTopic("", false);
    showAll = true;
    render();
    title.focus({ preventScroll: true });
    title.scrollIntoView({ block: "nearest" });
  });
  expand.addEventListener("click", () => {
    const state = !visible.every((el) => el.open);
    if (state && !showAll && !currentTopic && !simplify(query.value)) {
      showAll = true;
      render();
    }
    for (const item of visible) item.open = state;
    if (!state) changeFragment("");
    updateExpand();
  });
  function clearSearch() {
    query.value = "";
    searchChanged();
    query.focus();
  }
  clear.addEventListener("click", clearSearch);
  $(".again").addEventListener("click", clearSearch);
  query.addEventListener("compositionstart", () => {
    composing = true;
  });
  query.addEventListener("compositionend", () => {
    composing = false;
    searchChanged();
  });
  query.addEventListener("input", searchChanged);
  query.addEventListener("focus", suggestions);
  for (const type of ["focusin", "click"])
    document.addEventListener(type, (e) => {
      if (!widget.contains(e.target)) closeSuggestions();
    });
  query.addEventListener("keydown", (e) => {
    if (e.isComposing || composing) return;
    const count = Math.min(4, matches.length);
    if (e.key === "Escape") {
      e.preventDefault();
      if (query.value) clearSearch();
      else query.blur();
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (count) jump(matches[Math.max(highlighted, 0)].el);
      else if (query.value) {
        closeSuggestions();
        title.focus({ preventScroll: true });
        title.scrollIntoView({ block: "center" });
      }
    } else if ((e.key === "ArrowDown" || e.key === "ArrowUp") && count) {
      e.preventDefault();
      if (box.hidden) suggestions();
      const step = e.key === "ArrowDown" ? 1 : -1;
      highlighted = highlighted === -1 ? (step === 1 ? 0 : count - 1) : (highlighted + step + count) % count;
      Array.from(box.children).forEach((el, j) =>
        el.setAttribute("aria-selected", String(j === highlighted)),
      );
      const row = box.children[highlighted];
      query.setAttribute("aria-activedescendant", row.id);
      row.scrollIntoView({ block: "nearest" });
    } else if (e.key === "Tab") closeSuggestions();
  });
  document.addEventListener("keydown", (e) => {
    if (
      !dialog.open &&
      e.key === "/" &&
      !e.metaKey &&
      !e.ctrlKey &&
      !e.altKey &&
      !e.isComposing &&
      e.target !== query
    ) {
      e.preventDefault();
      query.focus();
      query.select();
      widget.scrollIntoView({ block: "center" });
    }
  });
  for (const a of $$('a[href^="#"]')) {
    a.addEventListener("click", (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const id = a.hash.slice(1);
      if (byID.has(id)) {
        e.preventDefault();
        jump(byID.get(id));
      } else {
        targetID = id;
        updateLinks();
      }
    });
  }
  const followHash = () => {
    const item = byID.get(location.hash.slice(1));
    if (item) jump(item);
  };
  if (topics.some((btn) => btn.dataset.filter === params.get("topic"))) currentTopic = params.get("topic");
  render();
  if (byID.has(targetID)) followHash();
  else if (currentTopic && !targetID) topicsBlock.scrollIntoView({ block: "start" });
  addEventListener("hashchange", followHash);
})();
