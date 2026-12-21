'use strict';
// Share pages (work/<id>/, event/<id>/) exist for link previews and search engines.
// Visitors with JavaScript are sent on to the full site.
const m = location.pathname.match(/\/(work|event)\/([a-z][a-z0-9-]*)\/?$/);
if (m) location.replace(location.pathname.slice(0, m.index + 1) + '#' + m[1] + '/' + m[2]);
