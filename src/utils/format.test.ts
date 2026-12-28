import { describe, expect, it } from 'vitest';
import {
    formatDuration,
    formatFileSize,
    formatLibrarySummary,
    formatRemainingTime,
    formatTotalDuration,
} from './format';

describe('format utilities', () => {
    it('formats track durations in mm:ss and h:mm:ss', () => {
        expect(formatDuration(0)).toBe('0:00');
        expect(formatDuration(65)).toBe('1:05');
        expect(formatDuration(3661)).toBe('1:01:01');
        expect(formatDuration(-5)).toBe('0:00');
    });

    it('formats remaining track time with leading minus sign', () => {
        expect(formatRemainingTime(15, 90)).toBe('-1:15');
        expect(formatRemainingTime(100, 90)).toBe('-0:00');
    });

    it('formats total library duration and file size', () => {
        expect(formatTotalDuration(300)).toBe('5.0 minutes');
        expect(formatTotalDuration(7200)).toBe('2.0 hours');
        expect(formatFileSize(5 * 1024 * 1024)).toBe('5.0 MB');
        expect(formatFileSize(2 * 1024 * 1024 * 1024)).toBe('2.00 GB');
    });

    it('formats complete library summary string', () => {
        expect(
            formatLibrarySummary({
                trackCount: 1,
                totalDurationSeconds: 180,
                totalSizeBytes: 4 * 1024 * 1024,
            }),
        ).toBe('1 song, 3.0 minutes, 4.0 MB');
    });
});
