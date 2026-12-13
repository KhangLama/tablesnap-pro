// TableSnap Pro - Manifest V3 Background Service Worker
// Handles Side Panel opening, Context Menu integration, and Tab messaging

chrome.runtime.onInstalled.addListener(async () => {
  try {
    await chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
  } catch (err) {
    console.error('Failed to set panel behavior:', err);
  }

  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: 'tablesnap-open-panel',
      title: 'Extract Tables & Lists with TableSnap Pro',
      contexts: ['page', 'selection']
    });
  });
});

// Fallback click handler in case setPanelBehavior isn't triggered
chrome.action.onClicked.addListener(async (tab) => {
  if (!tab?.windowId) return;
  try {
    await chrome.sidePanel.open({ windowId: tab.windowId });
  } catch (err) {
    console.error('Failed to open side panel:', err);
  }
});

// Context menu handler with user feedback toast in active tab
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === 'tablesnap-open-panel' && tab?.windowId) {
    try {
      await chrome.sidePanel.open({ windowId: tab.windowId });
      if (tab.id) {
        await chrome.tabs.sendMessage(tab.id, {
          type: 'TABLESNAP_SHOW_TOAST',
          message: 'TableSnap Pro Side Panel opened! Scanning page...'
        });
      }
    } catch (err) {
      // Content script might not be injected yet on freshly opened tab
      console.warn('Toast notification skipped:', err);
    }
  }
});

// Relay messages from content script (e.g., when user picks an element on the page)
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  (async () => {
    try {
      if (message?.type === 'TABLESNAP_BADGE_UPDATE') {
        const count = Number(message.count) || 0;
        const text = count > 0 ? String(count) : '';
        await chrome.action.setBadgeText({
          text,
          tabId: sender?.tab?.id
        });
        await chrome.action.setBadgeBackgroundColor({
          color: '#4F46E5',
          tabId: sender?.tab?.id
        });
        sendResponse({ ok: true });
        return;
      }
      sendResponse({ ok: true });
    } catch (err) {
      sendResponse({ ok: false, error: String(err) });
    }
  })();
  return true;
});
