import { createConfig } from '@proangular/eslint-config';
import { defineConfig } from 'eslint/config';

export default defineConfig(createConfig({ prefix: 'ngx' }));
