#!/usr/bin/env python3
"""Package TableSnap Pro into a clean ZIP archive ready for Chrome Web Store upload."""
import os
import zipfile

INCLUDE_PATHS = [
    "manifest.json",
    "service-worker.js",
    "icons/icon-16.png",
    "icons/icon-48.png",
    "icons/icon-128.png",
    "content/extractor.js",
    "content/picker.css",
    "sidepanel/sidepanel.html",
    "sidepanel/sidepanel.css",
    "sidepanel/sidepanel.js",
    "sidepanel/exporters.js",
]

def main():
    os.makedirs("dist", exist_ok=True)
    zip_path = os.path.join("dist", "tablesnap-pro-v1.1.0.zip")
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
        for rel_path in INCLUDE_PATHS:
            if not os.path.exists(rel_path):
                raise FileNotFoundError(f"Missing required extension file: {rel_path}")
            zf.write(rel_path, rel_path)
    size_kb = os.path.getsize(zip_path) / 1024
    print(f"Created Chrome Web Store package: {zip_path} ({size_kb:.1f} KB)")

if __name__ == "__main__":
    main()
