# Chrome Web Store Listing — TableSnap Pro – Instant Table & List Data Exporter

> Last Updated: 2026-10-25

## Store Listing

**Extension Name** [REQUIRED]
TableSnap Pro – Instant Table & List Data Exporter

**Short Description** [REQUIRED]
Extract web tables and repeating lists to CSV, Excel (.xlsx), JSON, or Markdown in 1 click. Visual Picker & Auto-Paginate.

**Detailed Description** [REQUIRED]
Turn any webpage table, product directory, or repeating list into a clean spreadsheet in one click.

TableSnap Pro is a fast, privacy-first data extraction workspace that lives right in your browser's side panel. Whether you are researching market prices, compiling lead lists, analyzing financial tables, or moving web data into Google Sheets and Excel, TableSnap Pro eliminates tedious copy-pasting.

KEY FEATURES

Instant Table & Repeating List Detection
Automatically finds all standard tables as well as modern repeating product grids, search result cards, and directory lists on any webpage.

Interactive Visual Picker
Don't see your list in the automatic scan? Click "Visual Picker", hover over any repeating item on the webpage, and click once to capture the entire list into structured rows and columns.

Spacious Side Panel Live Preview
Preview all extracted rows and columns side-by-side with your webpage without blocking your view. Filter rows by keyword in real time before exporting.

All Features — 100% Free & Open Source
- Unlimited CSV & Clipboard (TSV) Exports: Download unlimited rows as UTF-8 CSV files or paste straight into Google Sheets and Excel.
- Native Excel (.xlsx) Export: Download formatted Excel workbooks with styled headers and typed numbers.
- JSON & Markdown Table Export: Export clean JSON arrays for developers or ready-to-paste Markdown tables for Notion and GitHub.
- Auto-Pagination & Infinite Scroll: Automatically scroll down or click "Next Page" to combine multi-page lists into a single dataset.
- 1-Click Data Cleaning: Instantly remove duplicate rows, trim extra whitespace, and strip empty columns.

HOW TO USE
1. Click the TableSnap Pro icon in your toolbar (or right-click anywhere on a page) to open the Side Panel.
2. Select any detected table or list from the dropdown — or click "Visual Picker" to select any repeating section on the page.
3. Preview and filter your data in real time.
4. Click "Export CSV", "Copy to Sheets", or choose Excel (.xlsx), JSON, or Markdown.

100% PRIVATE & LOCAL PROCESSING
All table scanning, data cleaning, and file generation happen locally inside your browser. Your extracted data and browsing activity never leave your computer and are never sent to any external server.

OPEN SOURCE & CONTACT
TableSnap Pro is 100% free and open-source (MIT License).
- GitHub: https://github.com/KhangLama/tablesnap-pro
- Contact / Support: lamminhkhang123a@gmail.com

**Category** [REQUIRED]
Productivity

**Single Purpose** [REQUIRED]
Extracts structured tables and repeating lists from web pages and exports them to spreadsheet and data formats (CSV, Excel, JSON, Markdown).

**Primary Language** [REQUIRED]
English

---

## Graphics & Assets

| Asset | Dimensions | Status | Filename |
|-------|-----------|--------|----------|
| Store Icon [REQUIRED] | 128×128 PNG | ✅ Ready | `icons/icon-128.png` |
| Screenshot 1 [REQUIRED] | 1280×800 | 🟡 Capture from demo page | `docs/demo-test-page.html` |
| Small Promo Tile [RECOMMENDED] | 440×280 | ⬜ Optional | |

---

## Permissions Justification

| Permission | Type | Justification |
|------------|------|---------------|
| `sidePanel` | permissions | Displays the live table preview, row filter, and export buttons in Chrome's side panel alongside the active webpage. |
| `tabs` | permissions | Identifies the active tab when switching pages so the Side Panel can display tables corresponding to the page the user is viewing. |
| `scripting` | permissions | Injects the table extractor and interactive visual element picker into the active webpage when the user scans a page that was opened prior to installing the extension. |
| `contextMenus` | permissions | Adds a right-click menu shortcut ("Extract Tables & Lists with TableSnap Pro") so users can launch the Side Panel directly from any webpage. |
| `<all_urls>` | host_permissions | Users extract tables and repeating lists from arbitrary websites across the web (financial portals, e-commerce catalogs, research directories). Because the Side Panel triggers extraction on whichever website the user is currently viewing, host access across URLs is required. |

---

## Privacy & Data Use

### Data Collection

**Does the extension collect user data?** No

| Data Type | Collected? | Transmitted Off-Device? | Purpose | Shared with Third Parties? |
|-----------|-----------|------------------------|---------|---------------------------|
| Personally identifiable info | No | No | N/A | No |
| Health info | No | No | N/A | No |
| Financial info | No | No | N/A | No |
| Authentication info | No | No | N/A | No |
| Personal communications | No | No | N/A | No |
| Location | No | No | N/A | No |
| Web history | No | No | N/A | No |
| User activity | No | No | N/A | No |
| Website content | No | No | Processed 100% locally in browser memory for user-initiated export | No |

### Data Use Certification
- [x] Data is NOT sold to third parties
- [x] Data is NOT used for purposes unrelated to the extension's core functionality
- [x] Data is NOT used for creditworthiness or lending purposes

---

## Privacy Policy

**Privacy Policy URL** [REQUIRED]
Host `docs/privacy.html` on GitHub Pages (e.g., `https://khanglama.github.io/tablesnap-pro/privacy.html`) and paste the URL in the Chrome Developer Dashboard.

---

## Distribution

**Visibility**: Public
**Regions**: All regions

---

## Version History

| Version | Date | Changes | Status |
|---------|------|---------|--------|
| 1.0.0 | 2026-10-25 | Initial public release of TableSnap Pro with Side Panel preview, Visual Picker, CSV/TSV/Excel/JSON/Markdown exports, 1-Click Data Cleaning, and Auto-Pagination. | Published |
| 1.1.0 | 2026-12-13 | Converted to 100% free & open-source (MIT). Removed license key checks, paywalls, and `storage` permission — all export formats and tools are unlocked for everyone. | Ready for Submission |
