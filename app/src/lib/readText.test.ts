import { describe, expect, it } from 'vitest';
import { hasVoiceFor, readOrder, speechChunks, textOf } from './readText';
import { easyStep, scaledFont } from '../theme/textSize';

describe('textOf', () => {
  it('joins strings, numbers and nested elements, skips empties', () => {
    expect(textOf(['3', ' of ', 8, null, false, { props: { children: ' done' } }])).toBe('3 of 8 done');
    expect(textOf(undefined)).toBe('');
  });
});

describe('readOrder', () => {
  const items = [
    { text: 'Right', x: 200, y: 100 }, { text: 'Title', x: 10, y: 10 }, { text: 'Left', x: 10, y: 103 }, { text: '✕', x: 5, y: 150 }, { text: 'Last', x: 10, y: 300 },
  ];
  it('reads top to bottom, left to right, and drops symbols with no letters', () => {
    expect(readOrder(items, false)).toEqual(['Title', 'Left', 'Right', 'Last']);
  });
  it('reads right to left in Hebrew', () => { expect(readOrder(items, true)).toEqual(['Title', 'Right', 'Left', 'Last']); });
});

describe('speechChunks', () => {
  it('keeps every piece under the limit, even for one long sentence', () => {
    const long = Array.from({ length: 60 }, (_, i) => `word${i}`).join(' ');
    const out = speechChunks([long, 'Short one.']);
    expect(out.every((c) => c.length <= 180)).toBe(true);
    expect(out.join(' ')).toContain('word59');
  });
  it('merges tiny neighbours and splits sentences', () => {
    expect(speechChunks(['Today', 'Friday'])).toEqual(['Today. Friday']);
    expect(speechChunks(['A longer first sentence goes right here today. And a second one follows it closely, too.'])).toHaveLength(2);
  });
});

describe('hasVoiceFor', () => {
  it('matches by language and treats an empty list as unknown', () => {
    expect(hasVoiceFor([], 'he-IL')).toBe(true);
    expect(hasVoiceFor([{ language: 'en_US' }, { language: 'fr-CA' }], 'fr-FR')).toBe(true);
    expect(hasVoiceFor([{ language: 'en-US' }], 'he-IL')).toBe(false);
    expect(hasVoiceFor([{ language: 'iw-IL' }], 'he-IL')).toBe(true);
  });
});

describe('easy read size', () => {
  it('lifts Normal to Large and leaves Large and Extra large alone', () => {
    expect(easyStep('normal', true)).toBe('large');
    expect(easyStep('xlarge', true)).toBe('xlarge');
    expect(easyStep('normal', false)).toBe('normal');
    expect(scaledFont(easyStep('normal', true)).body).toBeGreaterThan(scaledFont('normal').body);
  });
});
