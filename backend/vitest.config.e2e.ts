import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // Отдельная база: docker compose --profile test up -d db-test
    env: {
      PGHOST: '127.0.0.1',
      PGPORT: '55438',
      PGDATABASE: 'sport_pit_test',
      PGUSER: 'sport_pit',
      PGPASSWORD: 'test',
      JWT_SECRET: 'e2e-only',
    },
  },
});
