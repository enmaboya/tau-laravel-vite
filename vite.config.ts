import { defineConfig } from 'vite';

export default defineConfig({
    build: {
        target: 'es2024',
        minify: false,
        lib: {
            entry: { index: 'src/index.ts' },
            formats: ['es'],
        },
        rolldownOptions: {
            external: [/^node:/, /^@enmaboya\/tau-start(?:\/|$)/, 'laravel-vite-plugin', 'vite'],
        },
    },
});
