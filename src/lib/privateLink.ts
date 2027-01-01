// Keep personal calculator inputs out of HTTP request targets. Legacy query
// strings are still readable. A fragment is readable by the recipient.
export function readScenario(): string {
  const { hash, search } = window.location;
  return hash.startsWith('#scenario=') ? '?' + hash.slice(10) : search;
}

export function scenarioFragment(query: string): string {
  return query ? '#scenario=' + query.replace(/^\?/, '') : '';
}

export function shareScenario(query: string): string | null {
  const details = new URLSearchParams(query);
  const fields = [...details.keys()].join(', ');
  if (!window.confirm('Include your financial inputs in a share link? Anyone with the link can read your pay, deductions and other entries. Only share with someone you trust.\n\nIncluded fields: ' + fields)) return null;
  return window.location.origin + window.location.pathname + scenarioFragment(query);
}
