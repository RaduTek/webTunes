import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEMO_DEVICE } from '@/devices/demoDevice';
import { DEMO_ARTISTS, DEMO_SOURCE_ID } from '@/sources/demo/demoCatalog';
import { saveStoredSources } from '@/sources/SourceRegistry';
import { DeviceProvider } from '@/state/DeviceContext';
import { SourceProvider, useSource } from '@/state/SourceContext';
import { DevicePage } from './DevicePage';

function ActiveSource() {
    return <output>{useSource().activeSourceId}</output>;
}

function open(path: string) {
    render(
        <SourceProvider>
            <DeviceProvider>
                <ActiveSource />
                <MemoryRouter initialEntries={[path]}>
                    <Routes>
                        <Route path="/devices/:deviceId/:tab?" element={<DevicePage />} />
                        <Route path="/music/songs" element={<p>songs</p>} />
                    </Routes>
                </MemoryRouter>
            </DeviceProvider>
        </SourceProvider>,
    );
}

const devicePath = `/devices/${DEMO_DEVICE.id}`;

describe('DevicePage', () => {
    beforeEach(() => localStorage.clear());
    afterEach(() => {
        cleanup();
        vi.useRealTimers();
    });

    it('redirects unknown tabs to the summary and unknown devices to the library', () => {
        open(`${devicePath}/nope`);
        expect(screen.getByRole('tab', { name: 'Summary' })).toHaveAttribute(
            'aria-selected',
            'true',
        );
        expect(screen.getByRole('tabpanel')).toHaveTextContent(DEMO_DEVICE.serialNumber);
        cleanup();
        open('/devices/nope');
        expect(screen.getByText('songs')).toBeInTheDocument();
    });

    it('keeps options while switching tabs', () => {
        open(devicePath);
        fireEvent.click(screen.getByRole('checkbox', { name: 'Sync only checked songs' }));
        fireEvent.click(screen.getByRole('tab', { name: 'Music' }));
        fireEvent.click(screen.getByRole('tab', { name: 'Summary' }));
        expect(screen.getByRole('checkbox', { name: 'Sync only checked songs' })).toBeChecked();
    });

    it('picks items to sync, and clears them for another library', async () => {
        saveStoredSources([
            { id: DEMO_SOURCE_ID, type: 'demo', name: 'Demo Library' },
            { id: 'local-1', type: 'local', name: 'My Folder' },
        ]);
        open(`${devicePath}/music`);
        const library = screen.getByRole('combobox', { name: 'Sync from:' });
        expect(library).toBeDisabled();
        fireEvent.click(screen.getByRole('checkbox', { name: 'Sync Music' }));
        expect(library).toBeEnabled();

        fireEvent.click(screen.getByRole('radio', { name: /^Selected/ }));
        const findArtist = async () =>
            within(await screen.findByRole('listbox', { name: 'Artists' })).findByRole('option', {
                name: DEMO_ARTISTS[0].name,
            });
        fireEvent.click(await findArtist());
        expect(await findArtist()).toHaveAttribute('aria-selected', 'true');

        await act(async () => fireEvent.change(library, { target: { value: 'local-1' } }));
        expect(library).toHaveValue('local-1');
        expect(screen.getByRole('status')).toHaveTextContent(DEMO_SOURCE_ID);

        fireEvent.change(library, { target: { value: DEMO_SOURCE_ID } });
        expect(await findArtist()).toHaveAttribute('aria-selected', 'false');
    });

    it('runs a pretend sync', () => {
        vi.useFakeTimers();
        open(devicePath);
        fireEvent.click(screen.getByRole('button', { name: 'Sync' }));
        expect(screen.getByRole('progressbar', { name: 'Sync progress' })).toBeInTheDocument();
        act(() => vi.advanceTimersByTime(10_000));
        expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
        expect(screen.getByRole('list', { name: 'Capacity' })).toHaveTextContent('Audio 61.42 GB');
    });
});
