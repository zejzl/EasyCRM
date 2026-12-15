import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = resolve(__dirname, '../../../..');
const SOURCE_ROOTS = ['apps', 'packages'];
const SKIP_DIRS = new Set(['node_modules', '.next', 'dist', '.turbo', 'coverage']);
const SOURCE_EXTS = new Set(['.ts', '.tsx', '.js', '.jsx']);
const EMOJI_RE = /(?:[\u{1F000}-\u{1FAFF}\u2600-\u27BF\u2B00-\u2BFF]|\uFE0F|\u200D)/u;

function collectSourceFiles(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) {
      continue;
    }
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      collectSourceFiles(full, out);
    } else if (entry.isFile()) {
      const dot = entry.name.lastIndexOf('.');
      if (dot !== -1 && SOURCE_EXTS.has(entry.name.slice(dot))) {
        out.push(full);
      }
    }
  }
  return out;
}

function allWorkspaceSources(): string[] {
  const files: string[] = [];
  for (const folder of SOURCE_ROOTS) {
    files.push(...collectSourceFiles(join(ROOT, folder)));
  }
  return files.sort();
}

describe('source hygiene', () => {
  it('forbids emojis in TypeScript and JavaScript source files', () => {
    const offenders: string[] = [];
    for (const filePath of allWorkspaceSources()) {
      const rel = relative(ROOT, filePath).replace(/\\/g, '/');
      const lines = readFileSync(filePath, 'utf8').split(/\r?\n/);
      for (let i = 0; i < lines.length; i += 1) {
        if (EMOJI_RE.test(lines[i])) {
          offenders.push(`${rel}:${i + 1}: ${lines[i].trim().slice(0, 60)}`);
        }
      }
    }
    expect(
      offenders,
      `emojis in source code (use [OK]/[ERROR]/[INFO]):\n${offenders.join('\n')}`
    ).toEqual([]);
  });

  it('hygiene scan covers workspace source files', () => {
    const files = allWorkspaceSources().map((f) => relative(ROOT, f).replace(/\\/g, '/'));
    expect(files.length).toBeGreaterThan(20);
    expect(files).toContain('apps/api/src/app.ts');
  });
});
