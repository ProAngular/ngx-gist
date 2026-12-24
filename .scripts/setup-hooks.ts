import { type SpawnSyncReturns, spawnSync } from 'node:child_process';
import { chmodSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const HOOKS_FOLDER: string = '.githooks';

/**
 * Runs Git and returns what it printed. Returns `null` when the command fails,
 * which includes Git not being installed.
 */
function runGit(directory: string, args: string[]): null | string {
  const result: SpawnSyncReturns<string> = spawnSync('git', args, {
    cwd: directory,
    encoding: 'utf8',
  });

  return result.status === 0 ? result.stdout.trim() : null;
}

/**
 * Points Git at the tracked hooks in `.githooks/`.
 *
 * It runs on every install, so it does nothing where hooks make no sense: a
 * package without the folder, a folder outside Git, or a copy of the project
 * inside another repository, whose hooks are not ours to change. Returns whether
 * somebody develops here, which is when the hooks are set up.
 */
export function setupHooks(directory: string, platform: string): boolean {
  const hooksFolder: string = join(directory, HOOKS_FOLDER);

  if (!existsSync(hooksFolder)) {
    return false;
  }

  // The prefix is the path below the repository root, so it is empty there.
  if (runGit(directory, ['rev-parse', '--show-prefix']) !== '') {
    return false;
  }

  if (
    runGit(directory, ['config', '--local', 'core.hooksPath']) !== HOOKS_FOLDER
  ) {
    runGit(directory, ['config', '--local', 'core.hooksPath', HOOKS_FOLDER]);
  }

  // Git skips a hook that is not executable. Windows has no such permission.
  if (platform !== 'win32') {
    for (const hook of readdirSync(hooksFolder)) {
      chmodSync(join(hooksFolder, hook), 0o755);
    }
  }

  return true;
}
