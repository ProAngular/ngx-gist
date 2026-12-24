import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const GITHUB: string = join(import.meta.dirname, '..', '.github');
const FOLDER: string = join(GITHUB, 'workflows');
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

  // Without a limit of its own, a job that hangs runs for six hours.
  it.each(FILES)('limits the time of every job in %s', (file: string): void => {
    const lines: string[] = readLines(file);
    const jobs: string[] = lines.filter((line: string): boolean =>
      /^ {4}runs-on: /.test(line),
    );
    const limits: string[] = lines.filter((line: string): boolean =>
      /^ {4}timeout-minutes: (?:[1-9]|1\d|20)$/.test(line),
    );

    expect(jobs).not.toEqual([]);
    expect(limits).toHaveLength(jobs.length);
  });

  it('stops the old checks when a pull request gets a new commit', (): void => {
    expect(readLines('verify.yml').join('\n')).toContain(
      [
        'concurrency:',
        '  group: verify-${{ github.event.pull_request.number }}',
        '  cancel-in-progress: true',
      ].join('\n'),
    );
  });

  it('never stops a release halfway', (): void => {
    expect(readLines('on-merge-main-deploy-npmjs.yml').join('\n')).toContain(
      'concurrency:\n  group: release\n  cancel-in-progress: false\n',
    );
  });

  // A commit would be checked twice if a push started the checks too.
  it('runs the checks for pull requests only', (): void => {
    const lines: string[] = readLines('verify.yml');
    const start: number = lines.indexOf('on:');

    expect(lines.slice(start, start + 4)).toEqual([
      'on:',
      '  pull_request:',
      '    branches: [main]',
      '',
    ]);
  });

  it('does not run the checks again for a release', (): void => {
    expect(readLines('on-merge-main-deploy-npmjs.yml').join('\n')).not.toMatch(
      /verify|npm (?:audit|test)|npm run (?!build:package$)/m,
    );
  });
});

describe('Dependabot', (): void => {
  // Every pull request of its own starts the checks.
  it('opens no pull requests for routine updates', (): void => {
    const lines: string[] = readFileSync(join(GITHUB, 'dependabot.yml'), 'utf8')
      .split(/\r?\n/)
      .map((line: string): string => line.trim());
    const entries: string[] = lines.filter((line: string): boolean =>
      line.startsWith('- package-ecosystem: '),
    );
    const limits: string[] = lines.filter((line: string): boolean =>
      line.startsWith('open-pull-requests-limit: '),
    );

    expect(entries).not.toEqual([]);
    expect(limits).toEqual(
      entries.map((): string => 'open-pull-requests-limit: 0'),
    );
  });
});
