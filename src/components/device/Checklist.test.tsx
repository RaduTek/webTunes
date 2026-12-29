import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Checklist } from './Checklist';

const ITEMS = Array.from({ length: 5000 }, (_, i) => ({ id: `id-${i}`, label: `Item ${i}` }));

describe('Checklist', () => {
    afterEach(cleanup);

    it('renders only the rows near view, and reaches the rest by keyboard', () => {
        const onToggle = vi.fn();
        render(
            <Checklist items={ITEMS} checkedIds={new Set()} onToggle={onToggle} label="Items" />,
        );
        const list = screen.getByRole('listbox');
        expect(screen.getAllByRole('option').length).toBeLessThan(40);

        fireEvent.keyDown(list, { key: 'End' });
        expect(screen.getByRole('option', { name: 'Item 4999' })).toBeInTheDocument();
        fireEvent.keyDown(list, { key: ' ' });
        expect(onToggle).toHaveBeenCalledWith('id-4999');
    });

    it('ignores input while disabled', () => {
        const onToggle = vi.fn();
        render(
            <Checklist
                items={ITEMS}
                checkedIds={new Set()}
                onToggle={onToggle}
                label="Items"
                disabled
            />,
        );
        fireEvent.click(screen.getByRole('option', { name: 'Item 1' }));
        fireEvent.keyDown(screen.getByRole('listbox'), { key: ' ' });
        expect(onToggle).not.toHaveBeenCalled();
    });
});
