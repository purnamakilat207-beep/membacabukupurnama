(function () {
  "use strict";
  var params = new URLSearchParams(location.search);
  if (!params.has("from") || document.documentElement.lang !== "en") return;

  var hint = document.createElement("div");
  hint.className = "translate-hint";
  hint.innerHTML = '<span>Buku berbahasa Inggris. Klik ikon terjemahan di bilah alamat browser, atau klik kanan → Terjemahkan ke Indonesia.</span>' +
    '<button type="button" aria-label="Tutup petunjuk">×</button>';
  hint.querySelector("button").addEventListener("click", function () {
    hint.remove();
  });
  document.body.insertBefore(hint, document.body.firstChild);

  var at = Number(params.get("at"));
  if (at > 0) {
    var jump = function () {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      if (max <= 0) return;
      var root = document.documentElement;
      var smooth = root.style.scrollBehavior;
      root.style.scrollBehavior = "auto";
      window.scrollTo(0, Math.max(0, Math.min(1, at / 100)) * max);
      root.style.scrollBehavior = smooth;
    };
    jump();
    window.addEventListener("load", jump);
  }
})();
