import { difficultyChoices, hintChoices, newChallengeId, previousChallengeId } from './new-challenge.js';

// Return a Discord embed field. Check links as text so private URLs are never fetched.
export function precheckField(ticketType, fields) {
  const checks = [];
  let passed = true;

  function check(ok, success, failure) {
    checks.push(ok ? `✅ ${success}` : `❌ ${failure}`);
    if (!ok) passed = false;
  }

  const isCurrentForm = ticketType === newChallengeId || ticketType === previousChallengeId;
  const link = (isCurrentForm ? fields.attachment_folder : fields.repo_link) || '';
  if (isCurrentForm && !link) {
    checks.push('✅ Optional attachment omitted.');
  } else {
    const validLink = /^https?:\/\/[^\s]+$/i.test(link) && URL.canParse(link);
    check(validLink, 'HTTP(S) link supplied.', 'Supply a valid HTTP(S) link.');
  }

  if (isCurrentForm) {
    check(difficultyChoices.includes(fields.difficulty),
      'Difficulty and points match.', 'Choose a listed difficulty and point value.');

    const format = (fields.flag_format || '').replace(/^Format:\s*/i, '');
    if (format.toUpperCase() === 'N/A') {
      checks.push('✅ Creator chose to withhold the flag format.');
    } else {
      check(/^[^\s{}]+\{[^{}\r\n]*\}$/u.test(format),
        'Flag format recognized.', 'Use prefix{example}, prefix{}, or N/A.');
    }

    check(hintChoices.includes(fields.hint_mode),
      'Hint mode selected.', 'Choose Guided Hints or Independent Hints.');
  }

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
