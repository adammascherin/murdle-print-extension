// Clicking the toolbar button: use the current tab if it's on murdle.com, otherwise open Murdle
// in a new tab, then inject the print helper into the page's own JavaScript context.
const MURDLE_URL = 'https://murdle.com/';
const isMurdle = url => /^https:\/\/(www\.)?murdle\.com\//.test(url || '');

const waitForLoad = tabId => new Promise(resolve => {
  const listener = (id, info) => {
    if (id === tabId && info.status === 'complete') {
      chrome.tabs.onUpdated.removeListener(listener);
      resolve();
    }
  };
  chrome.tabs.onUpdated.addListener(listener);
});

chrome.action.onClicked.addListener(async tab => {
  let tabId = tab.id;
  if (!isMurdle(tab.url)) {
    const created = await chrome.tabs.create({ url: MURDLE_URL });
    tabId = created.id;
    await waitForLoad(tabId);
  }
  // world: 'MAIN' gives the helper access to Murdle's own variables and functions
  await chrome.scripting.executeScript({ target: { tabId }, files: ['helper.js'], world: 'MAIN' });
});
