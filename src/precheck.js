// Return a Discord embed field. Check links as text so private URLs are never fetched.
export function precheckField(ticketType, fields) {
  const checks = [];
  let passed = true;

  function check(ok, success, failure) {
    checks.push(ok ? `✅ ${success}` : `❌ ${failure}`);
    if (!ok) passed = false;
  }

  const link = fields.repo_link || '';
  const validLink = /^https?:\/\/[^\s]+$/i.test(link) && URL.canParse(link);
  check(validLink, 'HTTP(S) link supplied.', 'Supply a valid HTTP(S) link.');

  if (ticketType === 'modal_new_challenge') {
    const standardPoints = /\b(?:50|100|200|300|500)\b/.test(fields.difficulty || '');
    check(standardPoints, 'Standard point value found.', 'Specify 50, 100, 200, 300, or 500 points.');

    const notes = fields.flag_notes || '';
    if (notes.includes('ehekatl{')) {
      const validFormat = /ehekatl\{(?:[a-z0-9_]+|\.\.\.)\}/.test(notes);
      check(validFormat, 'Flag format recognized.', 'Check the flag format.');
    } else {
      checks.push('⚠️ Flag format was not specified.');
    }

    const hintCount = (fields.hints || '').split('\n').filter(line => line.trim()).length;
    check(hintCount <= 3, `Hints within limit (${hintCount}/3).`, 'Use at most three hints.');
  }

  return {
    name: passed ? 'Pre-check passed' : 'Pre-check needs attention',
    value: checks.join('\n'),
  };
}
