/** Fixed texts that quote a number the message may not carry, with the
 * sibling text to show without it. Keys only: the words live in each app. */
const TEXT_WITHOUT_FACT: Record<string, { fact: string; key: string }> = {
  // No daily calorie target: nothing to have followed.
  'coaches.templates.weekly_review.weekly': {
    fact: 'followed_target_percent',
    key: 'coaches.templates.weekly_review.weekly_no_target',
  },
};

/** Fixed texts the apps show under a new key because their wording changed
 * and the translations of the old wording no longer fit. Until a language is
 * translated again it shows the English text. The server keeps saving the old
 * key, which older app builds still translate with their own catalog. */
const RENAMED_TEXT: Record<string, string> = {
  // `weekly` read the share as how much of the week the target was kept; it
  // is the average intake as a percent of the target.
  'coaches.templates.weekly_review.weekly':
    'coaches.templates.weekly_review.weekly_intake',
};

/**
 * The key a coach's fixed message is saved with: its own, or the sibling text
 * when the usual one quotes a number the message lacks.
 */
export function coachTemplateKey(
  key: string,
  params: Record<string, unknown> | null | undefined
): string {
  const sibling = TEXT_WITHOUT_FACT[key];
  if (!sibling) return key;
  const value = params?.[sibling.fact];
  return value === undefined || value === null ? sibling.key : key;
}

/**
 * The key the apps translate a saved coach message with. Messages saved
 * before a sibling or a new wording existed get them too.
 */
export function coachTranslationKey(
  key: string,
  params: Record<string, unknown> | null | undefined
): string {
  const saved = coachTemplateKey(key, params);
  return RENAMED_TEXT[saved] ?? saved;
}

/**
 * A coach's fixed message after the app has translated it. Null when there is
 * nothing to show or the text still holds a `{{placeholder}}` because the
 * message did not carry that number, so the app shows the text the server
 * saved instead of a broken sentence.
 */
export function coachTemplateText(translated: unknown): string | null {
  if (typeof translated !== 'string' || translated.trim() === '') return null;
  return /\{\{[^{}]*\}\}/.test(translated) ? null : translated;
}
