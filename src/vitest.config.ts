import { defineConfig } from 'vitest/config';

// `ng test` reads this file and adds the Angular build, jsdom and the globals.
export default defineConfig({
  test: {
    // `coverageInclude` is in angular.json, because the builder has to add its
    // own bundles to it. Set here, it would report 0% for every file.
    coverage: {
      enabled: true,
      exclude: [
        // Barrels only pass on exports.
        'src/**/index.ts',
        'src/app/public/public.ts',
        // The entry point only starts the demo application.
        'src/main.ts',
        // The tests themselves.
        'src/**/*.spec.ts',
        // Settings without logic.
        'src/vitest.config.ts',
      ],
      reporter: ['text-summary', 'html', 'lcovonly'],
      reportsDirectory: 'coverage/app',
      thresholds: { 100: true },
    },
  },
});
