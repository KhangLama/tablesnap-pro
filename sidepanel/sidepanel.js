// TableSnap Pro - Side Panel Controller
// Manages page scanning, dataset selection, live filtering, 1-click cleaning, and multi-format exports

(() => {
  let datasets = [];
  let currentDataset = null;
  let filteredRows = [];

  // DOM References
  const btnScanPage = document.getElementById('btn-scan-page');
  const btnVisualPicker = document.getElementById('btn-visual-picker');
  const datasetSelect = document.getElementById('dataset-select');
  const datasetCountLabel = document.getElementById('dataset-count-label');
  const metaRows = document.getElementById('meta-rows');
  const metaCols = document.getElementById('meta-cols');
  const metaType = document.getElementById('meta-type');
  const btnCleanData = document.getElementById('btn-clean-data');
  const btnAutoPaginate = document.getElementById('btn-auto-paginate');
  const searchFilter = document.getElementById('search-filter');
  const emptyState = document.getElementById('empty-state');
  const previewTable = document.getElementById('preview-table');
  const previewThead = document.getElementById('preview-thead');
  const previewTbody = document.getElementById('preview-tbody');

  // Export buttons
  const btnExportCsv = document.getElementById('btn-export-csv');
  const btnCopyClipboard = document.getElementById('btn-copy-clipboard');
  const btnExportXlsx = document.getElementById('btn-export-xlsx');
  const btnExportJson = document.getElementById('btn-export-json');
  const btnExportMd = document.getElementById('btn-export-md');
  const panelToast = document.getElementById('panel-toast');

  function showPanelToast(msg, isError = false) {
    panelToast.textContent = msg;
    panelToast.style.background = isError ? '#EF4444' : '#10B981';
    panelToast.style.color = isError ? '#FFFFFF' : '#06281E';
    panelToast.classList.remove('hidden');
    setTimeout(() => {
      panelToast.classList.add('hidden');
    }, 2800);
  }

  async function getActiveTab() {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    return tab;
  }

  // Ensure content script is injected on the active tab (handles already-open tabs)
  async function sendToActiveTab(payload) {
    const tab = await getActiveTab();
    if (!tab?.id || !tab.url || /^(chrome|edge|about|chrome-extension):/i.test(tab.url)) {
      return { ok: false, restricted: true };
    }
    try {
      const res = await chrome.tabs.sendMessage(tab.id, payload);
      return res;
    } catch (_) {
      // Inject content script & CSS dynamically if tab was open before extension install
      try {
        await chrome.scripting.insertCSS({
          target: { tabId: tab.id },
          files: ['content/picker.css']
        });
        await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          files: ['content/extractor.js']
        });
        return await chrome.tabs.sendMessage(tab.id, payload);
      } catch (err) {
        return { ok: false, error: String(err) };
      }
    }
  }

  // Scan the current webpage for tables and repeating lists
  async function scanCurrentPage() {
    btnScanPage.disabled = true;
    btnScanPage.innerHTML = '<span>⏳ Scanning...</span>';

    const res = await sendToActiveTab({ type: 'TABLESNAP_SCAN_PAGE' });
    btnScanPage.disabled = false;
    btnScanPage.innerHTML = '<span>🔍 Rescan Page</span>';

    if (res?.restricted) {
      datasetSelect.innerHTML = '<option value="">Open any standard website to extract data</option>';
      datasetCountLabel.textContent = 'System page';
      renderDataset(null);
      return;
    }

    if (!res?.ok || !Array.isArray(res.datasets)) {
      datasetSelect.innerHTML = '<option value="">Could not scan this page (Try refreshing tab)</option>';
      datasetCountLabel.textContent = '0 found';
      renderDataset(null);
      return;
    }

    datasets = res.datasets;
    populateDatasetDropdown();
  }

  function populateDatasetDropdown(selectedId = null) {
    datasetCountLabel.textContent = `${datasets.length} found`;
    datasetSelect.innerHTML = '';

    if (datasets.length === 0) {
      const opt = document.createElement('option');
      opt.value = '';
      opt.textContent = 'No automatic tables found — Click Visual Picker 🎯';
      datasetSelect.appendChild(opt);
      renderDataset(null);
      return;
    }

    datasets.forEach((d, idx) => {
      const opt = document.createElement('option');
      opt.value = d.id;
      opt.textContent = `${idx + 1}. ${d.name}`;
      datasetSelect.appendChild(opt);
    });

    const target = (selectedId && datasets.find(d => d.id === selectedId)) || datasets[0];
    datasetSelect.value = target.id;
    renderDataset(target);
  }

  function renderDataset(dataset) {
    currentDataset = dataset;
    if (!dataset) {
      metaRows.textContent = '0 rows';
      metaCols.textContent = '0 columns';
      metaType.textContent = 'None';
      emptyState.classList.remove('hidden');
      previewTable.classList.add('hidden');
      return;
    }

    const query = searchFilter.value.trim().toLowerCase();
    filteredRows = query
      ? dataset.rows.filter(row => row.some(cell => String(cell).toLowerCase().includes(query)))
      : dataset.rows;

    metaRows.textContent = `${filteredRows.length} rows`;
    metaCols.textContent = `${dataset.headers.length} columns`;
    metaType.textContent = dataset.type === 'table' ? 'HTML Table' : 'Repeating List';

    emptyState.classList.add('hidden');
    previewTable.classList.remove('hidden');

    // Render Table Header
    previewThead.innerHTML = '';
    const trHead = document.createElement('tr');
    dataset.headers.forEach((h) => {
      const th = document.createElement('th');
      th.textContent = h;
      th.title = h;
      trHead.appendChild(th);
    });
    previewThead.appendChild(trHead);

    // Render up to 150 preview rows for crisp UI responsiveness (exports include ALL rows)
    previewTbody.innerHTML = '';
    const maxPreview = Math.min(filteredRows.length, 150);
    for (let i = 0; i < maxPreview; i++) {
      const row = filteredRows[i];
      const tr = document.createElement('tr');
      dataset.headers.forEach((_, colIdx) => {
        const td = document.createElement('td');
        const val = row[colIdx] ?? '';
        td.textContent = val;
        td.title = val;
        tr.appendChild(td);
      });
      previewTbody.appendChild(tr);
    }
  }

  function getSafeFilename(ext) {
    const base = (currentDataset?.name || 'tablesnap-export')
      .replace(/\(\d+.*?\)/g, '')
      .replace(/[^a-z0-9-_]+/gi, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '')
      .toLowerCase()
      .slice(0, 40) || 'tablesnap-data';
    const stamp = new Date().toISOString().slice(0, 10);
    return `${base}-${stamp}.${ext}`;
  }

  function requireDataset() {
    if (!currentDataset || !filteredRows.length) {
      showPanelToast('Please scan or select a table/list first!', true);
      return false;
    }
    return true;
  }

  // Event Listeners: Scanning & Visual Picker
  btnScanPage.addEventListener('click', scanCurrentPage);

  btnVisualPicker.addEventListener('click', async () => {
    const res = await sendToActiveTab({ type: 'TABLESNAP_START_PICKER' });
    if (res?.ok) {
      showPanelToast('Hover & click any table or list on the webpage!');
    } else {
      showPanelToast('Cannot start picker on this system tab.', true);
    }
  });

  datasetSelect.addEventListener('change', async () => {
    const chosen = datasets.find(d => d.id === datasetSelect.value);
    renderDataset(chosen || null);
    if (chosen) {
      await sendToActiveTab({ type: 'TABLESNAP_HIGHLIGHT_DATASET', datasetId: chosen.id });
    }
  });

  searchFilter.addEventListener('input', () => {
    renderDataset(currentDataset);
  });

  // Smart Tool 1: 1-Click Clean & Deduplicate
  btnCleanData.addEventListener('click', () => {
    if (!requireDataset()) return;

    const seen = new Set();
    const dedupedRows = [];
    currentDataset.rows.forEach(row => {
      const cleanedRow = row.map(c => String(c ?? '').replace(/\s+/g, ' ').trim());
      const sig = cleanedRow.join('||');
      if (cleanedRow.some(Boolean) && !seen.has(sig)) {
        seen.add(sig);
        dedupedRows.push(cleanedRow);
      }
    });

    // Drop completely empty columns
    const nonEmptyColIndices = currentDataset.headers
      .map((_, cIdx) => cIdx)
      .filter(cIdx => dedupedRows.some(r => r[cIdx] !== ''));

    if (nonEmptyColIndices.length > 0) {
      currentDataset.headers = nonEmptyColIndices.map(cIdx => currentDataset.headers[cIdx]);
      currentDataset.rows = dedupedRows.map(r => nonEmptyColIndices.map(cIdx => r[cIdx]));
    } else {
      currentDataset.rows = dedupedRows;
    }

    currentDataset.rowCount = currentDataset.rows.length;
    currentDataset.colCount = currentDataset.headers.length;
    renderDataset(currentDataset);
    showPanelToast(`Cleaned! ${currentDataset.rowCount} unique rows × ${currentDataset.colCount} active columns.`);
  });

  // Smart Tool 2: Auto-Pagination & Infinite Scroll Harvester
  btnAutoPaginate.addEventListener('click', async () => {
    if (!requireDataset()) return;

    btnAutoPaginate.disabled = true;
    const originalHtml = btnAutoPaginate.innerHTML;
    btnAutoPaginate.innerHTML = '<span>⏳ Paginating...</span>';

    const res = await sendToActiveTab({
      type: 'TABLESNAP_AUTO_PAGINATE',
      datasetId: currentDataset.id,
      maxPages: 5,
      delayMs: 1200
    });

    btnAutoPaginate.disabled = false;
    btnAutoPaginate.innerHTML = originalHtml;

    if (res?.ok && res.dataset) {
      const idx = datasets.findIndex(d => d.id === res.dataset.id);
      if (idx !== -1) datasets[idx] = res.dataset;
      populateDatasetDropdown(res.dataset.id);
      showPanelToast(`Harvested ${res.dataset.rowCount} rows across ${res.pagesVisited} pages!`);
    } else {
      showPanelToast(res?.error || 'Auto-pagination finished.', false);
    }
  });

  // Free Exports: Unlimited CSV & Copy to Clipboard (TSV)
  btnExportCsv.addEventListener('click', () => {
    if (!requireDataset()) return;
    const csv = TableSnapExporters.toCSV(currentDataset.headers, filteredRows);
    TableSnapExporters.triggerDownload(csv, getSafeFilename('csv'), 'text/csv;charset=utf-8');
    showPanelToast(`Exported ${filteredRows.length} rows to CSV!`);
  });

  btnCopyClipboard.addEventListener('click', async () => {
    if (!requireDataset()) return;
    const tsv = TableSnapExporters.toTSV(currentDataset.headers, filteredRows);
    await navigator.clipboard.writeText(tsv);
    showPanelToast(`Copied ${filteredRows.length} rows! Paste directly into Google Sheets or Excel.`);
  });

  // Multi-Format Exports: Native Excel (.xlsx), JSON, Markdown
  btnExportXlsx.addEventListener('click', () => {
    if (!requireDataset()) return;
    const blob = TableSnapExporters.toXLSXBlob(currentDataset.headers, filteredRows, 'TableSnap Data');
    TableSnapExporters.triggerDownload(blob, getSafeFilename('xlsx'));
    showPanelToast(`Exported ${filteredRows.length} rows to Excel (.xlsx)!`);
  });

  btnExportJson.addEventListener('click', () => {
    if (!requireDataset()) return;
    const json = TableSnapExporters.toJSON(currentDataset.headers, filteredRows);
    TableSnapExporters.triggerDownload(json, getSafeFilename('json'), 'application/json;charset=utf-8');
    showPanelToast(`Exported ${filteredRows.length} objects to JSON!`);
  });

  btnExportMd.addEventListener('click', () => {
    if (!requireDataset()) return;
    const md = TableSnapExporters.toMarkdown(currentDataset.headers, filteredRows);
    TableSnapExporters.triggerDownload(md, getSafeFilename('md'), 'text/markdown;charset=utf-8');
    showPanelToast(`Exported ${filteredRows.length} rows to Markdown Table!`);
  });

  // Listen for Visual Picker results from Content Script
  chrome.runtime.onMessage.addListener((message) => {
    if (message?.type === 'TABLESNAP_PICKER_RESULT' && message.dataset) {
      datasets = Array.isArray(message.allDatasets) && message.allDatasets.length
        ? message.allDatasets
        : [message.dataset, ...datasets];
      populateDatasetDropdown(message.dataset.id);
      showPanelToast(`Picked ${message.dataset.rowCount} rows!`);
    }
  });

  // Auto-rescan when user switches tabs or finishes loading a new page
  chrome.tabs.onActivated.addListener(() => {
    scanCurrentPage();
  });

  chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    if (changeInfo.status === 'complete' && tab.active) {
      scanCurrentPage();
    }
  });

  // Initialize on panel open
  scanCurrentPage();
})();
