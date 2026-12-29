import { JellyfinClient } from '@/sources/jellyfin/JellyfinClient';
import type { SourceConnectionConfig } from '@/types/source';

export function isOnlineSource(source: Pick<SourceConnectionConfig, 'type'>): boolean {
    return source.type !== 'demo' && source.type !== 'local';
}

/**
 * Returns a human-readable reason why a source is unavailable, or null if available.
 * Local and demo sources are always available offline.
 */
export function getSourceUnavailableReason(
    source: Pick<SourceConnectionConfig, 'id' | 'type'>,
    isOnline: boolean,
    reachability: Readonly<Record<string, boolean>>,
): string | null {
    if (!isOnlineSource(source)) {
        return null;
    }
    if (!isOnline) {
        return 'Offline';
    }
    if (reachability[source.id] === false) {
        return 'Server unreachable';
    }
    return null;
}

const PROBE_TIMEOUT_MS = 5000;

/**
 * Probes an online media source to verify whether its server is reachable.
 * Returns true for non-online sources or when the server responds successfully.
 */
export async function probeOnlineSource(
    source: SourceConnectionConfig,
    signal?: AbortSignal,
): Promise<boolean> {
    if (!isOnlineSource(source)) {
        return true;
    }
    if (source.type === 'jellyfin') {
        if (!source.serverUrl) {
            return false;
        }
        const controller = new AbortController();
        const timeoutId = globalThis.setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);
        const onParentAbort = () => controller.abort();
        signal?.addEventListener('abort', onParentAbort, { once: true });

        try {
            const client = new JellyfinClient({
                serverUrl: source.serverUrl,
                deviceId: source.deviceId ?? 'webtunes-browser',
                userId: source.userId,
                accessToken: source.accessToken,
            });
            await client.getPublicSystemInfo(controller.signal);
            return true;
        } catch {
            return false;
        } finally {
            globalThis.clearTimeout(timeoutId);
            signal?.removeEventListener('abort', onParentAbort);
        }
    }
    return true;
}
