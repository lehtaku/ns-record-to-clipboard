const DEFAULT_SETTINGS = {
  format: 'xml',
  beautify: true,
  excludedFields: [
    'baserecordtype', 'entryformquerystring', 'id', 'linenumber', 'nameorig', 'nldept', 'nlloc',
    'nlrole', 'nlsub', 'nluser', 'nsapiCT', 'submitnext_t', 'submitnext_y', 'version',
  ],
  excludedFieldIdParts: ['_html', 'html_'],
};
