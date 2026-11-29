(function () {
  "use strict";

  var books = (window.PURNAMA_BOOKS || []).slice().sort(function (a, b) {
    return a.order - b.order;
  });
  var slug = new URLSearchParams(location.search).get("b");
  var book = books.filter(function (b) { return b.slug === slug; })[0];

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  };
  var esc = function (value) {
    return String(value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  };

  var store = {
    get: function (key, fallback) {
      try {
        var raw = localStorage.getItem("purnama." + key);
        return raw === null ? fallback : JSON.parse(raw);
      } catch (e) {
        return fallback;
      }
    },
    set: function (key, value) {
      try {
        localStorage.setItem("purnama." + key, JSON.stringify(value));
      } catch (e) {}
    }
  };

  var DEFAULTS = { theme: "paper", size: 19, measure: 34, leading: 1.75, font: "serif" };
  var settings = Object.assign({}, DEFAULTS, store.get("settings", {}));
  var progress = store.get("progress", {});
  var saved = progress[slug] || {};
  var pct = Math.max(0, Math.min(100, Number(saved.pct) || 0));

  var frame = $("#bookFrame");
  var side = $("#side");
  var sideContent = $("#sideContent");
  var sideBackdrop = $("#sideBackdrop");
  var searchBar = $("#searchBar");
  var searchInput = $("#searchInput");
  var settingsPanel = $("#settings");
  var toastEl = $("#toast");

  var win = null;
  var doc = null;
  var tocHeads = [];
  var activeHeading = -1;
  var currentTab = "toc";
  var pendingRestore = pct > 0 ? pct : null;
  var finished = false;
  var lastActivity = Date.now();
  var saveTimer = null;

  function toast(message) {
    toastEl.textContent = message;
    toastEl.classList.add("show");
    clearTimeout(toast._timer);
    toast._timer = setTimeout(function () { toastEl.classList.remove("show"); }, 2200);
  }

  function duration(minutes) {
    var m = Number(minutes) || 0;
    if (m >= 120) return Math.round(m / 60) + " jam";
    return Math.round(m) + " mnt";
  }

  function frameURL() {
    var q = new URLSearchParams({
      size: settings.size,
      measure: settings.measure,
      leading: settings.leading,
      theme: settings.theme,
      font: settings.font
    });
    return book.file + "?" + q.toString();
  }

  function reloadFrame(keepPct) {
    pendingRestore = keepPct == null ? pct : keepPct;
    frame.src = frameURL();
  }

  function applyChrome() {
    document.body.dataset.theme = settings.theme;
  }

  function applyLive() {
    applyChrome();
    if (!doc) {
      reloadFrame(pct);
      return;
    }
    var root = doc.documentElement;
    root.style.setProperty("--book-size", settings.size + "px");
    root.style.setProperty("--book-measure", settings.measure + "em");
    root.style.setProperty("--book-leading", String(settings.leading));
    root.dataset.theme = settings.theme;
    root.dataset.font = settings.font;
  }

  function keepPosition() {
    if (!doc || !win) return;
    var keep = pct;
    requestAnimationFrame(function () {
      var max = doc.documentElement.scrollHeight - win.innerHeight;
      if (max > 0) win.scrollTo(0, keep / 100 * max);
    });
  }

  function setPct(next) {
    pct = Math.max(0, Math.min(100, Number(next) || 0));
    $("#rPct").textContent = Math.round(pct) + "%";
    $("#footBar").style.width = pct + "%";
    if (pct >= 97 && !finished) {
      finished = true;
      toast("Selesai — selamat. Buku ini sudah kamu tamatkan.");
    }
    document.title = Math.round(pct) + "% · " + book.title + " — Membaca Buku Purnama";
  }

  function saveProgress() {
    if (!doc) return;
    var all = store.get("progress", {});
    var cur = all[slug] || {};
    cur.pct = Math.round(pct * 10) / 10;
    cur.ts = Date.now();
    if (pct >= 97) cur.done = true;
    else delete cur.done;
    all[slug] = cur;
    store.set("progress", all);
    saved = cur;
  }

  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveProgress, 350);
  }

  function onScroll() {
    if (!doc || !win) return;
    lastActivity = Date.now();
    var y = win.pageYOffset || doc.documentElement.scrollTop || 0;
    var max = doc.documentElement.scrollHeight - win.innerHeight;
    setPct(max > 0 ? (y / max) * 100 : 0);
    highlightToc(y);
    scheduleSave();
  }

  function restoreScroll() {
    if (!doc || !win) return;
    var target = pendingRestore;
    pendingRestore = null;
    if (target == null) target = pct;
    if (target <= 0) return;
    var max = doc.documentElement.scrollHeight - win.innerHeight;
    if (max > 0) {
      win.scrollTo(0, Math.max(0, target / 100 * max));
      setPct(target);
    }
  }

  function limitedMode() {
    doc = null;
    win = null;
    $("#limitedNote").hidden = false;
    $$(".needs-server").forEach(function (el) { el.hidden = true; });
  }

  var PLATES = {
    enchiridion: "Pilar Yunani, amphora, laurel, dan lampu minyak",
    meditations: "Karang laurel, lengkungan Romawi, dan gulungan",
    tao: "Bambu, gunung berkabut, dan perahu di sungai",
    walden: "Danau, kabin kayu, dan pohon pinus",
    russell: "Burung hantu, tumpukan buku, dan lampu baca",
    confession: "Gereja Rusia di tengah ladang gandum",
    siddhartha: "Pohon bodhi, perahu, dan bunga teratai",
    seneca: "Tablet lilin, gulungan, dan lampu Romawi",
    discourses: "Amfiteater Yunani dan seorang pembicara",
    notes: "Lampu jalan Petersburg, salju, dan lengkungan jembatan",
    dorian: "Cermin berlapis emas, mawar, dan belati",
    chairil: "Mesin tik, bulan, dan atap Jakarta",
    madilog: "Peta Nusantara, kompas, dan buku terbuka",
    "aksi-massa": "Massa dan spanduk di depan gedung kolonial",
    gerpolek: "Jalan hutan, peta, dan kompas"
  };

  function injectPlate() {
    if (!doc || !doc.body || doc.querySelector(".plate")) return;
    var motif = PLATES[slug];
    var header = doc.querySelector(".book-title");
    if (!motif || !header) return;
    var fig = doc.createElement("figure");
    fig.className = "plate";
    var img = doc.createElement("img");
    img.src = "../assets/art/" + slug + ".svg";
    img.alt = "Ilustrasi " + (book ? book.title : slug) + ": " + motif;
    img.width = 1200;
    img.height = 675;
    var cap = doc.createElement("figcaption");
    cap.textContent = motif;
    fig.appendChild(img);
    fig.appendChild(cap);
    header.insertAdjacentElement("afterend", fig);
  }

  function onFrameLoad() {
    try {
      win = frame.contentWindow;
      doc = frame.contentDocument;
      if (!doc || !doc.body) throw new Error("no document");
    } catch (e) {
      limitedMode();
      return;
    }

    $("#limitedNote").hidden = true;
    win.addEventListener("scroll", onScroll, { passive: true });
    win.addEventListener("pointerdown", function () { lastActivity = Date.now(); }, { passive: true });
    doc.addEventListener("keydown", handleKey);

    applyLive();
    injectPlate();
    buildToc();
    setPct(pct);
    setTimeout(restoreScroll, 80);
    setTimeout(function () {
      restoreScroll();
      onScroll();
    }, 420);
  }

  function headingText(head) {
    return (head.textContent || "").replace(/\s+/g, " ").trim();
  }

  function buildToc() {
    if (!doc) return;
    tocHeads = $$("h1, h2, h3", doc).filter(function (h) {
      return !h.closest(".book-title");
    });
    if (!tocHeads.length) {
      sideContent.innerHTML = '<p class="side-empty">Buku ini belum punya judul bab. Kamu bisa membaca dari awal.</p>';
      return;
    }
    var html = tocHeads.map(function (head, i) {
      var text = headingText(head);
      if (!text) return "";
      var lvl = head.tagName === "H3" ? " lvl3" : "";
      return '<button class="toc-item' + lvl + '" data-idx="' + i + '" type="button">' +
        esc(text) + "</button>";
    }).join("");
    sideContent.innerHTML = html || '<p class="side-empty">Daftar isi kosong.</p>';
    activeHeading = -1;
    $$(".toc-item", sideContent).forEach(function (btn) {
      btn.addEventListener("click", function () {
        var head = tocHeads[Number(btn.dataset.idx)];
        if (head) head.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });
  }

  function highlightToc(y) {
    if (!tocHeads.length) return;
    var scrollY = y == null ? (win.pageYOffset || 0) : y;
    var active = -1;
    for (var i = 0; i < tocHeads.length; i += 1) {
      var top = tocHeads[i].getBoundingClientRect().top + scrollY;
      if (top <= scrollY + 110) active = i;
    }
    if (active === activeHeading) return;
    activeHeading = active;
    $$(".toc-item", sideContent).forEach(function (btn, i) {
      btn.classList.toggle("active", i === active);
    });
  }

  function renderMarks() {
    var cur = store.get("progress", {})[slug] || {};
    var marks = cur.marks || [];
    if (!marks.length) {
      sideContent.innerHTML = '<p class="side-empty">Belum ada tanda. Tekan <b>Tandai</b> saat menemukan bagian penting.</p>';
      return;
    }
    sideContent.innerHTML = marks.map(function (mark, i) {
      var date = "";
      try {
        date = new Date(mark.ts).toLocaleDateString("id-ID", { day: "numeric", month: "short" });
      } catch (e) {}
      return '<div class="mark-item">' +
        '<button class="mark-jump" data-mark="' + i + '" type="button">' +
          esc(mark.label || "Tanda") +
          "<small>" + Math.round(mark.pct || 0) + "%" + (date ? " · " + date : "") + "</small>" +
        "</button>" +
        '<button class="mark-del" data-del="' + i + '" type="button" aria-label="Hapus tanda">×</button>' +
      "</div>";
    }).join("");

    $$(".mark-jump", sideContent).forEach(function (btn) {
      btn.addEventListener("click", function () {
        var mark = marks[Number(btn.dataset.mark)];
        if (mark) jumpTo(mark.pct);
      });
    });
    $$(".mark-del", sideContent).forEach(function (btn) {
      btn.addEventListener("click", function () {
        var all = store.get("progress", {});
        var entry = all[slug] || {};
        entry.marks = (entry.marks || []).filter(function (_, i) {
          return i !== Number(btn.dataset.del);
        });
        all[slug] = entry;
        store.set("progress", all);
        renderMarks();
        toast("Tanda dihapus.");
      });
    });
  }

  function renderInfo() {
    var index = books.findIndex(function (b) { return b.slug === slug; });
    var prev = books[index - 1];
    var next = books[index + 1];
    var source = book.source || (book.lang === "id" ? "Wikisumber Indonesia" : "Standard Ebooks");
    sideContent.innerHTML =
      '<div class="info-block">' +
        '<div class="info-cover" style="--cover:' + esc(book.color) + '">' + esc(book.title) + "</div>" +
        '<h3 class="info-title">' + esc(book.title) + "</h3>" +
        '<p class="info-author">' + esc(book.author) + "</p>" +
        '<p class="info-desc">' + esc(book.desc) + "</p>" +
        '<ul class="info-facts">' +
          "<li><span>Urutan</span><b>" + book.order + " dari " + books.length + "</b></li>" +
          "<li><span>Bahasa</span><b>" + (book.lang === "id" ? "Indonesia" : "Inggris") + "</b></li>" +
          "<li><span>Tema</span><b>" + esc(book.category) + "</b></li>" +
          "<li><span>Perkiraan</span><b>" + duration(book.minutes) + "</b></li>" +
          "<li><span>Sumber</span><b>" + esc(source) + "</b></li>" +
          "<li><span>Progres</span><b>" + Math.round(pct) + "%</b></li>" +
        "</ul>" +
      "</div>" +
      '<div class="info-nav">' +
        (prev ? '<a href="reader.html?b=' + encodeURIComponent(prev.slug) + '">← ' + esc(prev.title) + "</a>" : "") +
        (next ? '<a href="reader.html?b=' + encodeURIComponent(next.slug) + '">' + esc(next.title) + " →</a>" : "") +
      "</div>";
  }

  function renderSide(tab) {
    if (tab) currentTab = tab;
    $$(".side-tab").forEach(function (btn) {
      btn.classList.toggle("active", btn.dataset.tab === currentTab);
    });
    if (currentTab === "toc") buildToc();
    else if (currentTab === "marks") renderMarks();
    else renderInfo();
  }

  function openSide(tab) {
    renderSide(tab || currentTab);
    side.classList.add("open");
    side.setAttribute("aria-hidden", "false");
    if (window.matchMedia("(max-width: 900px)").matches) sideBackdrop.hidden = false;
    keepPosition();
  }

  function closeSide() {
    side.classList.remove("open");
    side.setAttribute("aria-hidden", "true");
    sideBackdrop.hidden = true;
    keepPosition();
  }

  function toggleSide() {
    if (side.classList.contains("open")) closeSide();
    else openSide("toc");
  }

  function jumpTo(target) {
    if (!doc || !win) return;
    var max = doc.documentElement.scrollHeight - win.innerHeight;
    if (max > 0) win.scrollTo({ top: target / 100 * max, behavior: "smooth" });
  }

  function currentHeading() {
    if (activeHeading < 0 || !tocHeads[activeHeading]) return "";
    return headingText(tocHeads[activeHeading]);
  }

  function addMark() {
    if (!doc) { toast("Tanda butuh server. Jalankan start.sh."); return; }
    var all = store.get("progress", {});
    var cur = all[slug] || {};
    var marks = cur.marks || [];
    var label = currentHeading() || ("Halaman " + Math.round(pct) + "%");
    marks.unshift({
      pct: Math.round(pct * 10) / 10,
      label: label.slice(0, 90),
      ts: Date.now()
    });
    cur.marks = marks.slice(0, 30);
    cur.pct = Math.round(pct * 10) / 10;
    cur.ts = Date.now();
    all[slug] = cur;
    store.set("progress", all);
    toast("Ditandai: " + label.slice(0, 42));
    if (currentTab === "marks" && side.classList.contains("open")) renderMarks();
  }

  function openSearch() {
    if (!doc) { toast("Pencarian butuh server."); return; }
    searchBar.hidden = false;
    searchInput.focus();
    searchInput.select();
  }

  function closeSearch() {
    searchBar.hidden = true;
    if (doc) frame.contentWindow.focus();
  }

  function doFind(backwards) {
    if (!doc || !win) return;
    var q = searchInput.value.trim();
    if (!q) return;
    var found = false;
    try {
      found = win.find(q, false, !!backwards, true);
    } catch (e) {}
    if (!found) toast("Tidak ditemukan: " + q);
  }

  function changeSize(delta) {
    settings.size = Math.max(15, Math.min(28, Number(settings.size) + delta));
    store.set("settings", settings);
    syncSettings();
    applyLive();
    keepPosition();
  }

  function syncSettings() {
    $$("#themeSeg button").forEach(function (btn) {
      btn.classList.toggle("active", btn.dataset.value === settings.theme);
    });
    $$("#measureSeg button").forEach(function (btn) {
      btn.classList.toggle("active", String(btn.dataset.value) === String(settings.measure));
    });
    $$("#leadingSeg button").forEach(function (btn) {
      btn.classList.toggle("active", String(btn.dataset.value) === String(settings.leading));
    });
    $$("#fontSeg button").forEach(function (btn) {
      btn.classList.toggle("active", btn.dataset.value === settings.font);
    });
    $("#sizeValue").textContent = settings.size;
  }

  function setSetting(key, value) {
    settings[key] = value;
    store.set("settings", settings);
    syncSettings();
    applyLive();
    keepPosition();
  }

  function resetSettings() {
    settings = Object.assign({}, DEFAULTS);
    store.set("settings", settings);
    syncSettings();
    applyLive();
    keepPosition();
    toast("Tampilan dikembalikan.");
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(function () {});
    } else {
      document.exitFullscreen();
    }
  }

  function scrollByPage(fraction) {
    if (!win) return;
    win.scrollBy({ top: win.innerHeight * fraction, behavior: "smooth" });
  }

  function handleKey(e) {
    var tag = (e.target && e.target.tagName || "").toLowerCase();
    if (tag === "input" || tag === "textarea" || tag === "select") return;
    var key = e.key;
    if (key === "Escape") {
      closeSide();
      settingsPanel.hidden = true;
      closeSearch();
      return;
    }
    if (key === "ArrowDown" || key === "j" || key === " ") {
      e.preventDefault();
      scrollByPage(0.85);
    } else if (key === "ArrowUp" || key === "k") {
      e.preventDefault();
      scrollByPage(-0.85);
    } else if (key === "t") {
      e.preventDefault();
      toggleSide();
    } else if (key === "b") {
      e.preventDefault();
      addMark();
    } else if (key === "+" || key === "=") {
      e.preventDefault();
      changeSize(1);
    } else if (key === "-") {
      e.preventDefault();
      changeSize(-1);
    } else if (key === "f") {
      e.preventDefault();
      toggleFullscreen();
    } else if (key === "/") {
      e.preventDefault();
      openSearch();
    }
  }

  function init() {
    if (!book) {
      $("#rTitle").textContent = "Buku tidak ditemukan";
      frame.srcdoc = '<p style="font-family:Georgia,serif;padding:40px;line-height:1.6">' +
        "Buku tidak ada di rak. <a href=\"index.html\">Kembali ke Membaca Buku Purnama</a>.</p>";
      return;
    }

    $("#rTitle").textContent = book.title;
    $("#rAuthor").textContent = book.author;
    $("#rCount").textContent = "Buku " + book.order + " / " + books.length;
    document.title = book.title + " — Membaca Buku Purnama";
    finished = pct >= 97;
    setPct(pct);
    applyChrome();
    syncSettings();

    frame.addEventListener("load", onFrameLoad);
    frame.src = frameURL();

    $("#tocBtn").addEventListener("click", function () { openSide("toc"); });
    $("#searchBtn").addEventListener("click", openSearch);
    $("#markBtn").addEventListener("click", addMark);
    $("#fullBtn").addEventListener("click", toggleFullscreen);

    if (book.lang === "en") {
      var translateBtn = $("#translateBtn");
      translateBtn.hidden = false;
      translateBtn.addEventListener("click", function () {
        var url = new URL(frameURL(), location.href);
        url.searchParams.set("from", "reader");
        url.searchParams.set("at", Math.round(pct));
        window.open(url.href, "_blank", "noopener");
      });
    }

    $("#settingsBtn").addEventListener("click", function () {
      settingsPanel.hidden = !settingsPanel.hidden;
    });
    $("#settingsClose").addEventListener("click", function () { settingsPanel.hidden = true; });
    $("#settingsReset").addEventListener("click", resetSettings);

    $("#themeSeg").addEventListener("click", function (e) {
      var btn = e.target.closest("[data-value]");
      if (btn) setSetting("theme", btn.dataset.value);
    });
    $("#measureSeg").addEventListener("click", function (e) {
      var btn = e.target.closest("[data-value]");
      if (btn) setSetting("measure", Number(btn.dataset.value));
    });
    $("#leadingSeg").addEventListener("click", function (e) {
      var btn = e.target.closest("[data-value]");
      if (btn) setSetting("leading", Number(btn.dataset.value));
    });
    $("#fontSeg").addEventListener("click", function (e) {
      var btn = e.target.closest("[data-value]");
      if (btn) setSetting("font", btn.dataset.value);
    });

    $("#sizeDown").addEventListener("click", function () { changeSize(-1); });
    $("#sizeUp").addEventListener("click", function () { changeSize(1); });

    $("#sideClose").addEventListener("click", closeSide);
    sideBackdrop.addEventListener("click", closeSide);
    $$(".side-tab").forEach(function (btn) {
      btn.addEventListener("click", function () { renderSide(btn.dataset.tab); });
    });

    $("#searchClose").addEventListener("click", closeSearch);
    $("#searchNext").addEventListener("click", function () { doFind(false); });
    $("#searchPrev").addEventListener("click", function () { doFind(true); });
    searchInput.addEventListener("keydown", function (e) {
      if (e.key === "Enter") {
        e.preventDefault();
        doFind(e.shiftKey);
      }
    });

    $("#readerFoot").addEventListener("click", function (e) {
      if (!doc) return;
      var rect = e.currentTarget.getBoundingClientRect();
      var target = Math.max(0, Math.min(100, (e.clientX - rect.left) / rect.width * 100));
      jumpTo(target);
    });

    document.addEventListener("keydown", handleKey);
    document.addEventListener("fullscreenchange", function () {
      $("#fullBtn .ico").textContent = document.fullscreenElement ? "⤢" : "⛶";
    });

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) saveProgress();
      else lastActivity = Date.now();
    });

    window.addEventListener("beforeunload", saveProgress);

    // Reading time: half a minute per tick while the tab is visible and active.
    setInterval(function () {
      if (document.visibilityState !== "visible" || !doc) return;
      if (Date.now() - lastActivity > 5 * 60 * 1000) return;
      var all = store.get("progress", {});
      var cur = all[slug] || {};
      cur.minutes = Math.round(((Number(cur.minutes) || 0) + 0.5) * 10) / 10;
      cur.ts = Date.now();
      if (typeof cur.pct !== "number") cur.pct = Math.round(pct * 10) / 10;
      all[slug] = cur;
      store.set("progress", all);
    }, 30000);
  }

  init();
})();
