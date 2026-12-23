import { type SpawnSyncReturns, spawnSync } from 'node:child_process';
import {
  accessSync,
  chmodSync,
  constants,
  mkdirSync,
  mkdtempSync,
  realpathSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { setupHooks } from './setup-hooks.ts';

interface Workspace {
  directory: string;
  hook: string;
}

function git(directory: string, ...args: string[]): string {
  const result: SpawnSyncReturns<string> = spawnSync('git', args, {
    cwd: directory,
    encoding: 'utf8',
  });

  return result.stdout.trim();
}

function setup(): Workspace {
  const directory: string = realpathSync(
    mkdtempSync(join(tmpdir(), 'setup-hooks-')),
  );
  const hook: string = join(directory, '.githooks', 'pre-commit');

  onTestFinished((): void => {
    rmSync(directory, { force: true, recursive: true });
  });
  mkdirSync(join(directory, '.githooks'));
  writeFileSync(hook, '#!/bin/sh\n', { mode: 0o644 });

  return { directory, hook };
}

describe('setupHooks', (): void => {
  beforeEach((): void => {
    // Git sets these while it runs a hook, and they would point the temporary
    // repositories at the real one.
    for (const name of Object.keys(process.env)) {
      if (name.startsWith('GIT_')) {
        vi.stubEnv(name, undefined);
      }
    }
    // Keeps a repository above the temporary folder out of the results.
    vi.stubEnv('GIT_CEILING_DIRECTORIES', realpathSync(tmpdir()));
  });

  afterEach((): void => {
    vi.unstubAllEnvs();
  });

  it('points Git at the tracked hooks', (): void => {
    const { directory }: Workspace = setup();
    git(directory, 'init');

    expect(setupHooks(directory, process.platform)).toBe(true);
    expect(git(directory, 'config', 'core.hooksPath')).toBe('.githooks');
  });

  it('changes nothing when it runs again', (): void => {
    const { directory }: Workspace = setup();
    git(directory, 'init');

    setupHooks(directory, process.platform);
    setupHooks(directory, process.platform);

    expect(git(directory, 'config', '--get-all', 'core.hooksPath')).toBe(
      '.githooks',
    );
  });

  it('does nothing outside a Git repository', (): void => {
    const { directory }: Workspace = setup();

    expect(setupHooks(directory, process.platform)).toBe(false);
  });

  it('does nothing without a hooks folder', (): void => {
    const { directory }: Workspace = setup();
    git(directory, 'init');
    rmSync(join(directory, '.githooks'), { recursive: true });

    setupHooks(directory, process.platform);

    expect(git(directory, 'config', 'core.hooksPath')).toBe('');
  });

  it('leaves a repository above the project alone', (): void => {
    const { directory }: Workspace = setup();
    const project: string = join(directory, 'project');
    git(directory, 'init');
    mkdirSync(join(project, '.githooks'), { recursive: true });

    setupHooks(project, process.platform);

    expect(git(directory, 'config', 'core.hooksPath')).toBe('');
  });

  it('does nothing when Git is not installed', (): void => {
    const { directory }: Workspace = setup();
    vi.stubEnv('PATH', '');

    expect(setupHooks(directory, process.platform)).toBe(false);
  });

  // Windows has no executable permission, so there this shows only that the
  // permissions were set: the hook starts out read-only and becomes writable.
  it('sets the permissions of the hooks outside Windows', (): void => {
    const { directory, hook }: Workspace = setup();
    git(directory, 'init');
    chmodSync(hook, 0o444);

    setupHooks(directory, 'linux');

    expect((): void => {
      accessSync(hook, constants.W_OK);
    }).not.toThrow();
  });

  it('leaves the permissions alone on Windows', (): void => {
    const { directory, hook }: Workspace = setup();
    git(directory, 'init');
    chmodSync(hook, 0o444);

    expect(setupHooks(directory, 'win32')).toBe(true);

    expect(statSync(hook).mode.toString(8)).toMatch(/444$/);
  });

  it.skipIf(process.platform === 'win32')(
    'makes the hooks executable',
    (): void => {
      const { directory, hook }: Workspace = setup();
      git(directory, 'init');

      setupHooks(directory, process.platform);

      expect(statSync(hook).mode.toString(8)).toMatch(/755$/);
    },
  );
});
