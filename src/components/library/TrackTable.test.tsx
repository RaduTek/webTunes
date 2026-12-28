import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import type { Track } from '@/types/media';
import { TrackTable } from './TrackTable';

vi.mock('@/state/PlayerContext', () => ({
    usePlayerState: () => ({
        queue: [],
        currentIndex: -1,
        currentTrack: null,
        isPlaying: false,
        isLoading: false,
        shuffle: false,
        repeat: 'off',
        error: null,
    }),
    usePlayerTime: () => ({ currentTime: 0, duration: 0 }),
    usePlayerVolume: () => ({ volume: 0.8, isMuted: false }),
    usePlayerActions: () => ({
        playTrack: vi.fn(),
        playQueueIndex: vi.fn(),
        queueNext: vi.fn(),
        addToQueue: vi.fn(),
        insertInQueue: vi.fn(),
        moveInQueue: vi.fn(),
        moveToNext: vi.fn(),
        removeFromQueue: vi.fn(),
        togglePlayPause: vi.fn(),
        playNext: vi.fn(),
        playPrevious: vi.fn(),
        seek: vi.fn(),
        previewVolume: vi.fn(),
        setVolume: vi.fn(),
        toggleMute: vi.fn(),
        toggleShuffle: vi.fn(),
        cycleRepeat: vi.fn(),
    }),
}));

vi.mock('@/state/SourceContext', () => ({
    useSource: () => ({
        searchQuery: '',
        setSearchQuery: vi.fn(),
        activeSourceConfig: { id: 'demo', type: 'demo', name: 'Demo Library' },
    }),
}));

const TRACKS: Track[] = [
    {
        id: 't1',
        sourceId: 'demo',
        title: 'Track One',
        artist: 'Artist A',
        artistId: 'a1',
        album: 'Album Alpha',
        albumId: 'alb1',
        albumArtist: 'Artist A',
        trackNumber: 1,
        discNumber: 1,
        durationSeconds: 180,
        year: 2010,
        genre: 'Pop',
        playCount: 2,
        bitrateKbps: 256,
        fileSizeBytes: 5000000,
        artworkUrl: 'https://example.com/alb1.jpg',
    },
    {
        id: 't2',
        sourceId: 'demo',
        title: 'Track Two',
        artist: 'Artist B',
        artistId: 'a2',
        album: 'Album Beta',
        albumId: 'alb2',
        albumArtist: 'Artist B',
        trackNumber: 1,
        discNumber: 1,
        durationSeconds: 200,
        year: 2011,
        genre: 'Rock',
        playCount: 1,
        bitrateKbps: 256,
        fileSizeBytes: 5000000,
        artworkUrl: 'https://example.com/alb2.jpg',
    },
];

describe('TrackTable albumArtList toggle', () => {
    it('removes album covers when switching from album list view back to list view', () => {
        const { rerender } = render(
            <MemoryRouter>
                <TrackTable tracks={TRACKS} albumArtList={false} />
            </MemoryRouter>,
        );

        expect(screen.queryByAltText('Album Alpha cover')).not.toBeInTheDocument();

        rerender(
            <MemoryRouter>
                <TrackTable tracks={TRACKS} albumArtList={true} />
            </MemoryRouter>,
        );

        expect(screen.getByAltText('Album Alpha cover')).toBeInTheDocument();
        expect(screen.getByAltText('Album Beta cover')).toBeInTheDocument();

        rerender(
            <MemoryRouter>
                <TrackTable tracks={TRACKS} albumArtList={false} />
            </MemoryRouter>,
        );

        expect(screen.queryByAltText('Album Alpha cover')).not.toBeInTheDocument();
        expect(screen.queryByAltText('Album Beta cover')).not.toBeInTheDocument();
    });

    it('hides album covers when sorting by a non-album column in album list view', () => {
        render(
            <MemoryRouter>
                <TrackTable tracks={TRACKS} albumArtList={true} />
            </MemoryRouter>,
        );

        expect(screen.getByAltText('Album Alpha cover')).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: /Name/i }));
        expect(screen.queryByAltText('Album Alpha cover')).not.toBeInTheDocument();
    });

    it('switches cleanly via TopBar and ViewModeProvider on /music/songs', async () => {
        const { ViewModeProvider, useViewMode } = await import('@/state/ViewModeContext');
        const { TopBar } = await import('@/components/layout/TopBar');

        function Harness() {
            const { viewMode } = useViewMode();
            return (
                <>
                    <TopBar />
                    <TrackTable tracks={TRACKS} albumArtList={viewMode === 'grid'} />
                </>
            );
        }

        render(
            <MemoryRouter initialEntries={['/music/songs']}>
                <ViewModeProvider>
                    <Harness />
                </ViewModeProvider>
            </MemoryRouter>,
        );

        expect(screen.queryByAltText('Album Alpha cover')).not.toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Album List View' }));
        expect(screen.getByAltText('Album Alpha cover')).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'List View' }));
        expect(screen.queryByAltText('Album Alpha cover')).not.toBeInTheDocument();
    });
});

describe('TrackTable album grouping', () => {
    const makeTrack = (id: string, overrides: Partial<Track>): Track => ({
        ...TRACKS[0],
        id,
        title: id,
        ...overrides,
    });

    const table = (tracks: Track[], albumArtList: boolean) => (
        <MemoryRouter>
            <TrackTable tracks={tracks} albumArtList={albumArtList} />
        </MemoryRouter>
    );

    // A compilation whose track artists sort on either side of another album's artist
    const COMPILATION: Track[] = [
        makeTrack('c1', { artist: 'Alice', albumArtist: 'Various', trackNumber: 1 }),
        makeTrack('c2', { artist: 'Carol', albumArtist: 'Various', trackNumber: 2 }),
        makeTrack('b1', { artist: 'Bob', albumArtist: 'Bob', album: 'Solo', albumId: 'alb2' }),
    ];

    it('keeps a compilation whole, without stale rows, when switched to from list view', () => {
        const consoleError = vi.spyOn(console, 'error');
        const { rerender, container } = render(table(COMPILATION, false));
        rerender(table(COMPILATION, true));

        expect(screen.getAllByAltText('Album Alpha cover')).toHaveLength(1);
        expect(container.querySelectorAll('tr[aria-selected]')).toHaveLength(3);
        // React reports the duplicate keys that a split album would produce
        expect(consoleError).not.toHaveBeenCalled();
        consoleError.mockRestore();
    });

    it('groups by album artist when sorted by artist', () => {
        render(table(COMPILATION, true));
        fireEvent.click(screen.getByRole('button', { name: /Artist/ }));

        expect(screen.getAllByAltText('Album Alpha cover')).toHaveLength(1);
    });

    it('does not interleave different albums that share a title', () => {
        const tracks = ['x', 'y'].flatMap((albumId) =>
            [1, 2].map((trackNumber) =>
                makeTrack(`${albumId}${trackNumber}`, { albumId, trackNumber }),
            ),
        );
        render(table(tracks, true));

        expect(screen.getAllByAltText('Album Alpha cover')).toHaveLength(2);
    });

    it('keeps an album whole when its tracks disagree on the album artist', () => {
        const tracks = [
            makeTrack('m1', { albumArtist: 'Alice', trackNumber: 1 }),
            makeTrack('m2', { albumArtist: 'Carol', trackNumber: 2 }),
            makeTrack('o1', { albumArtist: 'Bob', albumId: 'alb2', album: 'Solo' }),
        ];
        render(table(tracks, true));
        fireEvent.click(screen.getByRole('button', { name: /Artist/ }));

        expect(screen.getAllByAltText('Album Alpha cover')).toHaveLength(1);
    });
});
