import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Sidebar } from './Sidebar';

const selectSource = vi.fn();

const mockSourceState = {
    sources: [
        { id: 'demo-library', type: 'demo' as const, name: 'Demo Library' },
        {
            id: 'jellyfin-1',
            type: 'jellyfin' as const,
            name: 'Home Jellyfin',
            serverUrl: 'https://music.example.com',
        },
    ],
    activeSourceId: 'demo-library',
    playlists: [],
    selectSource,
    getSourceUnavailableReason: (id: string) => (id === 'jellyfin-1' ? 'Offline' : null),
};

vi.mock('@/state/SourceContext', () => ({
    useSource: () => mockSourceState,
}));

vi.mock('@/state/DeviceContext', () => ({
    useDevice: () => ({ device: { id: 'ipod-1', name: 'iPod' } }),
}));

describe('Sidebar', () => {
    afterEach(() => {
        cleanup();
        selectSource.mockReset();
    });

    it('marks unavailable online sources as disabled and keeps offline sources clickable', () => {
        render(
            <MemoryRouter>
                <Sidebar width={185} showArtwork={false} />
            </MemoryRouter>,
        );

        const jellyfinButton = screen.getByRole('button', { name: /Home Jellyfin/i });
        expect(jellyfinButton).toBeDisabled();
        expect(jellyfinButton).toHaveTextContent('Unavailable');

        const demoButton = screen.getByRole('button', { name: /Demo Library/i });
        expect(demoButton).toBeEnabled();
        fireEvent.click(demoButton);
        expect(selectSource).toHaveBeenCalledWith('demo-library');
    });
});
