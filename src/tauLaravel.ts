import { execFileSync } from 'node:child_process';
import { tauStart } from '@enmaboya/tau-start/vite';
import type { TauStartOptions } from '@enmaboya/tau-start/vite';
import type { PluginOption } from 'vite';
import { laravelVite } from './laravelVite';
import type { LaravelOptions } from './laravelVite';
import { watchLaravelRoutes } from './watchLaravelRoutes';

export type TauLaravelOptions = Omit<TauStartOptions, 'routes'> & { laravel?: LaravelOptions };

export function tauLaravel({
    appRoot = process.cwd(),
    srcDirectory = 'resources/js/app',
    pagesDirectory = 'resources/js/pages',
    rootRoute,
    laravel,
}: TauLaravelOptions = {}): PluginOption {
    const output = execFileSync('php', ['artisan', 'tau:routes', '--json', '--no-ansi', '--no-interaction'], {
        cwd: appRoot,
        encoding: 'utf8',
    });
    const { routes }: Pick<TauStartOptions, 'routes'> = JSON.parse(output);

    return [
        laravelVite(appRoot, laravel),
        tauStart({ appRoot, srcDirectory, pagesDirectory, rootRoute, routes }),
        watchLaravelRoutes(appRoot),
    ];
}
