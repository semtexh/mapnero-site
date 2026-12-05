"""Build the synthetic Practice Island File Geodatabase download with GDAL."""

import json
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo


OUTPUT = Path(__file__).resolve().parents[1] / "downloads" / "mapnero-practice-island.gdb.zip"
LAYERS = {
    "SurveyPoints": (
        "Point",
        [
            ("A", [0.0044, 0.0060], {"status": "checked", "visits": 2}),
            ("B", [0.0082, 0.0084], {"status": "pending", "visits": 0}),
            ("C", [0.0144, 0.0138], {"status": "checked", "visits": 1}),
            ("D", [0.0120, 0.0162], {"status": "pending", "visits": 0}),
        ],
    ),
    "SurveyRoutes": (
        "LineString",
        [
            ("R1", [[0.0044, 0.0060], [0.0082, 0.0084], [0.0144, 0.0138]], {"name": "East route"}),
            ("R2", [[0.0082, 0.0084], [0.0107, 0.0114], [0.0120, 0.0162]], {"name": "North route"}),
        ],
    ),
    "SurveyZones": (
        "Polygon",
        [
            ("Z1", [[[0.0038, 0.0054], [0.0050, 0.0054], [0.0050, 0.0066], [0.0038, 0.0066], [0.0038, 0.0054]]], {"name": "West plot"}),
            ("Z2", [[[0.0138, 0.0131], [0.0150, 0.0131], [0.0150, 0.0145], [0.0138, 0.0145], [0.0138, 0.0131]]], {"name": "East plot"}),
        ],
    ),
}


def build():
    with TemporaryDirectory() as directory:
        root = Path(directory)
        database = root / "MapNeroPracticeIsland.gdb"
        for layer, (geometry_type, records) in LAYERS.items():
            source = root / f"{layer}.geojson"
            source.write_text(json.dumps({
                "type": "FeatureCollection",
                "features": [
                    {
                        "type": "Feature",
                        "geometry": {"type": geometry_type, "coordinates": coordinates},
                        "properties": {"record_id": record_id, **attributes},
                    }
                    for record_id, coordinates, attributes in records
                ],
            }), encoding="utf-8")
            command = ["ogr2ogr", "-f", "OpenFileGDB", "--config", "OPENFILEGDB_DEFAULT_STRING_WIDTH", "64"]
            if database.exists():
                command.append("-update")
            subprocess.run([*command, str(database), str(source), "-nln", layer], check=True)

        generated = root / OUTPUT.name
        with ZipFile(generated, "w", ZIP_DEFLATED) as archive:
            for path in sorted(database.iterdir()):
                entry = ZipInfo(f"{database.name}/{path.name}", date_time=(2026, 12, 5, 0, 0, 0))
                entry.external_attr = 0o100644 << 16
                archive.writestr(entry, path.read_bytes(), compress_type=ZIP_DEFLATED)
        OUTPUT.write_bytes(generated.read_bytes())


if __name__ == "__main__":
    build()
