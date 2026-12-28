export type FixedColumnId = 'artwork' | 'status' | 'time' | 'album' | 'genre' | 'plays';
export type DynamicColumnId = 'name' | 'artist';
export type TrackColumnId = FixedColumnId | DynamicColumnId;

export interface ColumnSizeState {
    fixedPx: Record<FixedColumnId, number>;
    dynamicWeights: Record<DynamicColumnId, number>;
}

export const COLUMN_LIMITS: Record<TrackColumnId, { min: number; max: number }> = {
    artwork: { min: 96, max: 320 },
    status: { min: 32, max: 90 },
    name: { min: 120, max: 2000 },
    time: { min: 48, max: 140 },
    artist: { min: 100, max: 2000 },
    album: { min: 90, max: 480 },
    genre: { min: 60, max: 240 },
    plays: { min: 42, max: 120 },
};

export const DEFAULT_COLUMN_SIZES: ColumnSizeState = {
    fixedPx: {
        artwork: 152,
        status: 45,
        time: 62,
        album: 190,
        genre: 96,
        plays: 54,
    },
    dynamicWeights: {
        name: 60,
        artist: 40,
    },
};

const STORAGE_KEY = 'webtunes.trackTable.columns.v1';

export function isFixedColumn(id: TrackColumnId): id is FixedColumnId {
    return id !== 'name' && id !== 'artist';
}

function clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, value));
}

export function loadColumnSizes(): ColumnSizeState {
    try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) {
            return {
                fixedPx: { ...DEFAULT_COLUMN_SIZES.fixedPx },
                dynamicWeights: { ...DEFAULT_COLUMN_SIZES.dynamicWeights },
            };
        }
        const parsed = JSON.parse(raw) as Partial<ColumnSizeState>;
        const fixedPx: Record<FixedColumnId, number> = { ...DEFAULT_COLUMN_SIZES.fixedPx };
        for (const key of Object.keys(fixedPx) as FixedColumnId[]) {
            const val = parsed.fixedPx?.[key];
            if (typeof val === 'number' && Number.isFinite(val)) {
                fixedPx[key] = Math.round(
                    clamp(val, COLUMN_LIMITS[key].min, COLUMN_LIMITS[key].max),
                );
            }
        }
        const dynamicWeights: Record<DynamicColumnId, number> = {
            ...DEFAULT_COLUMN_SIZES.dynamicWeights,
        };
        for (const key of Object.keys(dynamicWeights) as DynamicColumnId[]) {
            const val = parsed.dynamicWeights?.[key];
            if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
                dynamicWeights[key] = val;
            }
        }
        return { fixedPx, dynamicWeights };
    } catch {
        return {
            fixedPx: { ...DEFAULT_COLUMN_SIZES.fixedPx },
            dynamicWeights: { ...DEFAULT_COLUMN_SIZES.dynamicWeights },
        };
    }
}

export function saveColumnSizes(state: ColumnSizeState): void {
    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
        // Ignore storage quota / privacy mode errors.
    }
}

export function computeColumnCssWidths(
    visibleColumns: TrackColumnId[],
    state: ColumnSizeState,
): { widths: Record<string, string>; minTableWidth: number } {
    let totalFixedPx = 0;
    let totalDynamicWeight = 0;
    let minDynamicPx = 0;

    for (const col of visibleColumns) {
        if (isFixedColumn(col)) {
            totalFixedPx += state.fixedPx[col];
        } else {
            totalDynamicWeight += state.dynamicWeights[col];
            minDynamicPx += COLUMN_LIMITS[col].min;
        }
    }

    const widths: Record<string, string> = {};
    for (const col of visibleColumns) {
        if (isFixedColumn(col)) {
            widths[col] = `${state.fixedPx[col]}px`;
        } else {
            const fraction =
                totalDynamicWeight > 0 ? state.dynamicWeights[col] / totalDynamicWeight : 1;
            widths[col] = `calc((100% - ${totalFixedPx}px) * ${fraction.toFixed(6)})`;
        }
    }

    return {
        widths,
        minTableWidth: totalFixedPx + minDynamicPx,
    };
}

export function applyColumnResize(
    baseState: ColumnSizeState,
    visibleColumns: TrackColumnId[],
    colId: TrackColumnId,
    dx: number,
    startDynamicPx: Partial<Record<DynamicColumnId, number>>,
): ColumnSizeState {
    if (isFixedColumn(colId)) {
        const nextWidth = Math.round(
            clamp(
                baseState.fixedPx[colId] + dx,
                COLUMN_LIMITS[colId].min,
                COLUMN_LIMITS[colId].max,
            ),
        );
        return {
            fixedPx: { ...baseState.fixedPx, [colId]: nextWidth },
            dynamicWeights: { ...baseState.dynamicWeights },
        };
    }

    // Dynamic column resize: adjust proportions relative to other visible dynamic columns,
    // or trade space with the next fixed column when no dynamic column lies to the right.
    const colIndex = visibleColumns.indexOf(colId);
    const visibleDynamic = visibleColumns.filter((c): c is DynamicColumnId => !isFixedColumn(c));
    const rightDynamic = visibleColumns
        .slice(colIndex + 1)
        .find((c): c is DynamicColumnId => !isFixedColumn(c));

    if (rightDynamic) {
        const leftStart = startDynamicPx[colId] ?? 200;
        const rightStart = startDynamicPx[rightDynamic] ?? 150;
        const maxGrow = rightStart - COLUMN_LIMITS[rightDynamic].min;
        const maxShrink = leftStart - COLUMN_LIMITS[colId].min;
        const appliedDx = clamp(dx, -maxShrink, maxGrow);

        const nextPx: Record<DynamicColumnId, number> = {
            name: startDynamicPx.name ?? 200,
            artist: startDynamicPx.artist ?? 150,
        };
        nextPx[colId] = leftStart + appliedDx;
        nextPx[rightDynamic] = rightStart - appliedDx;

        const totalPx = visibleDynamic.reduce((sum, id) => sum + nextPx[id], 0) || 1;
        const nextWeights = { ...baseState.dynamicWeights };
        for (const id of visibleDynamic) {
            nextWeights[id] = Number(((nextPx[id] / totalPx) * 100).toFixed(3));
        }

        return {
            fixedPx: { ...baseState.fixedPx },
            dynamicWeights: nextWeights,
        };
    }

    // No dynamic column to the right: trade space with the adjacent fixed column to the right
    const rightFixed = visibleColumns
        .slice(colIndex + 1)
        .find((c): c is FixedColumnId => isFixedColumn(c));

    if (!rightFixed) {
        return baseState;
    }

    const startFixed = baseState.fixedPx[rightFixed];
    const startColPx = startDynamicPx[colId] ?? 180;
    const minFixed = COLUMN_LIMITS[rightFixed].min;
    const maxFixed = COLUMN_LIMITS[rightFixed].max;
    const maxGrow = startFixed - minFixed;
    const maxShrink = Math.min(startColPx - COLUMN_LIMITS[colId].min, maxFixed - startFixed);
    const appliedDx = clamp(dx, -maxShrink, maxGrow);

    const nextFixedPx = Math.round(startFixed - appliedDx);
    const nextWeights = { ...baseState.dynamicWeights };

    if (visibleDynamic.length > 1) {
        const nextPx: Record<DynamicColumnId, number> = {
            name: startDynamicPx.name ?? 200,
            artist: startDynamicPx.artist ?? 150,
        };
        nextPx[colId] = startColPx + appliedDx;
        const totalPx = visibleDynamic.reduce((sum, id) => sum + nextPx[id], 0) || 1;
        for (const id of visibleDynamic) {
            nextWeights[id] = Number(((nextPx[id] / totalPx) * 100).toFixed(3));
        }
    }

    return {
        fixedPx: { ...baseState.fixedPx, [rightFixed]: nextFixedPx },
        dynamicWeights: nextWeights,
    };
}
