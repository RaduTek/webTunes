import type { LibrarySummary, Track } from '@/types/media';

export function formatDuration(totalSeconds: number): string {
    if (!Number.isFinite(totalSeconds) || totalSeconds < 0) {
        return '0:00';
    }
    const rounded = Math.floor(totalSeconds);
    const hours = Math.floor(rounded / 3600);
    const minutes = Math.floor((rounded % 3600) / 60);
    const seconds = rounded % 60;

    if (hours > 0) {
        return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    }
    return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export function formatRemainingTime(currentSeconds: number, totalSeconds: number): string {
    const remaining = Math.max(0, totalSeconds - currentSeconds);
    return `-${formatDuration(remaining)}`;
}

export function formatTotalDuration(totalSeconds: number): string {
    if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) {
        return '0 minutes';
    }
    const days = Math.floor(totalSeconds / 86400);
    const hours = (totalSeconds % 86400) / 3600;
    const minutes = totalSeconds / 60;

    if (days >= 1) {
        return `${days} ${days === 1 ? 'day' : 'days'}, ${hours.toFixed(1)} hours`;
    }
    if (totalSeconds >= 3600) {
        return `${(totalSeconds / 3600).toFixed(1)} hours`;
    }
    return `${minutes.toFixed(1)} minutes`;
}

export function formatFileSize(bytes: number): string {
    if (!Number.isFinite(bytes) || bytes <= 0) {
        return '';
    }
    const gb = bytes / (1024 * 1024 * 1024);
    if (gb >= 1) {
        return `${gb.toFixed(2)} GB`;
    }
    const mb = bytes / (1024 * 1024);
    if (mb >= 1) {
        return `${mb.toFixed(1)} MB`;
    }
    const kb = bytes / 1024;
    return `${Math.round(kb)} KB`;
}

export function summarizeTracks(tracks: Track[]): LibrarySummary {
    let totalDurationSeconds = 0;
    let totalSizeBytes = 0;

    for (const track of tracks) {
        totalDurationSeconds += track.durationSeconds;
        totalSizeBytes += track.fileSizeBytes ?? 0;
    }

    return {
        trackCount: tracks.length,
        totalDurationSeconds,
        totalSizeBytes,
    };
}

export function formatLibrarySummary(summary: LibrarySummary): string {
    const songLabel = summary.trackCount === 1 ? '1 song' : `${summary.trackCount} songs`;
    const parts = [songLabel, formatTotalDuration(summary.totalDurationSeconds)];
    const sizeText = formatFileSize(summary.totalSizeBytes);
    if (sizeText) {
        parts.push(sizeText);
    }
    return parts.join(', ');
}
