import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ContextMenuProvider, useContextMenu, type ContextMenuItem } from './ContextMenu';

function Target({ items }: { items: ContextMenuItem[] }) {
    const openContextMenu = useContextMenu();
    return <div onContextMenu={(event) => openContextMenu(event, items)}>target</div>;
}

function openMenu(onSelect: () => void) {
    render(
        <ContextMenuProvider>
            <Target
                items={[
                    { label: 'Play', onSelect },
                    'separator',
                    { label: 'Play next', onSelect, disabled: true },
                ]}
            />
        </ContextMenuProvider>,
    );
    fireEvent.contextMenu(screen.getByText('target'));
}

describe('ContextMenu', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        cleanup();
        vi.useRealTimers();
    });

    it('runs the chosen item and closes', () => {
        const onSelect = vi.fn();
        openMenu(onSelect);

        fireEvent.click(screen.getByRole('menuitem', { name: 'Play' }));
        act(() => {
            vi.runAllTimers();
        });

        expect(onSelect).toHaveBeenCalledOnce();
        expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    });

    it('ignores disabled items and closes on Escape', () => {
        const onSelect = vi.fn();
        openMenu(onSelect);

        fireEvent.click(screen.getByRole('menuitem', { name: 'Play next' }));
        fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' });
        act(() => {
            vi.runAllTimers();
        });

        expect(onSelect).not.toHaveBeenCalled();
        expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    });

    it('suppresses the browser menu where there is no menu of its own', () => {
        render(<ContextMenuProvider>elsewhere</ContextMenuProvider>);

        // fireEvent returns false when the default action was prevented
        expect(fireEvent.contextMenu(document.body)).toBe(false);
    });
});
