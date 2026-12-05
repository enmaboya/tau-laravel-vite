import { resolve, sep } from 'node:path';
import type { Plugin } from 'vite';

export function watchLaravelRoutes(appRoot: string): Plugin {
    const routesPath = resolve(appRoot, 'routes') + sep;

    return {
        name: 'tau:laravel-routes',
        configureServer(server) {
            server.watcher.on('all', (event, file) => {
                const isLaravelRouteChange = ['add', 'change', 'unlink'].includes(event)
                    && file.startsWith(routesPath)
                    && file.endsWith('.php');

                if (isLaravelRouteChange) {
                    server.restart().catch((error: Error) => server.config.logger.error(error.message));
                }
            });
        },
    };
}
