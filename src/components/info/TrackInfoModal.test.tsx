import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { DEMO_TRACKS } from '@/sources/demo/demoCatalog';
import { SourceProvider } from '@/state/SourceContext';
import { TrackInfoProvider, useShowTrackInfo } from './TrackInfoProvider';

function Opener() {
    const showTrackInfo = useShowTrackInfo();
    return <button onClick={() => showTrackInfo(DEMO_TRACKS[0])}>open</button>;
}

function open() {
    render(
        <SourceProvider>
            <TrackInfoProvider>
                <Opener />
            </TrackInfoProvider>
        </SourceProvider>,
    );
    const opener = screen.getByRole('button', { name: 'open' });
    opener.focus();
    fireEvent.click(opener);
    return opener;
}

describe('TrackInfoModal', () => {
    afterEach(cleanup);

    it('shows the song and switches tabs', async () => {
        open();

        expect(screen.getByRole('dialog', { name: DEMO_TRACKS[0].title })).toHaveFocus();
        expect(screen.getByRole('tabpanel')).toHaveTextContent(DEMO_TRACKS[0].genre);

        fireEvent.click(screen.getByRole('tab', { name: 'File' }));
        expect(await screen.findByText('PCM')).toBeInTheDocument();

        fireEvent.keyDown(screen.getByRole('tab', { name: 'File' }), { key: 'ArrowRight' });
        expect(screen.getByRole('tab', { name: 'Source' })).toHaveFocus();
        expect(screen.getByRole('tabpanel')).toHaveTextContent('Demo Library');
    });

    it('closes by its button or Escape, giving focus back', () => {
        const opener = open();
        fireEvent.click(screen.getByRole('button', { name: 'Close' }));
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        expect(opener).toHaveFocus();

        fireEvent.click(opener);
        fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
});
