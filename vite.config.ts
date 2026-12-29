import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

const PUBLIC_PRECACHE_URLS = [
    './',
    './index.html',
    './manifest.webmanifest',
    './icons/webtunes-icon.svg',
    './icons/icon-192.png',
    './icons/icon-512.png',
    './icons/icon-512-maskable.png',
    './icons/apple-touch-icon.png',
];

function fnv1aHash(input: string): string {
    let hash = 0x811c9dc5;
    for (let i = 0; i < input.length; i += 1) {
        hash ^= input.charCodeAt(i);
        hash = Math.imul(hash, 0x01000193);
    }
    return (hash >>> 0).toString(16).padStart(8, '0');
}

function buildServiceWorkerSource(precacheUrls: string[], cacheVersion: string): string {
    return `const CACHE_PREFIX = 'webtunes-precache-';
const PRECACHE_NAME = '${'webtunes-precache-'}${cacheVersion}';
const FONT_CACHE_NAME = 'webtunes-fonts-v1';
const FONT_ORIGIN = 'https://fonts.cdnfonts.com';
const PRECACHE_URLS = ${JSON.stringify(precacheUrls, null, 4)};

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches
            .open(PRECACHE_NAME)
            .then((cache) => cache.addAll(PRECACHE_URLS))
            .then(() => self.skipWaiting()),
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches
            .keys()
            .then((keys) =>
                Promise.all(
                    keys
                        .filter((key) => key.startsWith(CACHE_PREFIX) && key !== PRECACHE_NAME)
                        .map((key) => caches.delete(key)),
                ),
            )
            .then(() => self.clients.claim()),
    );
});

self.addEventListener('fetch', (event) => {
    const { request } = event;
    if (request.method !== 'GET') {
        return;
    }

    const url = new URL(request.url);

    // Cache external web fonts with stale-while-revalidate so offline fallback is smooth.
    if (url.origin === FONT_ORIGIN) {
        event.respondWith(
            caches.open(FONT_CACHE_NAME).then(async (cache) => {
                const cached = await cache.match(request);
                const networkPromise = fetch(request)
                    .then((response) => {
                        if (response.ok || response.type === 'opaque') {
                            cache.put(request, response.clone());
                        }
                        return response;
                    })
                    .catch(() => cached);
                return cached ?? networkPromise;
            }),
        );
        return;
    }

    // Never intercept cross-origin media/API requests (e.g., Jellyfin streams & Range requests).
    if (url.origin !== self.location.origin) {
        return;
    }

    if (request.mode === 'navigate') {
        event.respondWith(
            caches.open(PRECACHE_NAME).then(async (cache) => {
                const cached = await cache.match('./index.html');
                return cached ?? fetch(request);
            }),
        );
        return;
    }

    event.respondWith(
        caches.open(PRECACHE_NAME).then(async (cache) => {
            const cached = await cache.match(request);
            return cached ?? fetch(request);
        }),
    );
});
`;
}

function offlinePwaPlugin(): Plugin {
    return {
        name: 'webtunes-offline-pwa',
        apply: 'build',
        enforce: 'post',
        generateBundle(_options, bundle) {
            const bundleUrls = Object.keys(bundle)
                .filter((fileName) => fileName !== 'sw.js' && !fileName.endsWith('.map'))
                .map((fileName) => `./${fileName}`);

            const precacheUrls = Array.from(
                new Set([...PUBLIC_PRECACHE_URLS, ...bundleUrls]),
            ).sort();
            const versionInput = precacheUrls
                .map((url) => {
                    const key = url.replace(/^\.\//, '');
                    const entry = bundle[key];
                    if (!entry) {
                        return url;
                    }
                    const size = entry.type === 'chunk' ? entry.code.length : entry.source.length;
                    return `${url}:${size}`;
                })
                .join('|');

            this.emitFile({
                type: 'asset',
                fileName: 'sw.js',
                source: buildServiceWorkerSource(precacheUrls, fnv1aHash(versionInput)),
            });
        },
    };
}

export default defineConfig({
    base: './',
    plugins: [react(), offlinePwaPlugin()],
    resolve: {
        alias: {
            '@': new URL('./src', import.meta.url).pathname,
        },
    },
    test: {
        environment: 'jsdom',
        globals: true,
        setupFiles: [],
    },
});
