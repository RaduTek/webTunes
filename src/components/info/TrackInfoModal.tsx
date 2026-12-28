import { useEffect, useState, type ReactNode } from 'react';
import { TabView } from '@/components/controls/TabView';
import { Modal } from '@/components/modal/Modal';
import { useSource } from '@/state/SourceContext';
import type { Track } from '@/types/media';
import type { MediaSourceType, TrackDetails } from '@/types/source';
import { formatDuration, formatFileSize } from '@/utils/format';
import styles from './TrackInfoModal.module.css';

const SOURCE_KINDS: Record<MediaSourceType, string> = {
    demo: 'Demo library',
    jellyfin: 'Jellyfin server',
    local: 'Local folder',
};

type DetailsState =
    | { status: 'loading' }
    | { status: 'ready'; details: TrackDetails }
    | { status: 'failed'; message: string };

function useTrackDetails(track: Track): DetailsState {
    const { getProvider } = useSource();
    const provider = getProvider(track.sourceId);
    const [state, setState] = useState<DetailsState>({ status: 'loading' });

    useEffect(() => {
        let current = true;
        const load = async () => {
            if (!provider) {
                throw new Error('This song’s source has been disconnected.');
            }
            return provider.getTrackDetails(track);
        };
        setState({ status: 'loading' });
        load().then(
            (details) => current && setState({ status: 'ready', details }),
            (err: unknown) =>
                current &&
                setState({
                    status: 'failed',
                    message: err instanceof Error ? err.message : 'Could not read the file.',
                }),
        );
        return () => {
            current = false;
        };
    }, [provider, track]);

    return state;
}

/** Labelled values, leaving a dash for what isn't known. */
function Fields({ rows }: { rows: [string, ReactNode][] }) {
    return (
        <dl className={styles.fields}>
            {rows.map(([label, value]) => (
                <div key={label} className={styles.row}>
                    <dt>{label}:</dt>
                    <dd>{value || '—'}</dd>
                </div>
            ))}
        </dl>
    );
}

function channelName(channels: number): string {
    return channels === 1 ? 'Mono' : channels === 2 ? 'Stereo' : `${channels} channels`;
}

function sizeText(bytes: number | null): string | null {
    return bytes ? `${formatFileSize(bytes)} (${bytes.toLocaleString()} bytes)` : null;
}

export function TrackInfoModal({ track, onClose }: { track: Track; onClose: () => void }) {
    const { sources, getProvider } = useSource();
    const state = useTrackDetails(track);
    const provider = getProvider(track.sourceId);
    const details = state.status === 'ready' ? state.details : null;
    // The config has the name as last renamed; a hidden demo library has none on show
    const sourceName = sources.find((s) => s.id === track.sourceId)?.name ?? provider?.name;

    const pending =
        state.status === 'loading' ? (
            <p className={styles.note}>Reading file…</p>
        ) : state.status === 'failed' ? (
            <p className={styles.note} role="alert">
                {state.message}
            </p>
        ) : null;

    const info = (
        <Fields
            rows={[
                ['Name', track.title],
                ['Artist', track.artist],
                ['Album Artist', track.albumArtist],
                ['Album', track.album],
                ['Genre', track.genre],
                ['Year', track.year],
                ['Track Number', track.trackNumber || null],
                ['Disc Number', track.discNumber || null],
                ['Time', formatDuration(track.durationSeconds)],
                ['Plays', String(track.playCount)],
            ]}
        />
    );

    const lyrics =
        pending ??
        (details?.lyrics ? (
            <p className={styles.lyrics}>{details.lyrics}</p>
        ) : (
            <p className={styles.note}>No lyrics</p>
        ));

    const file = pending ?? (
        <Fields
            rows={[
                ['Format', details?.container],
                ['Codec', details?.codec],
                ['Bit Rate', details?.bitrateKbps && `${details.bitrateKbps} kbps`],
                [
                    'Sample Rate',
                    details?.sampleRateHz && `${(details.sampleRateHz / 1000).toFixed(3)} kHz`,
                ],
                ['Sample Size', details?.bitsPerSample && `${details.bitsPerSample} bit`],
                ['Channels', details?.channels && channelName(details.channels)],
                ['File Size', sizeText(details?.fileSizeBytes ?? null)],
            ]}
        />
    );

    const source = (
        <Fields
            rows={[
                ['Library', sourceName],
                ['Kind', provider && SOURCE_KINDS[provider.type]],
                ['Location', state.status === 'loading' ? 'Reading file…' : details?.location],
            ]}
        />
    );

    return (
        <Modal title={track.title} onClose={onClose}>
            <div className={styles.header}>
                {track.artworkUrl ? (
                    <img className={styles.artwork} src={track.artworkUrl} alt="" />
                ) : (
                    <div className={styles.artwork} />
                )}
                <div className={styles.summary}>
                    <strong>{track.title}</strong>
                    <span>{track.artist}</span>
                    <span>{track.album}</span>
                </div>
            </div>
            <TabView
                label="Song information"
                tabs={[
                    { id: 'info', label: 'Info', content: info },
                    { id: 'lyrics', label: 'Lyrics', content: lyrics },
                    { id: 'file', label: 'File', content: file },
                    { id: 'source', label: 'Source', content: source },
                ]}
            />
        </Modal>
    );
}
