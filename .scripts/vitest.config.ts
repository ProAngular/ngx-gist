import { defineConfig } from 'vitest/config';

export default defineConfig({
  root: import.meta.dirname,
  test: {
    coverage: {
      enabled: true,
      exclude: [
        // Entry points only read arguments and call the tested functions.
        '**/*.cli.ts',
        // Settings without logic, and the tests themselves.
        'vitest.config.ts',
        '**/*.spec.ts',
      ],
      include: ['**/*.ts'],
      reporter: ['text-summary', 'html', 'lcovonly'],
      reportsDirectory: '../coverage/scripts',
      thresholds: { 100: true },
    },
    environment: 'node',
    globals: true,
    include: ['**/*.spec.ts'],
  },
});
