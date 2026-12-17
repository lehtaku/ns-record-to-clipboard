# NetSuite Record to Clipboard

A Chrome extension that copies the open NetSuite record to the clipboard as XML or JSON. It reads the record's XML view by loading the current page's URL with `xml=T` added, for example:

```
https://<account>.app.netsuite.com/app/accounting/transactions/purchord.nl?id=175362&xml=T
```

The request runs inside the NetSuite tab, so it uses your existing NetSuite session. No new tab is opened.

**Status:** MVP — copy to clipboard only. The copied XML is the `<record>` element without its `<nsResponse>` wrapper, with only the `recordType` and `id` attributes kept on `<record>`, and without the session-specific `<_csrf>` and `<_eml_nkey_>` fields or the fields excluded in the settings. By default it is indented with 4 spaces per level.

The JSON format is converted from that same XML:

```json
{
    "recordType": "salesorder",
    "id": "175362",
    "fields": { "entity": "12", "memo": "..." },
    "sublists": { "item": [ { "item": "5", "amount": "10.50" } ] }
}
```

Field values are kept as the strings NetSuite returns; nothing is converted to numbers or booleans.

## Install (unpacked)

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and pick this folder.
3. Optionally pin the extension from the toolbar's puzzle-piece menu.

After changing the code, click the reload icon on the extension's card in `chrome://extensions`.

## Use

Open a NetSuite record and click the extension icon. The popup reports how much XML or JSON was copied, or why it failed (not a NetSuite page, HTTP error, or a response that isn't XML).

## Settings

Right-click the extension icon and choose **Options**:

- **Format** (XML by default): copy the record as XML or JSON.
- **Beautify** (on by default): indent the copied XML or JSON with 4 spaces per level. When off, XML keeps NetSuite's original whitespace and JSON is copied on a single line.
- **Excluded fields**: field IDs left out of the copy, one per line. Matches the record's own fields exactly, not sublist line fields. Defaults to NetSuite UI metadata such as `baserecordtype`, `id`, `nluser` and `version`.
- **Exclude fields whose ID contains**: ID fragments, one per line. Any field anywhere in the record, including sublist line fields, whose ID contains one of them is left out. Defaults to `_html` and `html_`.

Changes are saved when you leave the text box.
