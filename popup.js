const statusEl = document.getElementById('status');

function showStatus(text, isError = false) {
  statusEl.textContent = text;
  statusEl.className = isError ? 'error' : '';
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

// Runs in the page, so the request is same-origin and carries the NetSuite session.
async function fetchInPage(xmlUrl) {
  const response = await fetch(xmlUrl);
  return { ok: response.ok, status: response.status, text: await response.text() };
}

const RECORD_ATTRIBUTES_TO_KEEP = ['recordType', 'id'];
const RECORD_FIELDS_TO_REMOVE = ['_csrf', '_eml_nkey_'];
const XML_INDENT = '    ';

function removeWithLeadingWhitespace(element) {
  const previous = element.previousSibling;
  if (previous?.nodeType === Node.TEXT_NODE && !previous.textContent.trim()) {
    previous.remove();
  }
  element.remove();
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
    element.insertBefore(doc.createTextNode(`\n${XML_INDENT.repeat(depth + 1)}`), child);
    if (child.nodeType === Node.ELEMENT_NODE) {
      indentXml(child, depth + 1);
    }
  }
  element.appendChild(doc.createTextNode(`\n${XML_INDENT.repeat(depth)}`));
}

// Unwraps <record> from <nsResponse>, keeps only its recordType and id attributes, removes
// session-specific and excluded field elements and optionally indents the result.
function extractRecordXml(xmlText, { beautify, excludedFields, excludedFieldIdParts }) {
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
  if (beautify) {
    indentXml(record);
  }
  return new XMLSerializer().serializeToString(record);
}

async function copyRecordXml() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const xmlUrl = toXmlUrl(tab.url);

  const [{ result }] = await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: fetchInPage,
    args: [xmlUrl],
  });

  if (!result.ok) {
    throw new Error(`Request failed with HTTP ${result.status}.`);
  }
  if (!result.text.trimStart().startsWith('<?xml')) {
    throw new Error('Response is not XML. Is this a record page?');
  }

  const settings = await chrome.storage.sync.get(DEFAULT_SETTINGS);
  const recordXml = extractRecordXml(result.text, settings);
  await navigator.clipboard.writeText(recordXml);
  showStatus(`Copied ${(recordXml.length / 1024).toFixed(1)} KB of XML to the clipboard.`);
}

copyRecordXml().catch((error) => showStatus(error.message, true));
