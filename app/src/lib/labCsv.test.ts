import { describe, expect, it } from 'vitest';
import { csvCell, labCsv } from './labCsv';
import { TEST_KEYS } from './labTests';
import { en } from '../i18n/strings/en';
import { fr } from '../i18n/strings/fr';
import { es } from '../i18n/strings/es';
import { he } from '../i18n/strings/he';

describe('labCsv', () => {
  it('writes a header and one line per value', () => {
    expect(labCsv([{ taken_on: '2026-11-01', test: 'sodium', value: 139, unit: 'mmol/L', lab: null }])).toBe('date,test,value,unit,lab\r\n2026-11-01,sodium,139,mmol/L,\r\n');
  });
  it('quotes commas and quotes', () => {
    expect(csvCell('Lab "A", North')).toBe('"Lab ""A"", North"');
  });
  it('defuses spreadsheet formulas in text', () => {
    expect(csvCell('=HYPERLINK("x")')).toBe('"\'=HYPERLINK(""x"")"');
    expect(csvCell('+1')).toBe("'+1");
    expect(csvCell('@a')).toBe("'@a");
  });
  it('leaves numbers alone', () => {
    expect(csvCell(-1)).toBe('-1');
  });
});

describe('labCsv with hostile lab names', () => {
  const row = (lab: string | null) => ({ taken_on: '2026-11-01', test: 'sodium', value: 139, unit: 'mmol/L', lab });
  const cell = (csv: string) => csv.split('\r\n')[1].split(',').slice(4).join(',');
  it.each(['=1+1', '+1+1', '-1+1', '@SUM(A1)', '\t=1+1', '\r=1+1', '=cmd|\' /C calc\'!A0'])('neutralises %j', (lab) => {
    const out = cell(labCsv([row(lab)]));
    expect(out.replace(/^"/, '')).toMatch(/^'/);
  });
  it('keeps a lab name that merely contains a formula character', () => {
    expect(cell(labCsv([row('North = South')]))).toBe('North = South');
  });
  it('keeps embedded line breaks inside one quoted cell', () => {
    expect(cell(labCsv([row('Line1\nLine2')]))).toBe('"Line1\nLine2"');
  });
  it('writes a missing lab name as an empty cell', () => {
    expect(cell(labCsv([row(null)]))).toBe('');
  });
});

describe('labCsv test names', () => {
  const rows = [{ taken_on: '2026-11-01', test: 'uric_acid', value: 310, unit: 'umol/L', lab: null }];
  it('keeps the code when no name mapper is given', () => {
    expect(labCsv(rows).split('\r\n')[1]).toBe('2026-11-01,uric_acid,310,umol/L,');
  });
  it('writes the readable name from the mapper', () => {
    expect(labCsv(rows, () => 'Uric acid').split('\r\n')[1]).toBe('2026-11-01,Uric acid,310,umol/L,');
  });
  it('quotes names with commas', () => {
    expect(labCsv(rows, () => 'Glucose, fasting').split('\r\n')[1]).toBe('2026-11-01,"Glucose, fasting",310,umol/L,');
  });
  it('defuses a translated name that starts with a formula character', () => {
    expect(labCsv(rows, () => '=SUM(A1)').split('\r\n')[1]).toBe("2026-11-01,'=SUM(A1),310,umol/L,");
  });
  it('has a name in every language for every known test', () => {
    const langs: Record<string, Record<string, string>> = { en, fr, es, he };
    for (const [lang, m] of Object.entries(langs)) {
      for (const k of TEST_KEYS) expect(m[`lab.t.${k}`], `${lang} ${k}`).toBeTruthy();
    }
  });
});
