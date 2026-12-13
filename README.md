# TableSnap Pro – Instant Table & List Data Exporter

**100% Free & Open-Source Chrome Extension (Manifest V3)** to extract HTML tables and repeating lists from any webpage into **CSV, Clipboard (Google Sheets / Excel TSV), Native Excel (`.xlsx`), JSON, or Markdown** — completely locally in your browser with zero tracking and zero paywalls.

---

## Features

- **Automatic Table & Repeating List Detection**: Scans standard HTML `<table>` elements as well as repeating product grids, cards, and directory lists.
- **Interactive Visual Picker**: Hover and click any table, grid, or list item on a page to extract structured rows and columns.
- **Side Panel Live Preview**: View and filter extracted rows in real time alongside your active webpage.
- **1-Click Clean & Dedupe**: Remove duplicate rows, trim extra whitespace, and drop completely empty columns.
- **Auto-Pagination & Infinite Scroll**: Automatically scroll or click "Next" to merge multi-page data into a single dataset.
- **Multi-Format Exports (All Free & Unlimited)**:
  - **CSV** (RFC-4180 with UTF-8 BOM)
  - **Copy to Sheets** (TSV clipboard)
  - **Native Excel (`.xlsx`)** (pure JS OpenXML ZIP generator, zero dependencies)
  - **JSON** (structured array of objects)
  - **Markdown** (GitHub / Notion table)
- **100% Local & Private**: No backend, no analytics, no external network requests.

---

## Install Locally (Developer Mode)

1. Clone this repository:
   ```bash
   git clone https://github.com/KhangLama/tablesnap-pro.git
   ```
2. Open Chrome and navigate to `chrome://extensions`.
3. Enable **Developer mode** (top-right toggle).
4. Click **Load unpacked** and select this project folder.
5. Open `docs/demo-test-page.html` (or any website with tables/lists) and click the **TableSnap Pro** icon to open the Side Panel.

---

## Build Chrome Web Store Package

No `npm install` or bundler required. Run:

```bash
python3 scripts/package_extension.py
```

This creates a clean ZIP archive at `dist/tablesnap-pro-v1.1.0.zip` ready for Chrome Web Store upload.

---

## Project Structure

```text
├── manifest.json            # Chrome Extension Manifest V3
├── service-worker.js        # Side Panel & Context Menu background worker
├── content/
│   ├── extractor.js         # Table/list detector, Visual Picker, Auto-Pagination
│   └── picker.css           # In-page highlight & toast styles
├── sidepanel/
│   ├── sidepanel.html       # Side Panel UI
│   ├── sidepanel.css        # Side Panel styles
│   ├── sidepanel.js         # Side Panel controller
│   └── exporters.js         # Pure JS CSV, TSV, XLSX, JSON, Markdown exporters
├── icons/                   # Extension icons (16, 48, 128)
├── docs/                    # Landing page, demo test page, privacy policy
└── scripts/
    └── package_extension.py # Packaging script for Chrome Web Store
```

---

## Author & Contact

- **Author:** KhangLama
- **GitHub:** [https://github.com/KhangLama/tablesnap-pro](https://github.com/KhangLama/tablesnap-pro)
- **Email:** [lamminhkhang123a@gmail.com](mailto:lamminhkhang123a@gmail.com)

## Contributing

Contributions, bug reports, and feature requests are welcome! Feel free to open an issue or submit a pull request.

## License

Released under the [MIT License](LICENSE).
