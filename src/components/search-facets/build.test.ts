// @vitest-environment node
// esbuild does not run under jsdom.
import { expect, test } from 'vitest';
import { build } from 'vite';

test('builds without react-day-picker', async () => {
  const seen: string[] = [];
  await build({
    configFile: false,
    logLevel: 'silent',
    plugins: [
      {
        name: 'no-day-picker',
        enforce: 'pre',
        resolveId(id) {
          seen.push(id);
          if (id.startsWith('react-day-picker')) throw new Error(`${id} was imported`);
          return null;
        },
      },
    ],
    build: {
      write: false,
      minify: false,
      lib: { entry: `${process.cwd()}/search-facets.tsx`, formats: ['es'] },
      rollupOptions: { external: /^(react|react-dom|@base-ui)(\/|$)/ },
    },
  });
  // The build did reach the builder, where the import used to be.
  expect(seen.some((id) => id.endsWith('builder-popover'))).toBe(true);
}, 30_000);
