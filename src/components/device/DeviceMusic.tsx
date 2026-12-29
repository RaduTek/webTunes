import { useCallback, useId } from 'react';
import { Checkbox } from '@/components/controls/Checkbox';
import { GroupPanel } from '@/components/controls/GroupPanel';
import { Radio } from '@/components/controls/Radio';
import { Select } from '@/components/controls/Select';
import { LoadingArea } from '@/components/library/LoadingArea';
import { changeSyncSource, toggleSyncItem } from '@/devices/syncSettings';
import { useLibraryLoad } from '@/hooks/useLibraryLoad';
import { useDevice } from '@/state/DeviceContext';
import { useSource } from '@/state/SourceContext';
import type { MusicSyncSettings, SyncListKind } from '@/types/device';
import type { MediaSourceProvider } from '@/types/source';
import { Checklist, type ChecklistItem } from './Checklist';
import styles from './DeviceMusic.module.css';

interface SyncList {
    kind: SyncListKind;
    title: string;
    load: (provider: MediaSourceProvider) => Promise<ChecklistItem[]>;
}

const toItem = ({ id, name }: { id: string; name: string }) => ({ id, label: name });

const SYNC_LISTS: SyncList[] = [
    {
        kind: 'playlists',
        title: 'Playlists',
        load: async (provider) => (await provider.getPlaylists()).map(toItem),
    },
    {
        kind: 'artists',
        title: 'Artists',
        load: async (provider) => (await provider.getArtists()).map(toItem),
    },
    {
        kind: 'albums',
        title: 'Albums',
        load: async (provider) =>
            (await provider.getAlbums()).map(({ id, title, artist }) => ({
                id,
                label: `${title} – ${artist}`,
            })),
    },
    {
        kind: 'genres',
        title: 'Genres',
        load: async (provider) =>
            (await provider.getGenres())
                .filter((genre) => genre.trackCount > 0)
                .map(({ name }) => ({ id: name, label: name })),
    },
];

function SyncListPanel({ list, provider }: { list: SyncList; provider: MediaSourceProvider }) {
    const { syncSettings, updateSyncSettings } = useDevice();
    const { enabled, selection } = syncSettings.music;
    const load = useCallback(() => list.load(provider), [list, provider]);
    const { data, error, loading } = useLibraryLoad(
        load,
        `Failed to load ${list.title.toLowerCase()}.`,
    );

    return (
        <GroupPanel title={list.title} disabled={!enabled}>
            <LoadingArea loading={loading}>
                {error || data?.length === 0 ? (
                    <p className={styles.hint} role={error ? 'alert' : undefined}>
                        {error ?? `No ${list.title.toLowerCase()} in this library.`}
                    </p>
                ) : (
                    <Checklist
                        items={data ?? []}
                        checkedIds={selection[list.kind]}
                        onToggle={(id) =>
                            updateSyncSettings((settings) =>
                                toggleSyncItem(settings, list.kind, id),
                            )
                        }
                        label={list.title}
                        disabled={!enabled}
                    />
                )}
            </LoadingArea>
        </GroupPanel>
    );
}

export function DeviceMusic() {
    const { syncSettings, updateSyncSettings } = useDevice();
    const { sources, getProvider } = useSource();
    const { enabled, sourceId, scope } = syncSettings.music;
    const provider = getProvider(sourceId);
    const scopeName = useId();

    const updateMusic = (changes: Partial<MusicSyncSettings>) =>
        updateSyncSettings((settings) => ({
            ...settings,
            music: { ...settings.music, ...changes },
        }));

    return (
        <>
            <GroupPanel
                title={
                    <Checkbox
                        checked={enabled}
                        onChange={(event) => updateMusic({ enabled: event.target.checked })}
                    >
                        Sync Music
                    </Checkbox>
                }
                disabled={!enabled}
            >
                <div className={styles.settings}>
                    <label className={styles.source}>
                        Sync from:
                        <Select
                            value={sourceId}
                            onChange={(event) => {
                                const { value } = event.target;
                                updateSyncSettings((settings) => changeSyncSource(settings, value));
                            }}
                        >
                            {sources.map((source) => (
                                <option key={source.id} value={source.id}>
                                    {source.name}
                                </option>
                            ))}
                        </Select>
                    </label>
                    <Radio
                        name={scopeName}
                        checked={scope === 'library'}
                        onChange={() => updateMusic({ scope: 'library' })}
                    >
                        Entire music library
                    </Radio>
                    <Radio
                        name={scopeName}
                        checked={scope === 'selected'}
                        onChange={() => updateMusic({ scope: 'selected' })}
                    >
                        Selected playlists, artists, albums, and genres
                    </Radio>
                </div>
            </GroupPanel>

            {scope === 'selected' && provider && (
                // Keyed so that another library's lists start afresh, scrolled to the top
                <div key={sourceId} className={styles.lists}>
                    {SYNC_LISTS.map((list) => (
                        <SyncListPanel key={list.kind} list={list} provider={provider} />
                    ))}
                </div>
            )}
        </>
    );
}
