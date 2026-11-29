#!/usr/bin/env python3
"""Build the Purnama library: clean reading pages + manifest.

Sources: Standard Ebooks single-page HTML, Wikisource (Tan Malaka, Chairil Anwar).
Run: python3 build_books.py
"""
import html
import json
import os
import re
from html.parser import HTMLParser

BASE = os.path.dirname(os.path.abspath(__file__))
SRC = "/home/purnama/buku-filsafat/src"
TM = "/tmp/opencode/tm"
TM_PAGES = os.path.join(TM, "pages")
CHAIRIL = "/tmp/opencode/chairil"
OUT = os.path.join(BASE, "books")
ASSETS = os.path.join(BASE, "assets")
os.makedirs(OUT, exist_ok=True)
os.makedirs(ASSETS, exist_ok=True)

PAGE = """<!DOCTYPE html>
<html lang="{lang}" data-theme="paper" data-font="serif">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title} — Membaca Buku Purnama</title>
<link rel="stylesheet" href="../assets/book.css">
<script>
(function () {{
  try {{
    var q = new URLSearchParams(location.search);
    var r = document.documentElement;
    if (q.get("size")) r.style.setProperty("--book-size", q.get("size") + "px");
    if (q.get("measure")) r.style.setProperty("--book-measure", q.get("measure") + "em");
    if (q.get("leading")) r.style.setProperty("--book-leading", q.get("leading"));
    if (q.get("theme")) r.dataset.theme = q.get("theme");
    if (q.get("font")) r.dataset.font = q.get("font");
  }} catch (e) {{}}

}})();
</script>
</head>
<body class="book">
<div class="book-wrap">
{content}
</div>
<script src="../assets/book.js"></script>
</body>
</html>
"""


# ---------------------------------------------------------------- Wikisource
VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link",
        "meta", "param", "source", "track", "wbr"}
ALLOWED = {"p", "div", "h1", "h2", "h3", "h4", "h5", "h6", "blockquote",
           "ul", "ol", "li", "table", "thead", "tbody", "tfoot", "tr", "td",
           "th", "caption", "dl", "dt", "dd", "pre", "a", "b", "strong", "i",
           "em", "u", "s", "small", "span", "sub", "sup", "code", "br", "hr"}
SKIP_TAGS = {"script", "style", "link", "meta", "figure", "img", "noscript"}
SKIP_CLASSES = {"ws-noexport", "noprint", "mw-editsection", "headercontainer",
                "header_notes", "header-mainblock", "ambox", "mbox",
                "metadata", "sistersitebox", "ws-data", "prp-pagequality",
                "mw-references-wrap", "references", "reference", "toc",
                "navbox", "dmbox", "disambig"}
SKIP_IDS = {"toc", "ws-data", "headercontainer", "_disambigbox"}


class WikisourceCleaner(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.capturing = False
        self.div_depth = 0
        self.skip_tag = None
        self.skip_level = 0
        self.out = []

    # -- helpers
    def _skippable(self, tag, attrs):
        classes = set(attrs.get("class", "").lower().split())
        return (tag in SKIP_TAGS or bool(classes & SKIP_CLASSES)
                or attrs.get("id", "").lower() in SKIP_IDS)

    def handle_starttag(self, tag, attrs):
        tag = tag.lower()
        attrs = {k.lower(): (v or "") for k, v in attrs}

        if self.capturing and tag == "div":
            self.div_depth += 1

        if self.skip_tag:
            if tag == self.skip_tag:
                self.skip_level += 1
            return

        if not self.capturing:
            if tag == "div" and "mw-parser-output" in attrs.get("class", ""):
                self.capturing = True
                self.div_depth = 1
            return

        if self._skippable(tag, attrs):
            if tag not in VOID:
                self.skip_tag = tag
                self.skip_level = 1
            return

        if tag == "a":
            href = attrs.get("href", "")
            if href.startswith("/wiki/"):
                href = "https://id.wikisource.org" + href
            elif href.startswith("./"):
                href = "https://id.wikisource.org/wiki/" + href[2:]
            elif href.startswith("//"):
                href = "https:" + href
            if href.startswith(("http://", "https://")):
                self.out.append('<a href="%s" target="_blank" rel="noopener">'
                                % html.escape(href, quote=True))
            elif href.startswith("#"):
                self.out.append('<a href="%s">' % html.escape(href, quote=True))
            else:
                self.out.append("<a>")
            return

        if tag in ALLOWED:
            if tag in ("td", "th"):
                span = ""
                for key in ("colspan", "rowspan"):
                    if attrs.get(key):
                        span += ' %s="%s"' % (key, html.escape(attrs[key], quote=True))
                self.out.append("<%s%s>" % (tag, span))
            else:
                self.out.append("<%s>" % tag)

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag.lower() not in VOID:
            self.handle_endtag(tag)

    def handle_endtag(self, tag):
        tag = tag.lower()

        if self.capturing and tag == "div":
            self.div_depth -= 1
            if self.div_depth == 0:
                self.capturing = False
                return

        if self.skip_tag:
            if tag == self.skip_tag:
                self.skip_level -= 1
                if self.skip_level == 0:
                    self.skip_tag = None
            return

        if self.capturing and tag in ALLOWED:
            self.out.append("</%s>" % tag)

    def handle_data(self, data):
        if not self.capturing or self.skip_tag:
            return
        text = re.sub(r"\s+", " ", data)
        if text:
            self.out.append(html.escape(text, quote=False))

    def result(self):
        body = "".join(self.out).strip()
        body = re.sub(r"(<br>\s*){3,}", "<br><br>", body)
        body = re.sub(r"<p>\s*</p>", "", body)
        return body


def drop_notice_tables(body):
    out, pos = [], 0
    for m in re.finditer(r"<table\b.*?</table>", body, flags=re.S):
        out.append(body[pos:m.start()])
        chunk = m.group(0)
        if not re.search(r"Halaman ini perlu|Kontributor|marxists\.org",
                         chunk, re.I):
            out.append(chunk)
        pos = m.end()
    out.append(body[pos:])
    return "".join(out)


def clean_wikisource(markup):
    parser = WikisourceCleaner()
    parser.feed(markup)
    parser.close()
    return drop_notice_tables(parser.result())


def wiki_json(name):
    with open(os.path.join(TM, name + ".json"), encoding="utf-8") as f:
        return json.load(f)["parse"]["text"]


def wiki_page(name):
    with open(os.path.join(TM_PAGES, name + ".html"), encoding="utf-8",
              errors="replace") as f:
        return f.read()


def section_name(markup):
    m = re.search(r'id="header(?:&#95;|_)section(?:&#95;|_)text"[^>]*>(.*?)</span>',
                  markup, re.S)
    if not m:
        return ""
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", m.group(1))).strip()


# ---------------------------------------------------------------- Standard Ebooks
SE_BOOKS = {
    "meditations": ("meditations.html", "en"),
    "tao": ("tao.html", "en"),
    "walden": ("walden.html", "en"),
    "russell": ("russell.html", "en"),
    "confession": ("confession.html", "en"),
    "siddhartha": ("siddhartha.html", "en"),
    "seneca": ("seneca.html", "en"),
    "discourses": ("discourses.html", "en"),
    "notes": ("notes.html", "en"),
    "dorian": ("dorian.html", "en"),
}

DROP_SECTIONS = ("imprint", "colophon", "uncopyright", "copyright-page",
                 "toc", "loi", "titlepage")


def clean_se(markup):
    m = re.search(r"<main[^>]*>(.*?)</main>", markup, flags=re.S)
    content = m.group(1) if m else markup
    content = re.sub(r"<nav\b.*?</nav>", "", content, flags=re.S)
    for sid in DROP_SECTIONS:
        content = re.sub(
            r'<section[^>]*id="%s"[^>]*>.*?</section>' % sid, "", content,
            flags=re.S)
    content = re.sub(r"<img\b[^>]*>", "", content, flags=re.S)
    content = re.sub(r"<figure\b[^>]*>\s*</figure>", "", content, flags=re.S)
    return content.strip()


# ---------------------------------------------------------------- books
def book_content(slug, title, author, lang, body, subtitle=""):
    head = '<header class="book-title"><h1>%s</h1>' % html.escape(title)
    if subtitle:
        head += '<p class="book-sub">%s</p>' % html.escape(subtitle)
    head += '<p class="book-author">%s</p></header>' % html.escape(author)
    return PAGE.format(lang=lang, title=html.escape(title),
                       content=head + "\n" + body)


def write_book(slug, title, author, lang, body, subtitle=""):
    path = os.path.join(OUT, slug + ".html")
    with open(path, "w", encoding="utf-8") as f:
        f.write(book_content(slug, title, author, lang, body, subtitle))
    return path


def text_of(markup):
    text = re.sub(r"<[^>]+>", " ", markup)
    return re.sub(r"\s+", " ", text).strip()


def words_of(markup):
    return len(re.findall(r"\b[\w'’-]+\b", text_of(markup)))


def build_se(slug, filename, lang, author=""):
    markup = open(os.path.join(SRC, filename), encoding="utf-8").read()
    title = re.search(r"<title>(.*?)</title>", markup, flags=re.S)
    title = re.sub(r"\s+", " ", title.group(1)).strip() if title else slug
    body = clean_se(markup)
    write_book(slug, title, author, lang, body)
    return body


# ---------------------------------------------------------------- Tan Malaka
MADILOG_PARTS = [
    ("pen", "Pendahuluan"),
    ("bab1", "I. Logika Mistika"),
    ("bab2", "II. Filsafat"),
    ("bab3", "III. Ilmu Pengetahuan — Science"),
    ("bab4", "IV. Science (lanjutan)"),
    ("bab5", "V. Dialektika"),
    ("bab6", "VI. Logika"),
    ("bab7", "VII. Peninjauan"),
]

AKSI_PARTS = [
    ("aksi_00", "Pengantar Penulis"),
    ("aksi_01", "Bab 1 — Revolusi"),
    ("aksi_02", "Bab 2 — Ikhtisar tentang Riwayat Indonesia"),
    ("aksi_03", "Bab 3 — Beberapa Macam Imperialisme"),
    ("aksi_04", "Bab 4 — Kapitalisme Indonesia"),
    ("aksi_05", "Bab 5 — Keadaan Rakyat Indonesia"),
    ("aksi_06", "Bab 6 — Keadaan Sosial"),
    ("aksi_07", "Bab 7 — Keadaan Politik"),
    ("aksi_8", "Bab 8 — Revolusi di Indonesia"),
    ("aksi_9", "Bab 9 — Perkakas Revolusi Kita"),
    ("aksi_10", "Bab 10 — Sekilas tentang Kemerdekaan Indonesia"),
    ("aksi_11", "Bab 11 — Federasi Republik Indonesia"),
    ("aksi_12", "Bab 12 — Khayalan Seorang Revolusioner"),
    ("aksi_lampiran", "Lampiran"),
]


def build_madilog():
    chunks = []
    for name, fallback in MADILOG_PARTS:
        raw = wiki_json(name)
        title = section_name(raw) or fallback
        body = clean_wikisource(raw)
        if name == "pen":
            # The Wikisource intro repeats its own title as the first paragraph.
            body = re.sub(r"<p>\s*<span>\s*PENDAHULUAN\s*</span>\s*</p>", "",
                          body, count=1, flags=re.I)
        chunks.append('<section class="chapter"><h2>%s</h2>%s</section>'
                      % (html.escape(title), body))
    return "\n".join(chunks)


def build_aksi():
    chunks = []
    for name, fallback in AKSI_PARTS:
        raw = wiki_page(name)
        title = section_name(raw) or fallback
        body = clean_wikisource(raw)
        chunks.append('<section class="chapter"><h2>%s</h2>%s</section>'
                      % (html.escape(title), body))
    return "\n".join(chunks)


def build_gerpolek():
    raw = wiki_page("gerpolek")
    body = clean_wikisource(raw)
    return body


# ---------------------------------------------------------------- Chairil
POEMS = [
    ("nisan", "Nisan", "Oktober 1942"),
    ("penghidupan", "Penghidupan", "Desember 1942"),
    ("diponegoro", "Diponegoro", "Februari 1943"),
    ("taksepadan", "Tak Sepadan", "Februari 1943"),
    ("siasia", "Sia-sia", "Februari 1943"),
    ("ajakan", "Ajakan", "Februari 1943"),
    ("sendiri", "Sendiri", "Februari 1943"),
    ("semangat", "Aku (Semangat)", "Maret 1943"),
    ("hampa", "Hampa", "Maret 1943"),
    ("kawanku", "Kawanku dan Aku", "Juni 1943"),
    ("doa", "Doa", "November 1943"),
    ("isa", "Isa", "November 1943"),
    ("sajakputih", "Sajak Putih", "Januari 1944"),
    ("dalamkereta", "Dalam Kereta", "Maret 1944"),
    ("senja", "Senja di Pelabuhan Kecil", "1946"),
    ("cintaku", "Cintaku Jauh di Pulau", "1946"),
    ("derai", "Derai-derai Cemara", "1949"),
]


def build_chairil():
    chunks = []
    for name, title, date in POEMS:
        path = os.path.join(CHAIRIL, name + ".html")
        if not os.path.exists(path):
            continue
        raw = open(path, encoding="utf-8", errors="replace").read()
        body = clean_wikisource(raw)
        body = re.sub(r"<p>\s*Karya\b.*?Chairil Anwar\s*</p>", "", body,
                      flags=re.I | re.S)
        chunks.append('<section class="chapter poem"><h2>%s</h2>%s</section>'
                      % (html.escape(title), body))
    return "\n".join(chunks)


# ---------------------------------------------------------------- metadata
BOOKS = [
    dict(slug="enchiridion", title="Enchiridion", author="Epictetus",
         lang="id", order=1, category="Stoikisme", color="#4a5d4e",
         desc="Buku pegangan Stoik: apa yang bisa kamu kendalikan, dan apa yang tidak."),
    dict(slug="meditations", title="Meditations", author="Marcus Aurelius",
         lang="en", order=2, category="Stoikisme", color="#6b4f3a",
         desc="Catatan harian seorang kaisar tentang kendali diri, kewajiban, dan kematian."),
    dict(slug="tao", title="Tao Te Ching", author="Laozi",
         lang="en", order=3, category="Filsafat Timur", color="#3f5f6b",
         desc="Delapan puluh satu sajak tentang jalan yang tidak bisa dipaksakan."),
    dict(slug="walden", title="Walden", author="Henry David Thoreau",
         lang="en", order=4, category="Hidup Sederhana", color="#4f6b3f",
         desc="Dua tahun hidup di hutan: kesederhanaan, alam, dan kemerdekaan."),
    dict(slug="russell", title="The Problems of Philosophy", author="Bertrand Russell",
         lang="en", order=5, category="Filsafat", color="#5a4f6b",
         desc="Pengantar jernih tentang pengetahuan, persepsi, dan batas kepastian."),
    dict(slug="confession", title="A Confession", author="Leo Tolstoy",
         lang="en", order=6, category="Pencarian Makna", color="#6b5a3f",
         desc="Seorang penulis besar mengakui bahwa hidupnya kehilangan makna."),
    dict(slug="siddhartha", title="Siddhartha", author="Hermann Hesse",
         lang="en", order=7, category="Filsafat Timur", color="#8a6a3f",
         desc="Perjalanan seorang pemuda mencari arti hidup, bukan ajaran."),
    dict(slug="seneca", title="Moral Letters to Lucilius", author="Seneca",
         lang="en", order=8, category="Stoikisme", color="#5d4a3a",
         desc="Surat-surat tentang waktu, persahabatan, ketakutan, dan kematian."),
    dict(slug="discourses", title="Discourses", author="Epictetus",
         lang="en", order=9, category="Stoikisme", color="#3f4f5f",
         desc="Kelas Stoik tentang kebebasan batin dan disiplin kehendak."),
    dict(slug="notes", title="Notes from Underground", author="Fyodor Dostoevsky",
         lang="en", order=10, category="Sastra", color="#4a3f3f",
         desc="Manusia bawah tanah yang menolak semua kepastian dan kebaikan."),
    dict(slug="dorian", title="The Picture of Dorian Gray", author="Oscar Wilde",
         lang="en", order=11, category="Sastra", color="#5f3f4a",
         desc="Potret yang menua, manusia yang tidak: harga dari keindahan."),
    dict(slug="chairil", title="Puisi Chairil Anwar", author="Chairil Anwar",
         lang="id", order=12, category="Puisi", color="#6b3f2f",
         desc="Puisi-puisi yang keras, jujur, dan penuh hidup, dari 1942–1949."),
    dict(slug="madilog", title="Madilog", author="Tan Malaka",
         lang="id", order=13, category="Filsafat", color="#7a4a2f",
         desc="Materialisme, Dialektika, Logika: alat berpikir kritis dari 1943."),
    dict(slug="aksi-massa", title="Aksi Massa", author="Tan Malaka",
         lang="id", order=14, category="Politik", color="#6a3a2a",
         desc="Strategi gerakan massa dan kritik atas aksi individual."),
    dict(slug="gerpolek", title="Gerpolek", author="Tan Malaka",
         lang="id", order=15, category="Politik", color="#5a3a2a",
         desc="Gerilya, politik, ekonomi: catatan perang rakyat."),
]


def main():
    built = {}
    meta_by_slug = {b["slug"]: b for b in BOOKS}

    # Enchiridion (Indonesian translation already prepared)
    raw = open(os.path.join(SRC, "enchiridion_id.html"), encoding="utf-8").read()
    m = re.search(r"<body[^>]*>(.*?)</body>", raw, flags=re.S)
    body = m.group(1) if m else raw
    body = re.sub(r"<style\b.*?</style>", "", body, flags=re.S)
    body = re.sub(r"<h1>.*?</h1>\s*<div class=\"sub\">.*?</div>", "", body,
                  count=1, flags=re.S)
    write_book("enchiridion", "Enchiridion", "Epictetus", "id", body,
               "Buku Pegangan · terjemahan Indonesia")
    built["enchiridion"] = body

    for slug, (filename, lang) in SE_BOOKS.items():
        built[slug] = build_se(slug, filename, lang,
                               meta_by_slug[slug]["author"])

    built["chairil"] = build_chairil()
    write_book("chairil", "Puisi Chairil Anwar", "Chairil Anwar", "id",
               built["chairil"], "1942–1949")

    built["madilog"] = build_madilog()
    write_book("madilog", "Madilog", "Tan Malaka", "id", built["madilog"],
               "Materialisme · Dialektika · Logika · 1943")

    built["aksi-massa"] = build_aksi()
    write_book("aksi-massa", "Aksi Massa", "Tan Malaka", "id",
               built["aksi-massa"], "1926")

    built["gerpolek"] = build_gerpolek()
    write_book("gerpolek", "Gerpolek", "Tan Malaka", "id", built["gerpolek"],
               "Gerilya · Politik · Ekonomi · 1948")

    manifest = []
    for meta in BOOKS:
        entry = dict(meta)
        body = built.get(meta["slug"], "")
        entry["words"] = words_of(body)
        entry["minutes"] = max(1, round(entry["words"] / 200))
        entry["file"] = "books/%s.html" % meta["slug"]
        if meta["slug"] in ("chairil", "madilog", "aksi-massa", "gerpolek"):
            entry["source"] = "Wikisumber Indonesia"
        elif meta["slug"] == "enchiridion":
            entry["source"] = "Terjemahan Indonesia"
        else:
            entry["source"] = "Standard Ebooks"
        manifest.append(entry)

    with open(os.path.join(OUT, "manifest.json"), "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=1)
    with open(os.path.join(ASSETS, "books.js"), "w", encoding="utf-8") as f:
        f.write("window.PURNAMA_BOOKS = ")
        json.dump(manifest, f, ensure_ascii=False, indent=1)
        f.write(";\n")

    for entry in manifest:
        print("%-12s %6d kata  ~%4d mnt  %s" % (
            entry["slug"], entry["words"], entry["minutes"], entry["file"]))
    print("\n%d books -> %s" % (len(manifest), OUT))


if __name__ == "__main__":
    main()
