"""Bundle the published MapNero practice files without changing their contents."""

from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

DOWNLOADS = Path(__file__).resolve().parent.parent / "downloads"
FILES = (
    "mapnero-geopdf-classroom-handout.pdf",
    "mapnero-iphone-first-map-en.pdf",
    "mapnero-android-first-map-en.pdf",
    "mapnero-practice-map.pdf",
    "mapnero-practice-map-plain.pdf",
    "mapnero-practice-track.gpx",
    "mapnero-practice-map-readme.txt",
)
INSTRUCTIONS = """MapNero GeoPDF classroom practice

Extract this ZIP before opening the files. The practice uses a fictional island.

1. Open the classroom handout and compare the GeoPDF with the plain PDF.
2. Use the included quick-start sheet for iPhone or Android to import
   mapnero-practice-map.pdf in MapNero Free.
3. Compare the printed reference coordinates and reopen the map offline.
4. Use the optional GPX file to compare its path with points A, B and C.

The plain PDF has the same printed map but lacks geographic placement. The
island and track are fictional and are for practice only.

Download MapNero
https://www.mapnero.com/start.html#download

Import steps
https://www.mapnero.com/geopdf-maps.html#import-steps

Expected results
https://www.mapnero.com/geopdf-maps.html#classroom-exercise
"""


def write_pack(filename, entries):
    with ZipFile(DOWNLOADS / filename, "w") as archive:
        for name, contents in entries:
            entry = ZipInfo(name, date_time=(2026, 12, 5, 0, 0, 0))
            entry.external_attr = 0o100644 << 16
            archive.writestr(entry, contents, compress_type=ZIP_DEFLATED)


def build():
    entries = [("START-HERE.txt", INSTRUCTIONS.encode("utf-8"))]
    entries.extend((name, (DOWNLOADS / name).read_bytes()) for name in FILES)
    write_pack("mapnero-geopdf-practice-pack.zip", entries)


if __name__ == "__main__":
    build()
