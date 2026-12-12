import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import * as palette from './palette';

const root = join(__dirname, '..', '..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');

describe('the app is always light', () => {
  it('app.json locks the look to light on every platform', () => {
    expect(JSON.parse(read('app.json')).expo.userInterfaceStyle).toBe('light');
  });
  it('there is no dark palette', () => {
    expect(Object.keys(palette.palettes)).toEqual(['light']);
    expect('dark' in palette).toBe(false);
  });
  it('colour hook ignores the device colour scheme', () => {
    expect(read('src/theme/tokens.ts')).not.toMatch(/useColorScheme|Appearance/);
  });
  it('no screen reads the device colour scheme', () => {
    const { execSync } = require('node:child_process');
    const hits = execSync(`grep -rlE "useColorScheme|Appearance\\.getColorScheme" src || true`, { cwd: root }).toString();
    expect(hits.replace(/src\/theme\/alwaysLight\.test\.ts\n?/, '').trim()).toBe('');
  });
});
