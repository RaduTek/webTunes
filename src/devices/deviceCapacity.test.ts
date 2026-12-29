import { describe, expect, it } from 'vitest';
import { getCapacitySegments } from './deviceCapacity';

describe('getCapacitySegments', () => {
    it('lists the types in use, then the free space that remains', () => {
        const segments = getCapacitySegments({
            capacityBytes: 100,
            usedBytes: { audio: 50, video: 0, photos: 10, other: 5 },
        });
        expect(segments.map(({ type, bytes }) => [type, bytes])).toEqual([
            ['audio', 50],
            ['photos', 10],
            ['other', 5],
            ['free', 35],
        ]);
    });

    it('never reports negative free space', () => {
        const segments = getCapacitySegments({
            capacityBytes: 10,
            usedBytes: { audio: 20, video: 0, photos: 0, other: 0 },
        });
        expect(segments.at(-1)).toMatchObject({ type: 'free', bytes: 0 });
    });
});
