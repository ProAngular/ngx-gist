import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const FOLDER: string = join(import.meta.dirname, '..', '.github', 'workflows');
const FILES: string[] = readdirSync(FOLDER);

function readLines(file: string): string[] {
  return readFileSync(join(FOLDER, file), 'utf8').split(/\r?\n/);
}

describe('GitHub workflows', (): void => {
  it.each(FILES)(
    'pins every action in %s to a commit',
    (file: string): void => {
      const loose: string[] = readLines(file)
        .filter((line: string): boolean => /\buses:/.test(line))
        .filter(
          (line: string): boolean =>
            !/uses: (?:\.\/\S+|[\w./-]+@[\da-f]{40} # v\d+\.\d+\.\d+)$/.test(
              line,
            ),
        );

      expect(loose).toEqual([]);
    },
  );

  it.each(FILES)('starts %s with read access only', (file: string): void => {
    const lines: string[] = readLines(file);
    const start: number = lines.indexOf('permissions:');

    expect(lines.slice(start, start + 3)).toEqual([
      'permissions:',
      '  contents: read',
      '',
    ]);
  });

  it.each(FILES)(
    'gives no secrets to outside code in %s',
    (file: string): void => {
      expect(readLines(file).join('\n')).not.toMatch(
        /pull_request_target|workflow_run|secrets\./,
      );
    },
  );
});
