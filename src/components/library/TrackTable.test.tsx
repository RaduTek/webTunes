import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import type { Track } from '@/types/media';
import { TrackTable } from './TrackTable';

vi.mock('@/state/PlayerContext', () => ({
    usePlayer: () => ({
        currentTrack: null,
        state: { isPlaying: false, volume: 0.8, isMuted: false },
        playTrack: vi.fn(),
        togglePlayPause: vi.fn(),
        playNext: vi.fn(),
        playPrevious: vi.fn(),
        setVolume: vi.fn(),
        toggleMute: vi.fn(),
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
                    <TopBar sidebarWidth={185} />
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
