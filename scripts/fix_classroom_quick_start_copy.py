"""Targeted copy fixes for the two existing ReportLab quick starts.

The original landscape-layout generators are not in this repository. Update
only the exact original text operators, keeping the embedded fonts, screenshots,
page geometry and QR/link annotations. Abort on unexpected PDF source. PyMuPDF
is required. Synchronize every archive containing a changed guide, including
the legacy bundles, because the classroom tests enforce byte equality.
"""
from pathlib import Path
import re
from zipfile import ZipFile
import fitz

ROOT = Path(__file__).resolve().parents[1]
DOWNLOADS = ROOT / "downloads"


def pdf_string(value, cmap):
    """Encode text using the existing font's single-byte ToUnicode mapping."""
    encoded = bytes(cmap[c] for c in value)
    return b"(" + b"".join(
        bytes([b]) if 32 <= b <= 126 and b not in b"()\\"
        else ("\\%03o" % b).encode("ascii")
        if b < 32 or b > 126
        else b"\\" + bytes([b])
        for b in encoded
    ) + b")"


def source_cmap(document, resource):
    matches = [f for f in document[0].get_fonts() if f[4] == resource]
    if len(matches) != 1:
        raise ValueError(f"Missing or ambiguous font {resource}")
    typ, ref = document.xref_get_key(matches[0][0], "ToUnicode")
    if typ != "xref":
        raise ValueError("Expected an embedded ToUnicode map")
    source = document.xref_stream(int(ref.split()[0]))
    return {chr(int(dst, 16)): int(src, 16)
            for src, dst in re.findall(rb"<([0-9A-Fa-f]{2})>\s*<([0-9A-Fa-f]{4})>", source)
            if int(dst, 16) != 0}


def replace_text(path, resource, old_lines, new_lines):
    with fitz.open(path) as document:
        if len(document) != 1:
            raise ValueError(f"Expected a one-page guide: {path}")
        cmap = source_cmap(document, resource)

        def operators(lines):
            return b" ".join(pdf_string(line, cmap) + b" Tj T*" for line in lines)

        old = operators(old_lines)
        new = operators(new_lines)
        streams = [(xref, document.xref_stream(xref)) for xref in document[0].get_contents()]
        old_hits = [(xref, raw) for xref, raw in streams if old in raw]
        if not old_hits:
            if sum(raw.count(new) for _, raw in streams) == 1:
                return path.read_bytes()  # already corrected
            raise ValueError(f"Unexpected source text in {path}")
        if len(old_hits) != 1 or old_hits[0][1].count(old) != 1:
            raise ValueError(f"Ambiguous source text in {path}")
        xref, raw = old_hits[0]
        before = [(link.get("uri"), tuple(link["from"])) for link in document[0].get_links()]
        document.update_stream(xref, raw.replace(old, new, 1))
        out = document.tobytes(deflate=True)
    with fitz.open(stream=out, filetype="pdf") as check:
        page = check[0]
        if any(line not in page.get_text() for line in new_lines):
            raise ValueError(f"Missing corrected text in {path}")
        after = [(link.get("uri"), tuple(link["from"])) for link in page.get_links()]
        if before != after:
            raise ValueError(f"Link annotation changed in {path}")
    return out


def sync_archive(path, replacements):
    with ZipFile(path) as original:
        if original.testzip() is not None:
            raise ValueError(f"Corrupt archive: {path}")
        entries = original.infolist()
        if len(entries) != len({entry.filename for entry in entries}):
            raise ValueError(f"Duplicate archive member in {path}")
        hits = [entry for entry in entries if Path(entry.filename).name in replacements]
        if not hits:
            return
        if all(original.read(entry) == replacements[Path(entry.filename).name] for entry in hits):
            return
        tmp = path.with_suffix(".tmp.zip")
        with ZipFile(tmp, "w") as revised:
            revised.comment = original.comment
            for entry in entries:
                member = Path(entry.filename).name
                revised.writestr(entry, replacements.get(member, original.read(entry)))
    with ZipFile(tmp) as revised:
        if revised.testzip() is not None or revised.namelist() != [entry.filename for entry in entries]:
            raise ValueError(f"Archive validation failed: {path}")
    tmp.replace(path)


def main():
    spanish = "mapnero-iphone-first-map-es.pdf"
    turkish = "mapnero-iphone-first-map-tr.pdf"
    replacements = {
        spanish: replace_text(
            DOWNLOADS / spanish, "F2+0",
            ["3. Vuelve a abrirlo sin", "conexión"],
            ["3. Reabre sin conexión"],
        ),
        turkish: replace_text(
            DOWNLOADS / turkish, "F3+0",
            ["Kitaplık’tan Harita İçe Aktar ekranını aç.",
             "Dosyalar’dan seçeneğine dokunup örnek",
             "GeoPDF’yi seç."],
            ["Kitaplıktan Import Map ekranını aç.",
             "Select from Files (Dosyalardan Seç)",
             "seçeneğine dokun ve örnek GeoPDF’yi seç."],
        ),
    }
    for name, data in replacements.items():
        (DOWNLOADS / name).write_bytes(data)
    for path in sorted(DOWNLOADS.glob("mapnero-geopdf-*.zip")):
        if path.name.startswith(("mapnero-geopdf-practice-pack", "mapnero-geopdf-print-guides")):
            sync_archive(path, replacements)


if __name__ == "__main__":
    main()
