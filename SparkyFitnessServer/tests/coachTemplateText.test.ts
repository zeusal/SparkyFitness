import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  coachTemplateKey,
  coachTemplateText,
  coachTranslationKey,
} from '@workspace/shared';

const WEEKLY = 'coaches.templates.weekly_review.weekly';
const WEEKLY_INTAKE = 'coaches.templates.weekly_review.weekly_intake';
const WEEKLY_NO_TARGET = 'coaches.templates.weekly_review.weekly_no_target';

describe('coachTemplateKey', () => {
  it('uses the weekly text without a share of the target when the message has none', () => {
    expect(coachTemplateKey(WEEKLY, { days_logged: 6 })).toBe(WEEKLY_NO_TARGET);
    expect(
      coachTemplateKey(WEEKLY, {
        days_logged: 6,
        followed_target_percent: null,
      })
    ).toBe(WEEKLY_NO_TARGET);
    expect(coachTemplateKey(WEEKLY, null)).toBe(WEEKLY_NO_TARGET);
  });

  it('keeps the usual text when the message carries the number', () => {
    expect(
      coachTemplateKey(WEEKLY, { days_logged: 6, followed_target_percent: 92 })
    ).toBe(WEEKLY);
    expect(
      coachTemplateKey(WEEKLY, { days_logged: 6, followed_target_percent: 0 })
    ).toBe(WEEKLY);
  });

  it('leaves every other text alone', () => {
    expect(coachTemplateKey(WEEKLY_NO_TARGET, { days_logged: 6 })).toBe(
      WEEKLY_NO_TARGET
    );
    expect(
      coachTemplateKey('coaches.templates.nutrition.protein_low', undefined)
    ).toBe('coaches.templates.nutrition.protein_low');
    expect(coachTemplateKey('coaches.templates.custom.weekly', {})).toBe(
      'coaches.templates.custom.weekly'
    );
  });
});

describe('coachTranslationKey', () => {
  it('shows a weekly review with a share of the target under its new wording', () => {
    // Saved as `weekly` by this server and older ones alike.
    expect(
      coachTranslationKey(WEEKLY, {
        days_logged: 12,
        followed_target_percent: 109,
      })
    ).toBe(WEEKLY_INTAKE);
  });

  it('shows one without a share of the target under the no-target text', () => {
    expect(coachTranslationKey(WEEKLY, { days_logged: 6 })).toBe(
      WEEKLY_NO_TARGET
    );
    expect(coachTranslationKey(WEEKLY_NO_TARGET, { days_logged: 6 })).toBe(
      WEEKLY_NO_TARGET
    );
  });

  it('leaves every other text alone', () => {
    expect(
      coachTranslationKey('coaches.templates.nutrition.protein_low', {
        protein_pct_of_goal: 42,
      })
    ).toBe('coaches.templates.nutrition.protein_low');
    expect(
      coachTranslationKey('coaches.templates.daily_outlook.outlook.easy', {})
    ).toBe('coaches.templates.daily_outlook.outlook.easy');
  });
});

describe('coachTemplateText', () => {
  it('passes a finished sentence through', () => {
    expect(coachTemplateText('Fibre is at 40% of your goal.')).toBe(
      'Fibre is at 40% of your goal.'
    );
    expect(coachTemplateText('Use {braces} as text')).toBe(
      'Use {braces} as text'
    );
  });

  it('refuses a sentence still waiting for a number', () => {
    for (const text of [
      'About {{followed_target_percent}}% of it.',
      'About {{ followed_target_percent }}% of it.',
      'About {{- followed_target_percent}}% of it.',
      'About {{followed_target_percent, number}}% of it.',
    ]) {
      expect(coachTemplateText(text)).toBeNull();
    }
  });

  it('refuses nothing to show', () => {
    expect(coachTemplateText('')).toBeNull();
    expect(coachTemplateText('   ')).toBeNull();
    expect(coachTemplateText(undefined)).toBeNull();
    expect(coachTemplateText({ text: 'object' })).toBeNull();
  });
});

describe('weekly review texts', () => {
  const catalogs = [
    '../SparkyFitnessFrontend/public/locales/en/translation.json',
    '../SparkyFitnessMobile/src/localization/locales/en/translation.json',
  ].map(
    (path) =>
      JSON.parse(
        readFileSync(new URL(path, new URL('../', import.meta.url)), 'utf8')
      ) as Record<string, unknown>
  );
  const textAt = (catalog: Record<string, unknown>, key: string) =>
    key
      .split('.')
      .reduce<unknown>(
        (node, part) =>
          node && typeof node === 'object'
            ? (node as Record<string, unknown>)[part]
            : undefined,
        catalog
      );
  const quoted = (text: string) =>
    [...text.matchAll(/\{\{\s*([\w.]+)/g)].map((match) => match[1]).sort();

  it.each([
    [
      'with a target',
      { days_logged: 12, followed_target_percent: 109 },
      ['days_logged', 'followed_target_percent'],
    ],
    ['without a target', { days_logged: 6 }, ['days_logged']],
  ])(
    'has the text both apps show for a review %s, quoting only what it carries',
    (_kind, params, names) => {
      const key = coachTranslationKey(WEEKLY, params);
      for (const catalog of catalogs) {
        const text = textAt(catalog, key);
        expect(typeof text).toBe('string');
        expect(quoted(text as string)).toEqual(names);
      }
    }
  );

  it('says what the share is: intake against the target, not days kept', () => {
    for (const catalog of catalogs) {
      const text = textAt(catalog, WEEKLY_INTAKE) as string;
      expect(text).toContain('{{followed_target_percent}}% of your daily');
      expect(text).not.toMatch(/followed your target/i);
    }
  });
});
