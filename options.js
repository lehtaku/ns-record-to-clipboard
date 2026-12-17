const formatEls = document.querySelectorAll('input[name="format"]');
const beautifyEl = document.getElementById('beautify');
const fieldListEls = {
  excludedFields: document.getElementById('excludedFields'),
  excludedFieldIdParts: document.getElementById('excludedFieldIdParts'),
};

chrome.storage.sync.get(DEFAULT_SETTINGS).then((settings) => {
  for (const el of formatEls) {
    el.checked = el.value === settings.format;
  }
  beautifyEl.checked = settings.beautify;
  for (const [key, el] of Object.entries(fieldListEls)) {
    el.value = settings[key].join('\n');
  }
});

for (const el of formatEls) {
  el.addEventListener('change', () => {
    chrome.storage.sync.set({ format: el.value });
  });
}

beautifyEl.addEventListener('change', () => {
  chrome.storage.sync.set({ beautify: beautifyEl.checked });
});

for (const [key, el] of Object.entries(fieldListEls)) {
  el.addEventListener('change', () => {
    const values = el.value.split('\n').map((line) => line.trim()).filter(Boolean);
    chrome.storage.sync.set({ [key]: values });
  });
}
