import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import laravel from 'laravel-vite-plugin';
import { loadEnv, type Plugin, type PluginOption } from 'vite';

export type LaravelOptions = Partial<Exclude<Parameters<typeof laravel>[0], string | string[]>>;

export function laravelVite(appRoot: string, options: LaravelOptions = {}): PluginOption {
    const laravelOptions = {
        input: ['resources/css/app.css', 'resources/js/app.js'].filter((file) => existsSync(resolve(appRoot, file))),
        refresh: true,
        ...options,
    };

    const publicDirectory = (options.publicDirectory ?? 'public').trim().replace(/^\/+/, '');
    const buildDirectory = (options.buildDirectory ?? 'build').trim().replace(/^\/+|\/+$/g, '');
    const plugins = laravel(laravelOptions).map((plugin): Plugin => ({
        ...plugin,
        applyToEnvironment: (environment) => environment.config.command === 'serve' || environment.name === 'blade',
    }));

    return [
        {
            name: 'tau:laravel-vite',
            enforce: 'pre',
            config(config, { command, mode }) {
                const outDir = config.environments?.client?.build?.outDir
                    ?? config.build?.outDir
                    ?? resolve(appRoot, publicDirectory, buildDirectory);
                const envDir = config.envDir
                    ? resolve(appRoot, config.envDir)
                    : appRoot;
                const assetUrl = loadEnv(mode, envDir, 'ASSET_URL').ASSET_URL ?? '';

                // TanStack owns the client entry. Keep Laravel's entries in the Blade environment.
                const build = config.build ??= {};
                const bundler = build.rolldownOptions ??= build.rollupOptions ?? {};
                let input = bundler.input ?? laravelOptions.input;

                if (typeof input === 'string') {
                    input = { app: input };
                } else if (Array.isArray(input)) {
                    input = Object.fromEntries(input.map((file, index) => [`blade-${index}`, file]));
                }

                const hasBladeEntries = Object.keys(input).length > 0;
                const shouldBuildBlade = command === 'build' && hasBladeEntries;

                bundler.input = {};

                return {
                    builder: { sharedConfigBuild: true },
                    base: config.base ?? (
                        command === 'build'
                            ? `${assetUrl.replace(/\/$/, '')}/${buildDirectory}/`
                            : '/'
                    ),
                    environments: {
                        ...(shouldBuildBlade && {
                            blade: {
                                consumer: 'client',
                                build: {
                                    outDir,
                                    rolldownOptions: { input },
                                },
                            },
                        }),
                        client: {
                            build: { outDir, emptyOutDir: !hasBladeEntries, manifest: false },
                        },
                        ssr: {
                            build: {
                                outDir: config.environments?.ssr?.build?.outDir ?? 'dist/server',
                                manifest: false,
                            },
                        },
                    },
                    server: {
                        host: config.server?.host ?? '127.0.0.1',
                        port: config.server?.port ?? 3000,
                        strictPort: config.server?.strictPort ?? true,
                        watch: { ignored: ['**/storage/framework/views/**'] },
                    },
                };
            },
            buildApp: {
                order: 'pre',
                async handler(builder) {
                    if (builder.environments.blade) {
                        await builder.build(builder.environments.blade);
                    }
                },
            },
        },
        plugins,
    ];
}
