import { describe, expect, it } from 'vitest';
import {
    DEFAULT_COLUMN_SIZES,
    applyColumnResize,
    computeColumnCssWidths,
    loadColumnSizes,
    saveColumnSizes,
    type TrackColumnId,
} from './tableColumnSizing';

describe('tableColumnSizing', () => {
    const LIST_COLS: TrackColumnId[] = [
        'status',
        'name',
        'time',
        'artist',
        'album',
        'genre',
        'plays',
    ];

    it('keeps album and artwork columns at fixed pixel widths while dynamic columns share remaining space', () => {
        const { widths } = computeColumnCssWidths(LIST_COLS, DEFAULT_COLUMN_SIZES);
        expect(widths.album).toBe('190px');
        expect(widths.status).toBe('45px');
        expect(widths.time).toBe('62px');
        expect(widths.name).toMatch(/^calc\(\(100% - \d+px\) \* 0\.600000\)$/);
        expect(widths.artist).toMatch(/^calc\(\(100% - \d+px\) \* 0\.400000\)$/);
    });

    it('resizes fixed columns in pixels and clamps to min/max bounds', () => {
        const wider = applyColumnResize(
            DEFAULT_COLUMN_SIZES,
            ['artwork', 'status', 'name', 'time', 'artist', 'genre', 'plays'],
            'artwork',
            50,
            { name: 300, artist: 200 },
        );
        expect(wider.fixedPx.artwork).toBe(202);

        const clampedMin = applyColumnResize(
            DEFAULT_COLUMN_SIZES,
            ['artwork', 'status', 'name'],
            'artwork',
            -500,
            { name: 300 },
        );
        expect(clampedMin.fixedPx.artwork).toBe(96);
    });

    it('adjusts proportions when resizing a dynamic column', () => {
        const resized = applyColumnResize(DEFAULT_COLUMN_SIZES, LIST_COLS, 'name', 50, {
            name: 300,
            artist: 200,
        });
        expect(resized.dynamicWeights.name).toBeCloseTo(70, 1);
        expect(resized.dynamicWeights.artist).toBeCloseTo(30, 1);
    });

    it('persists and reloads fixed pixel widths and dynamic proportions', () => {
        window.localStorage.clear();
        const custom = {
            fixedPx: { ...DEFAULT_COLUMN_SIZES.fixedPx, artwork: 210, album: 240 },
            dynamicWeights: { name: 72, artist: 28 },
        };
        saveColumnSizes(custom);
        const loaded = loadColumnSizes();
        expect(loaded.fixedPx.artwork).toBe(210);
        expect(loaded.fixedPx.album).toBe(240);
        expect(loaded.dynamicWeights.name).toBe(72);
        expect(loaded.dynamicWeights.artist).toBe(28);
    });
});
