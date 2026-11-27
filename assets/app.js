(function () {
  "use strict";

  var books = (window.PURNAMA_BOOKS || []).slice().sort(function (a, b) {
    return a.order - b.order;
  });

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

  var progress = store.get("progress", {});
  var state = { filter: "all", query: "" };

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  };
  var esc = function (value) {
    return String(value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  };
  var fmt = function (n) {
    return new Intl.NumberFormat("id-ID").format(Math.round(n || 0));
  };
  var pctOf = function (book) {
    var p = progress[book.slug] || {};
    return Math.max(0, Math.min(100, Number(p.pct) || 0));
  };
  var statusOf = function (book) {
    var pct = pctOf(book);
    if (pct >= 97) return "done";
    if (pct >= 1) return "reading";
    return "unread";
  };
  var langLabel = function (book) {
    return book.lang === "id" ? "Indonesia" : "Inggris";
  };

  var timeGreeting = function () {
    var h = new Date().getHours();
    if (h >= 4 && h < 11) return "Selamat pagi";
    if (h >= 11 && h < 15) return "Selamat siang";
    if (h >= 15 && h < 19) return "Selamat sore";
    return "Selamat malam";
  };

  var applyGreeting = function (name) {
    var eyebrow = $("#heroEyebrow");
    if (!eyebrow) return;
    eyebrow.textContent = name
      ? timeGreeting() + ", " + name + " · " + books.length + " buku"
      : books.length + " buku · satu ruang";
  };

  var isLocalHost = function () {
    var host = location.hostname;
    return location.protocol === "file:" ||
      host === "localhost" || host === "127.0.0.1" || host === "::1" ||
      /\.localhost$/.test(host);
  };

  var publicURL = function () {
    if (location.protocol === "file:") return "";
    return new URL(".", location.href).href;
  };

  var makeStars = function () {
    var box = $("#gateStars");
    if (!box || box.childElementCount) return;
    var frag = document.createDocumentFragment();
    for (var i = 0; i < 80; i += 1) {
      var star = document.createElement("i");
      star.style.setProperty("--x", (Math.random() * 100).toFixed(2) + "%");
      star.style.setProperty("--y", (Math.random() * 74).toFixed(2) + "%");
      star.style.setProperty("--s", (Math.random() * 1.5 + 0.6).toFixed(2) + "px");
      star.style.setProperty("--o", (Math.random() * 0.55 + 0.22).toFixed(2));
      star.style.setProperty("--d", (Math.random() * 6 + 4).toFixed(2) + "s");
      star.style.setProperty("--delay", (-Math.random() * 10).toFixed(2) + "s");
      frag.appendChild(star);
    }
    box.appendChild(frag);
  };

  var gateQuotes = [
    "Ada buku yang datang tepat waktu, seperti bulan setelah hujan.",
    "Tidak perlu buru-buru. Satu halaman sudah cukup untuk malam ini.",
    "Ruang kecil untuk berpikir pelan di dunia yang bergerak cepat.",
    "Buku tidak menuntut apa-apa. Ia hanya menunggu dibuka."
  ];

  function initGate() {
    var gate = $("#gate");
    if (!gate) return;
    var locked = document.documentElement.classList.contains("gate-locked");
    var site = $("#site");
    var input = $("#gateName");
    var quote = $("#gateQuote");

    if (quote) quote.textContent = gateQuotes[Math.floor(Math.random() * gateQuotes.length)];

    if (!locked) {
      if (site) site.inert = false;
      applyGreeting(store.get("name", ""));
      return;
    }

    if (site) site.inert = true;
    makeStars();
    var savedName = store.get("name", "");
    if (input && savedName && savedName !== "Pembaca") input.value = savedName;
    if (input && window.matchMedia("(min-width: 761px)").matches) {
      setTimeout(function () { input.focus(); }, 120);
    }

    $("#gateForm").addEventListener("submit", function (e) {
      e.preventDefault();
      var name = (input.value || "").trim().replace(/\s+/g, " ").slice(0, 28) || "Pembaca";
      store.set("name", name);
      try {
        if (history.replaceState) history.replaceState(null, "", location.pathname);
      } catch (e) {}
      gate.classList.add("is-leaving");
      if (site) site.inert = false;
      setTimeout(function () {
        document.documentElement.classList.remove("gate-locked");
        document.documentElement.classList.add("gate-unlocked");
        gate.hidden = true;
        applyGreeting(name);
        window.scrollTo(0, 0);
      }, 740);
    });
  }

  function initExit() {
    var exit = $("#exitBtn");
    if (!exit) return;
    exit.addEventListener("click", function () {
      try { localStorage.removeItem("purnama.name"); } catch (e) {}
      location.replace(location.pathname + "?masuk=1");
    });
  }

  function coverHTML(book) {
    return '<a class="cover" href="reader.html?b=' + encodeURIComponent(book.slug) +
      '" style="--cover:' + esc(book.color) + '" data-long="' +
      (book.title.length > 22 ? "1" : "0") + '" aria-label="Baca ' + esc(book.title) + '">' +
      '<span class="cover-order">' + String(book.order).padStart(2, "0") + '</span>' +
      '<span class="cover-title">' + esc(book.title) + '</span>' +
      '<span class="cover-rule"></span>' +
      '<span class="cover-author">' + esc(book.author) + '</span>' +
      '</a>';
  }

  function cardHTML(book, index) {
    var pct = pctOf(book);
    var status = statusOf(book);
    var p = progress[book.slug] || {};
    var footLeft, footRight;
    if (status === "done") {
      footLeft = '<span class="done">Selesai</span>';
      footRight = fmt(book.minutes) + " mnt";
    } else if (status === "reading") {
      var left = Math.max(1, Math.round(book.minutes * (100 - pct) / 100));
      footLeft = "<span>±" + fmt(left) + " mnt lagi</span>";
      footRight = "<span>" + Math.round(pct) + "%</span>";
    } else {
      footLeft = "<span>Belum dimulai</span>";
      footRight = "<span>" + fmt(book.minutes) + " mnt</span>";
    }
    var actual = p.minutes ? " · " + fmt(p.minutes) + " mnt dibaca" : "";
    return '<article class="card" data-slug="' + esc(book.slug) + '" style="--i:' + index + '">' +
      coverHTML(book) +
      '<div class="card-body">' +
        '<div class="card-meta"><span class="tag ' + (book.lang === "en" ? "en" : "") + '">' +
          langLabel(book) + '</span><span>' + esc(book.category) + '</span></div>' +
        '<h3><a href="reader.html?b=' + encodeURIComponent(book.slug) + '">' +
          esc(book.title) + '</a></h3>' +
        '<p class="card-desc">' + esc(book.desc) + actual + '</p>' +
        '<div class="progress" aria-hidden="true"><span style="width:' + pct + '%"></span></div>' +
        '<div class="card-foot">' + footLeft + footRight + '</div>' +
      '</div>' +
    '</article>';
  }

  function render() {
    var grid = $("#bookGrid");
    var visible = books.filter(function (book) {
      if (state.filter === "id" && book.lang !== "id") return false;
      if (state.filter === "en" && book.lang !== "en") return false;
      if (state.filter === "reading" && statusOf(book) !== "reading") return false;
      if (state.filter === "done" && statusOf(book) !== "done") return false;
      if (state.query) {
        var hay = (book.title + " " + book.author + " " + book.category + " " + book.desc).toLowerCase();
        if (hay.indexOf(state.query) === -1) return false;
      }
      return true;
    });

    grid.innerHTML = visible.map(cardHTML).join("");
    $("#empty").hidden = visible.length > 0;
  }

  function renderStats() {
    var reading = 0, done = 0, minutes = 0;
    books.forEach(function (book) {
      var status = statusOf(book);
      if (status === "reading") reading += 1;
      if (status === "done") done += 1;
      var p = progress[book.slug] || {};
      minutes += Number(p.minutes) || 0;
    });
    $("#statBooks").textContent = fmt(books.length);
    $("#statReading").textContent = fmt(reading);
    $("#statDone").textContent = fmt(done);
    $("#statMinutes").textContent = fmt(minutes);
  }

  function renderHero() {
    var active = books.filter(function (book) {
      return statusOf(book) === "reading";
    }).sort(function (a, b) {
      return ((progress[b.slug] || {}).ts || 0) - ((progress[a.slug] || {}).ts || 0);
    });
    var next = active[0] || books.filter(function (book) {
      return statusOf(book) === "unread";
    })[0] || books[0];

    var picks = [next];
    ["meditations", "madilog"].forEach(function (slug) {
      var found = books.filter(function (b) { return b.slug === slug; })[0];
      if (found && picks.every(function (b) { return b.slug !== found.slug; })) picks.push(found);
    });
    books.forEach(function (b) {
      if (picks.length < 3 && picks.every(function (p) { return p.slug !== b.slug; })) picks.push(b);
    });

    $("#heroStack").innerHTML = picks.slice(0, 3).map(coverHTML).join("");

    var btn = $("#continueBtn");
    var note = $("#continueNote");
    var pct = pctOf(next);
    btn.href = "reader.html?b=" + encodeURIComponent(next.slug);
    if (statusOf(next) === "reading") {
      btn.textContent = "Lanjutkan: " + next.title;
      note.textContent = "Terakhir " + Math.round(pct) + "% · ±" +
        Math.max(1, Math.round(next.minutes * (100 - pct) / 100)) + " menit lagi.";
    } else if (statusOf(next) === "done") {
      btn.textContent = "Baca ulang: " + next.title;
      note.textContent = "Semua buku sudah tamat. Pilih satu untuk dibaca ulang.";
    } else {
      btn.textContent = "Mulai: " + next.title;
      note.textContent = "Disusun dari yang paling ringan. Satu buku, satu waktu.";
    }
  }

  function renderAll() {
    renderHero();
    renderStats();
    render();
  }

  function setTheme(theme) {
    document.documentElement.dataset.theme = theme;
    store.set("theme", theme);
    $("#themeBtn").textContent = theme === "dark" ? "☀" : "☾";
    $("#themeBtn").setAttribute("aria-label", theme === "dark" ? "Tema terang" : "Tema gelap");
  }

  function toast(message) {
    var el = $("#toast");
    el.textContent = message;
    el.classList.add("show");
    clearTimeout(toast._timer);
    toast._timer = setTimeout(function () { el.classList.remove("show"); }, 2200);
  }

  function openShare() {
    var modal = $("#shareModal");
    modal.hidden = false;
    var input = $("#shareUrl");
    var hint = $("#shareHint");
    var text = $("#shareText");
    input.value = "Memuat alamat…";
    hint.textContent = "";

    if (!isLocalHost()) {
      input.value = publicURL();
      text.textContent = "Bagikan alamat ini ke siapa saja. Mereka bisa membuka dan membaca kapan pun, tanpa perlu laptop ini menyala.";
      hint.textContent = "Alamat publik — tidak perlu Wi-Fi yang sama.";
    } else if (location.protocol === "file:") {
      input.value = location.href;
      text.textContent = "Kamu membuka berkas langsung dari komputer ini.";
      hint.textContent = "Jalankan start.sh agar ruang baca bisa dibuka lewat alamat lokal atau Wi-Fi.";
    } else {
      fetch("api/info", { cache: "no-store" })
        .then(function (res) { if (!res.ok) throw new Error("no api"); return res.json(); })
        .then(function (data) {
          var urls = (data.urls || []).filter(function (u) { return u.indexOf("127.0.0.1") === -1; });
          var local = (data.urls || []).filter(function (u) { return u.indexOf("127.0.0.1") !== -1; })[0];
          input.value = urls[0] || local || "Alamat tidak ditemukan";
          text.textContent = "Buka alamat ini dari HP atau laptop lain yang tersambung ke Wi-Fi yang sama. Selama server Membaca Buku Purnama menyala, mereka bisa membaca di sini.";
          hint.textContent = urls.length
            ? "Orang lain harus di Wi-Fi yang sama. Biarkan server Membaca Buku Purnama tetap menyala."
            : "Server berjalan, tetapi alamat LAN tidak terdeteksi.";
        })
        .catch(function () {
          input.value = location.href.replace(/index\.html.*$/, "");
          hint.textContent = "Kamu membuka file langsung. Jalankan start.sh agar bisa dibagikan lewat Wi-Fi.";
        });
    }
    setTimeout(function () { $("#shareClose").focus(); }, 40);
  }

  function copyShare() {
    var input = $("#shareUrl");
    input.select();
    var text = input.value;
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { toast("Alamat disalin."); });
    } else {
      try {
        document.execCommand("copy");
        toast("Alamat disalin.");
      } catch (e) {
        toast("Salin manual: " + text);
      }
    }
  }

  function init() {
    initGate();
    initExit();

    if (!books.length) {
      $("#bookGrid").innerHTML = '<p class="empty">Daftar buku tidak termuat. Jalankan start.sh.</p>';
      return;
    }

    setTheme(store.get("theme", "light"));
    renderAll();

    $("#themeBtn").addEventListener("click", function () {
      setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
    });

    $("#search").addEventListener("input", function (e) {
      state.query = e.target.value.trim().toLowerCase();
      render();
    });

    $("#filters").addEventListener("click", function (e) {
      var btn = e.target.closest("[data-filter]");
      if (!btn) return;
      state.filter = btn.dataset.filter;
      $$(".chip", $("#filters")).forEach(function (chip) {
        chip.classList.toggle("active", chip === btn);
      });
      render();
    });

    $("#shareBtn").addEventListener("click", openShare);
    $("#shareClose").addEventListener("click", function () { $("#shareModal").hidden = true; });
    $("#copyBtn").addEventListener("click", copyShare);
    $("#shareModal").addEventListener("click", function (e) {
      if (e.target === $("#shareModal")) $("#shareModal").hidden = true;
    });

    document.addEventListener("keydown", function (e) {
      if (document.documentElement.classList.contains("gate-locked")) return;
      if (e.key === "Escape") $("#shareModal").hidden = true;
      if (e.key === "/" && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) {
        e.preventDefault();
        $("#search").focus();
      }
    });

    // Refresh stats when returning from the reader.
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) {
        progress = store.get("progress", {});
        renderAll();
      }
    });
  }

  init();
})();
