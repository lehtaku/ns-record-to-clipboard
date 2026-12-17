const RECORD_ATTRIBUTES_TO_KEEP = ['recordType', 'id'];
const RECORD_FIELDS_TO_REMOVE = ['_csrf', '_eml_nkey_'];
const INDENT = '    ';
const FORMATTERS = { xml: toXml, json: toJson };

const statusEl = document.getElementById('status');

async function copyRecord() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const xmlText = await fetchRecordXml(tab.id, toXmlUrl(tab.url));

  const settings = await chrome.storage.sync.get(DEFAULT_SETTINGS);
  const record = extractRecord(xmlText, settings);
  const output = FORMATTERS[settings.format](record, settings.beautify);

  await navigator.clipboard.writeText(output);

  const size = (output.length / 1024).toFixed(1);
  showStatus(`Copied ${size} KB of ${settings.format.toUpperCase()} to the clipboard.`);
}

function toXmlUrl(pageUrl) {
  const url = new URL(pageUrl);

  if (!url.hostname.endsWith('.netsuite.com')) {
    throw new Error('Not a NetSuite page.');
  }

  url.searchParams.set('xml', 'T');
  url.hash = '';

  return url.href;
}

async function fetchRecordXml(tabId, xmlUrl) {
  const [{ result }] = await chrome.scripting.executeScript({
    target: { tabId },
    func: fetchInPage,
    args: [xmlUrl],
  });

  if (!result.ok) {
    throw new Error(`Request failed with HTTP ${result.status}.`);
  }
  if (!result.text.trimStart().startsWith('<?xml')) {
    throw new Error('Response is not XML.\n\nIs this a record page?');
  }

  return result.text;
}

// Runs in the page, so the request is same-origin and carries the NetSuite session.
async function fetchInPage(xmlUrl) {
  const response = await fetch(xmlUrl);
  return { ok: response.ok, status: response.status, text: await response.text() };
}

// Unwraps <record> from <nsResponse>, keeps only its recordType and id attributes and removes
// session-specific and excluded field elements.
function extractRecord(xmlText, { excludedFields, excludedFieldIdParts }) {
  const doc = new DOMParser().parseFromString(xmlText, 'application/xml');
  const record = doc.querySelector('nsResponse > record');

  if (!record) {
    throw new Error('No <record> element found in the response.');
  }

  for (const name of record.getAttributeNames()) {
    if (!RECORD_ATTRIBUTES_TO_KEEP.includes(name)) {
      record.removeAttribute(name);
    }
  }

  for (const field of [...record.children]) {
    if (RECORD_FIELDS_TO_REMOVE.includes(field.tagName) || excludedFields.includes(field.tagName)) {
      removeWithLeadingWhitespace(field);
    }
  }

  for (const field of [...record.querySelectorAll('*')]) {
    if (excludedFieldIdParts.some((part) => field.tagName.includes(part))) {
      removeWithLeadingWhitespace(field);
    }
  }

  return record;
}

function removeWithLeadingWhitespace(element) {
  const previous = element.previousSibling;
  if (previous?.nodeType === Node.TEXT_NODE && !previous.textContent.trim()) {
    previous.remove();
  }
  element.remove();
}

function toXml(record, beautify) {
  if (beautify) {
    indentXml(record);
  }
  return new XMLSerializer().serializeToString(record);
}

// Re-indents element-only content; elements holding text (or mixed content) are left as they are.
function indentXml(element, depth = 0) {
  const children = [...element.childNodes];
  const isWhitespace = (node) => node.nodeType === Node.TEXT_NODE && !node.textContent.trim();
  const hasTextContent = children.some(
    (node) => (node.nodeType === Node.TEXT_NODE || node.nodeType === Node.CDATA_SECTION_NODE)
      && !isWhitespace(node),
  );

  if (hasTextContent || !children.some((node) => node.nodeType === Node.ELEMENT_NODE)) {
    return;
  }

  const doc = element.ownerDocument;
  for (const child of children) {
    if (isWhitespace(child)) {
      child.remove();
      continue;
    }
    element.insertBefore(doc.createTextNode(`\n${INDENT.repeat(depth + 1)}`), child);
    if (child.nodeType === Node.ELEMENT_NODE) {
      indentXml(child, depth + 1);
    }
  }
  element.appendChild(doc.createTextNode(`\n${INDENT.repeat(depth)}`));
}

// Field values are kept as the strings NetSuite returns; sublists are keyed by their name.
function toJson(record, beautify) {
  const fields = {};
  const sublists = {};
  for (const element of record.children) {
    if (element.tagName === 'machine') {
      sublists[element.getAttribute('name')] = sublistToLines(element);
    } else {
      fields[element.tagName] = element.textContent;
    }
  }

  const json = {
    recordType: record.getAttribute('recordType'),
    id: record.getAttribute('id'),
    fields,
    sublists,
  };
  return JSON.stringify(json, null, beautify ? INDENT : undefined);
}

// Maps each line element of a <machine> sublist to an object of its field values.
function sublistToLines(machine) {
  return [...machine.children].map((line) => Object.fromEntries(
    [...line.children].map((field) => [field.tagName, field.textContent]),
  ));
}

function showStatus(text, isError = false) {
  statusEl.textContent = text;
  statusEl.className = isError ? 'error' : '';
}

copyRecord().catch((error) => showStatus(error.message, true));
