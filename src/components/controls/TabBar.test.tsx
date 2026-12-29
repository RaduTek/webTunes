import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { TabBar } from './TabBar';

const TABS = [
    { id: 'one', label: 'One' },
    { id: 'two', label: 'Two' },
    { id: 'three', label: 'Three' },
];

function Harness() {
    const [selected, setSelected] = useState('one');
    return (
        <TabBar
            tabs={TABS}
            selectedId={selected}
            onSelect={setSelected}
            label="Test"
            idPrefix="test"
        />
    );
}

describe('TabBar', () => {
    afterEach(cleanup);

    it('selects tabs by click and keyboard, wrapping around', () => {
        render(<Harness />);
        const tab = (name: string) => screen.getByRole('tab', { name });
        const press = (key: string) => fireEvent.keyDown(document.activeElement!, { key });

        fireEvent.click(tab('Two'));
        expect(tab('Two')).toHaveAttribute('aria-selected', 'true');
        tab('Two').focus();

        press('End');
        expect(tab('Three')).toHaveFocus();
        press('ArrowRight');
        expect(tab('One')).toHaveFocus();
        expect(tab('One')).toHaveAttribute('aria-selected', 'true');
        press('ArrowLeft');
        expect(tab('Three')).toHaveFocus();
        press('Home');
        expect(tab('One')).toHaveFocus();
    });
});
