// The `prepare` script runs this with plain `node`, because it also runs on
// installs that leave out the dev dependencies.
import { setupHooks } from './setup-hooks.ts';

setupHooks(process.cwd(), process.platform);
