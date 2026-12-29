import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { StatusBar } from './StatusBar';

const mockSourceState = {
    statusSummary: { trackCount: 12, totalDurationSeconds: 2400, totalSizeBytes: 0 },
    activeSourceConfig: { id: 'demo-library', type: 'demo' as const, name: 'Demo Library' },
    isOnline: true,
    getSourceUnavailableReason: vi.fn<(id: string) => string | null>(() => null),
};

vi.mock('@/state/SourceContext', () => ({
    useSource: () => mockSourceState,
}));

vi.mock('@/state/PlayerContext', () => ({
    usePlayerState: () => ({ shuffle: false, repeat: 'off' as const }),
    usePlayerActions: () => ({ toggleShuffle: vi.fn(), cycleRepeat: vi.fn() }),
}));

describe('StatusBar', () => {
    afterEach(() => {
        cleanup();
        mockSourceState.isOnline = true;
        mockSourceState.getSourceUnavailableReason.mockReturnValue(null);
    });

    it('hides the Offline Mode badge when online', () => {
        render(
            <MemoryRouter>
                <StatusBar
                    showArtwork={false}
                    onToggleArtwork={vi.fn()}
                    showQueue={false}
                    onToggleQueue={vi.fn()}
                />
            </MemoryRouter>,
        );

        expect(screen.queryByText('Offline Mode')).not.toBeInTheDocument();
    });

    it('shows the Offline Mode badge in the footer when offline', () => {
        mockSourceState.isOnline = false;

        render(
            <MemoryRouter>
                <StatusBar
                    showArtwork={false}
                    onToggleArtwork={vi.fn()}
                    showQueue={false}
                    onToggleQueue={vi.fn()}
                />
            </MemoryRouter>,
        );

        const badge = screen.getByRole('status');
        expect(badge).toHaveTextContent('Offline Mode');
    });
});
