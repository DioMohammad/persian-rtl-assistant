"""Package the extension without transforming the source files."""

import json
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "extension"
DIST = ROOT / "dist"


def main():
    manifest = json.loads((SOURCE / "manifest.json").read_text(encoding="utf-8"))
    version = manifest["version"]
    DIST.mkdir(exist_ok=True)
    target = DIST / f"Persian_RTL_Assistant_{version}.zip"
    files = sorted(path for path in SOURCE.rglob("*") if path.is_file())
    with ZipFile(target, "w", compression=ZIP_DEFLATED) as archive:
        for path in files:
            if path.name.startswith(".") or "__pycache__" in path.parts:
                continue
            info = ZipInfo(path.relative_to(SOURCE).as_posix(), date_time=(2020, 1, 1, 0, 0, 0))
            info.compress_type = ZIP_DEFLATED
            archive.writestr(info, path.read_bytes())
        license_info = ZipInfo("LICENSE", date_time=(2020, 1, 1, 0, 0, 0))
        license_info.compress_type = ZIP_DEFLATED
        archive.writestr(license_info, (ROOT / "LICENSE").read_bytes())
    with ZipFile(target) as archive:
        if archive.testzip() is not None or "manifest.json" not in archive.namelist():
            raise RuntimeError("Invalid extension archive")
    print(target)


if __name__ == "__main__":
    main()
