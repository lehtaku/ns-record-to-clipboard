const beautifyEl = document.getElementById('beautify');
const fieldListEls = {
  excludedFields: document.getElementById('excludedFields'),
  excludedFieldIdParts: document.getElementById('excludedFieldIdParts'),
};

chrome.storage.sync.get(DEFAULT_SETTINGS).then((settings) => {
  beautifyEl.checked = settings.beautify;
  for (const [key, el] of Object.entries(fieldListEls)) {
    el.value = settings[key].join('\n');
  }
});

beautifyEl.addEventListener('change', () => {
  chrome.storage.sync.set({ beautify: beautifyEl.checked });
});

for (const [key, el] of Object.entries(fieldListEls)) {
  el.addEventListener('change', () => {
    const values = el.value.split('\n').map((line) => line.trim()).filter(Boolean);
    chrome.storage.sync.set({ [key]: values });
  });
}
