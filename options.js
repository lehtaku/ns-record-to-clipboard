const beautifyEl = document.getElementById('beautify');

chrome.storage.sync.get(DEFAULT_SETTINGS).then((settings) => {
  beautifyEl.checked = settings.beautify;
});

beautifyEl.addEventListener('change', () => {
  chrome.storage.sync.set({ beautify: beautifyEl.checked });
});
