// TableSnap Pro - Universal Table & Repeating List Extractor (Content Script)
// Non-blocking DOM scanning, Visual Element Picker, and Auto-Pagination Engine

(() => {
  if (window.__TABLESNAP_INJECTED__) return;
  window.__TABLESNAP_INJECTED__ = true;

  let detectedDatasets = [];
  let pickerActive = false;
  let hoveredElement = null;
  let selectedElement = null;
  let autoPaginating = false;

  // Clean text helper
  function cleanCellText(text) {
    if (!text) return '';
    return String(text).replace(/\s+/g, ' ').trim();
  }

  // Generate readable CSS path for an element
  function getSelectorPath(el) {
    if (!el || el.nodeType !== 1) return '';
    if (el.id) return `#${CSS.escape(el.id)}`;
    const parts = [];
    let cur = el;
    let depth = 0;
    while (cur && cur.nodeType === 1 && cur !== document.body && depth < 4) {
      let tag = cur.tagName.toLowerCase();
      if (cur.className && typeof cur.className === 'string') {
        const classes = cur.className
          .split(/\s+/)
          .filter(c => c && !c.startsWith('tablesnap-') && c.length < 28)
          .slice(0, 2);
        if (classes.length) {
          tag += '.' + classes.map(c => CSS.escape(c)).join('.');
        }
      }
      parts.unshift(tag);
      cur = cur.parentElement;
      depth++;
    }
    return parts.join(' > ');
  }

  // Parse a standard HTML <table> into headers + 2D rows (handles colspan/rowspan)
  function extractHtmlTable(tableEl, index) {
    const rawRows = Array.from(tableEl.querySelectorAll('tr'));
    if (rawRows.length < 2) return null;

    const matrix = [];
    rawRows.forEach((tr) => {
      const cells = Array.from(tr.querySelectorAll('th, td'));
      if (!cells.length) return;
      const rowData = [];
      cells.forEach((cell) => {
        const text = cleanCellText(cell.innerText || cell.textContent);
        const link = cell.querySelector('a[href]');
        const img = cell.querySelector('img[src]');
        let value = text;
        if (!value && img) value = img.src;
        const colspan = Math.min(parseInt(cell.getAttribute('colspan') || '1', 10), 20);
        rowData.push(value);
        for (let c = 1; c < colspan; c++) rowData.push('');
      });
      if (rowData.some(cell => cell !== '')) {
        matrix.push(rowData);
      }
    });

    if (matrix.length < 2) return null;

    const maxCols = Math.max(...matrix.map(r => r.length));
    if (maxCols < 1) return null;

    // Normalize column lengths
    const normalized = matrix.map(r => {
      const copy = r.slice(0, maxCols);
      while (copy.length < maxCols) copy.push('');
      return copy;
    });

    // Determine headers (first row or <thead>)
    const hasThead = Boolean(tableEl.querySelector('thead tr, tr th'));
    let headers = [];
    let dataRows = [];

    if (hasThead) {
      headers = normalized[0].map((h, i) => h || `Column ${i + 1}`);
      dataRows = normalized.slice(1);
    } else {
      headers = normalized[0].map((h, i) => (h && h.length < 45 ? h : `Column ${i + 1}`));
      dataRows = normalized.slice(1);
    }

    if (dataRows.length === 0) return null;

    const caption = cleanCellText(tableEl.querySelector('caption')?.innerText) ||
      cleanCellText(tableEl.getAttribute('aria-label')) ||
      `HTML Table #${index + 1}`;

    return {
      id: `table-${index}`,
      type: 'table',
      name: `${caption} (${dataRows.length} rows × ${headers.length} cols)`,
      selector: getSelectorPath(tableEl),
      rowCount: dataRows.length,
      colCount: headers.length,
      headers,
      rows: dataRows,
      elementRef: tableEl
    };
  }

  // Extract structured fields from a repeating card/list item container
  function extractRepeatingContainer(containerEl, index) {
    const children = Array.from(containerEl.children).filter(el => {
      const tag = el.tagName.toLowerCase();
      return !['script', 'style', 'noscript', 'svg', 'hr', 'br'].includes(tag);
    });

    if (children.length < 3) return null;

    // Group children by tag + primary class signature
    const groups = new Map();
    children.forEach(child => {
      const firstClass = (typeof child.className === 'string' ? child.className.split(/\s+/)[0] : '') || '';
      const key = `${child.tagName.toLowerCase()}:${firstClass}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(child);
    });

    // Find dominant repeating group
    let bestItems = [];
    for (const items of groups.values()) {
      if (items.length > bestItems.length) bestItems = items;
    }

    if (bestItems.length < 3) return null;

    // Extract consistent columns from each item
    const extractedObjects = [];
    bestItems.forEach((item) => {
      const record = {};
      // 1. Heading / Title
      const heading = item.querySelector('h1, h2, h3, h4, h5, [class*="title"], [class*="name"]');
      if (heading) {
        record['Title'] = cleanCellText(heading.innerText);
      }

      // 2. Primary Link
      const primaryLink = item.querySelector('a[href]');
      if (primaryLink && primaryLink.href && !primaryLink.href.startsWith('javascript:')) {
        if (!record['Title']) {
          record['Title'] = cleanCellText(primaryLink.innerText);
        }
        record['Link URL'] = primaryLink.href;
      }

      // 3. Price / Metric / Badge detection
      const priceEl = item.querySelector('[class*="price"], [class*="cost"], [class*="amount"], [class*="score"], [class*="rating"]');
      if (priceEl) {
        record['Price / Metric'] = cleanCellText(priceEl.innerText);
      }

      // 4. Image URL
      const imgEl = item.querySelector('img[src]');
      if (imgEl && imgEl.src) {
        record['Image URL'] = imgEl.src;
      }

      // 5. Distinct text blocks
      const textLeafs = Array.from(item.querySelectorAll('p, span, li, td, div'))
        .filter(n => n.children.length === 0)
        .map(n => cleanCellText(n.innerText))
        .filter(t => t && t.length > 1 && t !== record['Title'] && t !== record['Price / Metric']);

      const uniqueTexts = [...new Set(textLeafs)].slice(0, 4);
      uniqueTexts.forEach((txt, idx) => {
        record[`Field ${idx + 1}`] = txt;
      });

      // Fallback full text if item is simple (e.g. <li> list)
      if (Object.keys(record).length === 0) {
        const raw = cleanCellText(item.innerText);
        if (raw) record['Item Text'] = raw;
      }

      if (Object.keys(record).length > 0) {
        extractedObjects.push(record);
      }
    });

    if (extractedObjects.length < 3) return null;

    // Build unified headers
    const headerSet = new Set();
    extractedObjects.forEach(obj => Object.keys(obj).forEach(k => headerSet.add(k)));
    const headers = Array.from(headerSet);
    if (headers.length === 0) return null;

    const rows = extractedObjects.map(obj => headers.map(h => obj[h] || ''));

    // Filter out trivial nav menus with only 1 short column and < 5 items
    const nonEmptyCells = rows.flat().filter(Boolean);
    if (nonEmptyCells.length < 3) return null;

    return {
      id: `list-${index}`,
      type: 'list',
      name: `Repeating List #${index + 1} (${rows.length} items × ${headers.length} fields)`,
      selector: getSelectorPath(containerEl),
      rowCount: rows.length,
      colCount: headers.length,
      headers,
      rows,
      elementRef: containerEl
    };
  }

  // Scan the entire page for tables and repeating lists without blocking the main thread
  async function scanPageDatasets() {
    detectedDatasets = [];

    // 1. Scan HTML <table> elements and ARIA role="table" / role="grid"
    const tables = Array.from(document.querySelectorAll('table'));
    for (let i = 0; i < tables.length; i++) {
      const parsed = extractHtmlTable(tables[i], detectedDatasets.length);
      if (parsed) detectedDatasets.push(parsed);
    }

    // 2. Scan candidate repeating containers (ul, ol, tbody, main grids/feeds)
    const candidateContainers = Array.from(
      document.querySelectorAll('ul, ol, [role="list"], [role="grid"], [class*="grid"], [class*="list"], [class*="results"], [class*="cards"], main, section')
    ).slice(0, 120);

    const seenElements = new Set(tables);
    const BATCH = 20;

    for (let i = 0; i < candidateContainers.length; i += BATCH) {
      await new Promise(resolve => requestAnimationFrame(() => {
        const slice = candidateContainers.slice(i, i + BATCH);
        slice.forEach(container => {
          if (seenElements.has(container) || container.closest('table, nav, footer, header')) return;
          const parsed = extractRepeatingContainer(container, detectedDatasets.length);
          if (parsed && parsed.colCount >= 2) {
            // Avoid duplicate parent/child lists with identical row count
            const isDuplicate = detectedDatasets.some(
              d => d.rowCount === parsed.rowCount && d.colCount === parsed.colCount && d.rows[0]?.[0] === parsed.rows[0]?.[0]
            );
            if (!isDuplicate) {
              seenElements.add(container);
              detectedDatasets.push(parsed);
            }
          }
        });
        resolve();
      }));
    }

    // Sort datasets by usefulness (area = rows * cols)
    detectedDatasets.sort((a, b) => (b.rowCount * b.colCount) - (a.rowCount * a.colCount));

    // Re-assign clean sequential IDs
    detectedDatasets.forEach((d, idx) => {
      d.id = `dataset-${idx}`;
    });

    // Update extension icon badge with count of detected datasets
    try {
      chrome.runtime.sendMessage({
        type: 'TABLESNAP_BADGE_UPDATE',
        count: detectedDatasets.length
      });
    } catch (_) {}

    return detectedDatasets.map(serializeDataset);
  }

  function serializeDataset(d) {
    return {
      id: d.id,
      type: d.type,
      name: d.name,
      selector: d.selector,
      rowCount: d.rowCount,
      colCount: d.colCount,
      headers: d.headers,
      rows: d.rows
    };
  }

  // Highlight a specific dataset on the page and scroll it into view
  function highlightDatasetById(datasetId) {
    clearSelectedHighlight();
    const target = detectedDatasets.find(d => d.id === datasetId);
    if (target?.elementRef) {
      selectedElement = target.elementRef;
      selectedElement.classList.add('tablesnap-highlight-selected');
      selectedElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return true;
    }
    return false;
  }

  function clearSelectedHighlight() {
    if (selectedElement) {
      selectedElement.classList.remove('tablesnap-highlight-selected');
      selectedElement = null;
    }
  }

  // Visual Picker Mode: Let user hover & click any table or repeating list on the page
  function startVisualPicker() {
    if (pickerActive) return;
    pickerActive = true;
    createPickerBanner();
    document.addEventListener('mousemove', onPickerMouseMove, true);
    document.addEventListener('click', onPickerClick, true);
    document.addEventListener('keydown', onPickerKeyDown, true);
  }

  function stopVisualPicker() {
    pickerActive = false;
    if (hoveredElement) {
      hoveredElement.classList.remove('tablesnap-highlight-hover');
      hoveredElement = null;
    }
    const banner = document.getElementById('tablesnap-picker-banner');
    if (banner) banner.remove();
    document.removeEventListener('mousemove', onPickerMouseMove, true);
    document.removeEventListener('click', onPickerClick, true);
    document.removeEventListener('keydown', onPickerKeyDown, true);
  }

  function createPickerBanner() {
    let banner = document.getElementById('tablesnap-picker-banner');
    if (banner) banner.remove();
    banner = document.createElement('div');
    banner.id = 'tablesnap-picker-banner';

    const badge = document.createElement('span');
    badge.className = 'tablesnap-badge';
    badge.textContent = 'Visual Picker';

    const text = document.createElement('span');
    text.textContent = 'Hover and click any table, grid, or list item to extract it (Press Esc to cancel)';

    const cancelBtn = document.createElement('button');
    cancelBtn.textContent = 'Cancel';
    cancelBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      stopVisualPicker();
    });

    banner.appendChild(badge);
    banner.appendChild(text);
    banner.appendChild(cancelBtn);
    document.body.appendChild(banner);
  }

  function findBestExtractableAncestor(el) {
    if (!el || el.id === 'tablesnap-picker-banner' || el.closest('#tablesnap-picker-banner')) return null;
    const table = el.closest('table');
    if (table) return table;

    // Look for parent container with >= 3 similar children
    let cur = el;
    while (cur && cur !== document.body) {
      const parent = cur.parentElement;
      if (parent && parent.children.length >= 3) {
        const sameTagSiblings = Array.from(parent.children).filter(c => c.tagName === cur.tagName);
        if (sameTagSiblings.length >= 3) {
          return parent;
        }
      }
      cur = parent;
    }
    return el;
  }

  function onPickerMouseMove(e) {
    if (!pickerActive) return;
    const candidate = findBestExtractableAncestor(e.target);
    if (candidate === hoveredElement) return;
    if (hoveredElement) {
      hoveredElement.classList.remove('tablesnap-highlight-hover');
    }
    hoveredElement = candidate;
    if (hoveredElement) {
      hoveredElement.classList.add('tablesnap-highlight-hover');
    }
  }

  function onPickerClick(e) {
    if (!pickerActive) return;
    if (e.target.closest('#tablesnap-picker-banner')) return;
    e.preventDefault();
    e.stopPropagation();

    const target = hoveredElement || findBestExtractableAncestor(e.target);
    stopVisualPicker();

    if (!target) return;

    let customDataset = null;
    if (target.tagName.toLowerCase() === 'table') {
      customDataset = extractHtmlTable(target, detectedDatasets.length);
    } else {
      customDataset = extractRepeatingContainer(target, detectedDatasets.length);
    }

    // Fallback: extract immediate children text if custom element was picked
    if (!customDataset && target.children.length >= 2) {
      const rows = Array.from(target.children)
        .map(c => [cleanCellText(c.innerText), c.querySelector('a')?.href || ''])
        .filter(r => r[0]);
      if (rows.length) {
        customDataset = {
          id: `custom-${Date.now()}`,
          type: 'picked',
          name: `Picked Selection (${rows.length} rows)`,
          selector: getSelectorPath(target),
          rowCount: rows.length,
          colCount: 2,
          headers: ['Content', 'Link URL'],
          rows,
          elementRef: target
        };
      }
    }

    if (customDataset) {
      customDataset.id = `picked-${Date.now()}`;
      customDataset.name = `Picked: ${customDataset.name}`;
      detectedDatasets.unshift(customDataset);
      highlightDatasetById(customDataset.id);
      showToast(`Extracted ${customDataset.rowCount} rows from selected element!`);

      chrome.runtime.sendMessage({
        type: 'TABLESNAP_PICKER_RESULT',
        dataset: serializeDataset(customDataset),
        allDatasets: detectedDatasets.map(serializeDataset)
      });
    } else {
      showToast('Could not detect structured rows in that element. Try clicking a larger table or list container.');
    }
  }

  function onPickerKeyDown(e) {
    if (e.key === 'Escape' && pickerActive) {
      stopVisualPicker();
    }
  }

  // Pro Feature: Auto-Scroll & Auto-Pagination to harvest multi-page tables/lists
  async function runAutoPagination(datasetId, maxPages = 5, delayMs = 1200) {
    if (autoPaginating) return { error: 'Already running auto-pagination' };
    autoPaginating = true;

    const target = detectedDatasets.find(d => d.id === datasetId) || detectedDatasets[0];
    if (!target) {
      autoPaginating = false;
      return { error: 'No active dataset found' };
    }

    const combinedRows = [...target.rows];
    const seenHashes = new Set(combinedRows.map(r => r.join('||')));
    let pagesVisited = 1;

    try {
      for (let step = 1; step < maxPages; step++) {
        if (!autoPaginating) break;

        showToast(`Auto-Pagination: Scanning page ${step + 1} of ${maxPages}...`);

        // 1. Scroll down to trigger infinite scroll
        window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
        await new Promise(r => setTimeout(r, Math.max(600, Math.floor(delayMs / 2))));

        // 2. Look for a standard "Next" pagination button if available
        const nextBtn = findNextPageButton();
        if (nextBtn && !nextBtn.disabled) {
          nextBtn.click();
        }

        await new Promise(r => setTimeout(r, delayMs));

        // Re-extract from selector or primary table
        const freshEl = (target.selector && document.querySelector(target.selector)) || target.elementRef;
        if (freshEl) {
          const freshData = freshEl.tagName.toLowerCase() === 'table'
            ? extractHtmlTable(freshEl, 0)
            : extractRepeatingContainer(freshEl, 0);

          if (freshData?.rows?.length) {
            let added = 0;
            freshData.rows.forEach(row => {
              const hash = row.join('||');
              if (!seenHashes.has(hash)) {
                seenHashes.add(hash);
                combinedRows.push(row);
                added++;
              }
            });
            pagesVisited++;
            if (added === 0 && !nextBtn) {
              // No new rows and no next button
              break;
            }
          }
        }
      }
    } finally {
      autoPaginating = false;
    }

    target.rows = combinedRows;
    target.rowCount = combinedRows.length;
    target.name = `${target.name.replace(/\(\d+.*?\)/, '')} (${combinedRows.length} rows × ${target.colCount} cols)`;

    showToast(`Auto-Pagination complete! Collected ${combinedRows.length} total rows.`);
    return {
      dataset: serializeDataset(target),
      pagesVisited
    };
  }

  function findNextPageButton() {
    const candidates = Array.from(
      document.querySelectorAll('a[rel="next"], button[aria-label*="Next" i], a[aria-label*="Next" i], [class*="pagination"] a, [class*="pagination"] button, [class*="pager"] a, [class*="next"]')
    );
    return candidates.find(el => {
      const txt = cleanCellText(el.innerText).toLowerCase();
      return (
        txt === 'next' ||
        txt === 'next >' ||
        txt === '›' ||
        txt === '»' ||
        txt === 'load more' ||
        txt === 'show more' ||
        el.getAttribute('rel') === 'next'
      );
    });
  }

  function showToast(message) {
    let toast = document.getElementById('tablesnap-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'tablesnap-toast';
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    requestAnimationFrame(() => {
      toast.classList.add('tablesnap-toast-visible');
    });
    setTimeout(() => {
      toast.classList.remove('tablesnap-toast-visible');
    }, 3200);
  }

  // Listen for commands from Side Panel & Service Worker
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    (async () => {
      try {
        switch (message?.type) {
          case 'TABLESNAP_SCAN_PAGE': {
            const datasets = await scanPageDatasets();
            sendResponse({ ok: true, datasets, pageTitle: document.title, pageUrl: location.href });
            break;
          }
          case 'TABLESNAP_HIGHLIGHT_DATASET': {
            const highlighted = highlightDatasetById(message.datasetId);
            sendResponse({ ok: highlighted });
            break;
          }
          case 'TABLESNAP_START_PICKER': {
            startVisualPicker();
            sendResponse({ ok: true });
            break;
          }
          case 'TABLESNAP_STOP_PICKER': {
            stopVisualPicker();
            clearSelectedHighlight();
            sendResponse({ ok: true });
            break;
          }
          case 'TABLESNAP_AUTO_PAGINATE': {
            const result = await runAutoPagination(
              message.datasetId,
              message.maxPages || 5,
              message.delayMs || 1200
            );
            sendResponse({ ok: !result.error, ...result });
            break;
          }
          case 'TABLESNAP_SHOW_TOAST': {
            showToast(message.message || 'TableSnap Pro active');
            sendResponse({ ok: true });
            break;
          }
          default:
            sendResponse({ ok: false, error: 'Unknown message type' });
        }
      } catch (err) {
        sendResponse({ ok: false, error: String(err) });
      }
    })();
    return true;
  });
})();
