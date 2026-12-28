import { useState } from 'react';
import { MusicNoteIcon } from '@/components/icons/SidebarIcons';
import { useWheelSlider } from '@/hooks/useWheelSlider';
import { usePlayerActions, usePlayerState, usePlayerTime } from '@/state/PlayerContext';
import { useSource } from '@/state/SourceContext';
import type { Track } from '@/types/media';
import { formatDuration, formatRemainingTime } from '@/utils/format';
import styles from './LcdDisplay.module.css';

function LcdScrubber({ track }: { track: Track }) {
    const { currentTime, duration } = usePlayerTime();
    const { seek } = usePlayerActions();
    const [showTotalDuration, setShowTotalDuration] = useState(false);

    const effectiveDuration = duration > 0 ? duration : track.durationSeconds;
    const scrubber = useWheelSlider({
        value: currentTime,
        min: 0,
        max: effectiveDuration,
        stepPer100Px: Math.max(1.5, Math.min(6, effectiveDuration * 0.025)),
        disabled: effectiveDuration <= 0,
        resetKey: `${track.sourceId}:${track.id}`,
        onCommit: seek,
    });
    const displayTime = scrubber.value;
    const progressRatio =
        effectiveDuration > 0 ? Math.min(1, Math.max(0, displayTime / effectiveDuration)) : 0;

    return (
        <div className={styles.scrubberRow}>
            <span className={styles.timeLabel}>{formatDuration(displayTime)}</span>

            <div ref={scrubber.wrapRef} className={styles.scrubberTrackWrap}>
                <div className={styles.scrubberTrack}>
                    <div
                        className={styles.scrubberFill}
                        style={{
                            transform: `scaleX(${progressRatio})`,
                        }}
                    />
                </div>
                <div
                    className={styles.scrubberThumbTrack}
                    style={{
                        transform: `translate3d(${progressRatio * 100}%, 0, 0)`,
                    }}
                >
                    <svg
                        className={styles.scrubberThumb}
                        viewBox="0 0 7 7"
                        width="7"
                        height="7"
                        aria-hidden="true"
                    >
                        <polygon points="3.5,0 7,3.5 3.5,7 0,3.5" fill="#ffffff" />
                    </svg>
                </div>
                <input
                    type="range"
                    className={styles.scrubberInput}
                    min={0}
                    max={effectiveDuration || 1}
                    step={0.1}
                    value={Math.min(displayTime, effectiveDuration || 1)}
                    {...scrubber.inputProps}
                    aria-label="Seek track position"
                />
            </div>

            <button
                type="button"
                className={styles.timeButton}
                onClick={() => setShowTotalDuration((prev) => !prev)}
                title="Toggle remaining / total time"
            >
                {showTotalDuration
                    ? formatDuration(effectiveDuration)
                    : formatRemainingTime(displayTime, effectiveDuration)}
            </button>
        </div>
    );
}

export function LcdDisplay() {
    const { currentTrack, error } = usePlayerState();
    const { activeSourceConfig } = useSource();

    if (!currentTrack) {
        return (
            <div className={styles.lcd} aria-label="Now Playing Display">
                <div className={styles.idleContent}>
                    <MusicNoteIcon className={styles.idleEmblem} />
                    <div className={styles.idleText}>
                        <span className={styles.idleBrand}>webTunes</span>
                        <span className={styles.idleSource}>{activeSourceConfig.name}</span>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className={styles.lcd} aria-label="Now Playing Display">
            <div className={styles.trackMeta}>
                <div className={styles.trackTitle} title={currentTrack.title}>
                    {currentTrack.title}
                </div>
                <div
                    className={styles.trackSubtitle}
                    title={`${currentTrack.artist} — ${currentTrack.album}`}
                >
                    {currentTrack.artist} &mdash; {currentTrack.album}
                </div>
            </div>

            {error ? (
                <div className={styles.errorText} role="alert">
                    {error}
                </div>
            ) : (
                <LcdScrubber track={currentTrack} />
            )}
        </div>
    );
}
