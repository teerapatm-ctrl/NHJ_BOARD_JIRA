// Build script: pulls QA-Pond issues from Jira (READ-ONLY) and renders public/index.html
// Jira is the client's instance — this script only SEARCHES, never writes.
import fs from 'node:fs';

const BASE  = process.env.JIRA_BASE_URL || 'https://ngernhaijai.atlassian.net';
const EMAIL = process.env.JIRA_EMAIL;
const TOKEN = process.env.JIRA_API_TOKEN;

if (!EMAIL || !TOKEN) {
  console.error('Missing JIRA_EMAIL or JIRA_API_TOKEN env vars.');
  process.exit(1);
}

const JQL =
  'type IN (Bug, Task) AND project = X10 AND parent = X10-3 AND labels = QA-Pond ' +
  'AND status IN ("TO ASSIGNED","In Progress","DEVELOP","FIXED") ' +
  'ORDER BY status DESC, due ASC, created DESC';
const FIELDS = ['summary', 'status', 'issuetype', 'priority', 'updated', 'duedate'];
const STATUSES = ['TO ASSIGNED', 'In Progress', 'DEVELOP', 'FIXED'];
const auth = 'Basic ' + Buffer.from(`${EMAIL}:${TOKEN}`).toString('base64');

async function fetchAll() {
  let issues = [];
  let nextPageToken;
  for (let guard = 0; guard < 50; guard++) {
    const res = await fetch(`${BASE}/rest/api/3/search/jql`, {
      method: 'POST',
      headers: { Authorization: auth, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ jql: JQL, fields: FIELDS, maxResults: 100, nextPageToken })
    });
    if (!res.ok) throw new Error(`Jira ${res.status}: ${await res.text()}`);
    const data = await res.json();
    issues = issues.concat(data.issues || []);
    if (data.isLast || !data.nextPageToken) break;
    nextPageToken = data.nextPageToken;
  }
  return issues;
}

function toCard(n) {
  const f = n.fields || {};
  return {
    key: n.key,
    summary: (f.summary || '').trim(),
    status: (f.status && f.status.name) || '—',
    type: (f.issuetype && f.issuetype.name) || '',
    priority: (f.priority && f.priority.name) || '',
    updated: f.updated || '',
    due: f.duedate || ''
  };
}

const all = await fetchAll();
const cards = all.map(toCard).filter(c => STATUSES.includes(c.status));
const snapshot = new Date().toISOString().slice(0, 10);

const tpl = fs.readFileSync(new URL('./template.html', import.meta.url), 'utf8');
const out = tpl
  .replace('__SNAPSHOT__', snapshot)
  .replace('__ISSUES_JSON__', JSON.stringify(cards));

fs.mkdirSync(new URL('./public/', import.meta.url), { recursive: true });
fs.writeFileSync(new URL('./public/index.html', import.meta.url), out);

const counts = STATUSES.map(s => `${s}: ${cards.filter(c => c.status === s).length}`).join(' | ');
console.log(`Wrote public/index.html — ${cards.length} cards (${snapshot})`);
console.log(counts);
