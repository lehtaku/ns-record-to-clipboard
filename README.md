# NetSuite Record to XML

A Chrome extension that copies the XML view of the open NetSuite record to the clipboard. It loads the current page's URL with `xml=T` added, for example:

```
https://<account>.app.netsuite.com/app/accounting/transactions/purchord.nl?id=175362&xml=T
```

The request runs inside the NetSuite tab, so it uses your existing NetSuite session. No new tab is opened.

**Status:** MVP — copy to clipboard only. The copied XML is the `<record>` element without its `<nsResponse>` wrapper, with only the `recordType` and `id` attributes kept on `<record>`, and without the session-specific `<_csrf>` and `<_eml_nkey_>` fields or the fields excluded in the settings. By default it is indented with 4 spaces per level.

## Install (unpacked)

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and pick this folder.
3. Optionally pin the extension from the toolbar's puzzle-piece menu.

After changing the code, click the reload icon on the extension's card in `chrome://extensions`.

## Use

Open a NetSuite record and click the extension icon. The popup reports how much XML was copied, or why it failed (not a NetSuite page, HTTP error, or a response that isn't XML).

## Settings

Right-click the extension icon and choose **Options**:

- **Beautify XML** (on by default): indent the copied XML with 4 spaces per level. When off, the XML keeps NetSuite's original whitespace.
- **Excluded fields**: field IDs left out of the copied XML, one per line. Matches the record's own fields exactly, not sublist line fields. Defaults to NetSuite UI metadata such as `baserecordtype`, `id`, `nluser` and `version`.
- **Exclude fields whose ID contains**: ID fragments, one per line. Any field anywhere in the record, including sublist line fields, whose ID contains one of them is left out. Defaults to `_html` and `html_`.

Changes are saved when you leave the text box.
