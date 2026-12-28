import { useState, type ChangeEvent } from 'react';
import { MusicNoteIcon } from '@/components/icons/SidebarIcons';
import { useWheelSlider } from '@/hooks/useWheelSlider';
import { usePlayer } from '@/state/PlayerContext';
import { useSource } from '@/state/SourceContext';
import { formatDuration, formatRemainingTime } from '@/utils/format';
import styles from './LcdDisplay.module.css';

export function LcdDisplay() {
    const { state, currentTrack, seek } = usePlayer();
    const { activeSourceConfig } = useSource();
    const [showTotalDuration, setShowTotalDuration] = useState(false);

    const effectiveDuration =
        state.duration > 0 ? state.duration : (currentTrack?.durationSeconds ?? 0);
    const progressRatio =
        effectiveDuration > 0 ? Math.min(1, Math.max(0, state.currentTime / effectiveDuration)) : 0;

    const scrubberWrapRef = useWheelSlider({
        value: state.currentTime,
        min: 0,
        max: effectiveDuration,
        stepPer100Px: Math.max(1.5, Math.min(6, effectiveDuration * 0.025)),
        disabled: !currentTrack || effectiveDuration <= 0,
        onChange: seek,
    });

    const handleScrub = (event: ChangeEvent<HTMLInputElement>) => {
        seek(Number(event.target.value));
    };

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

            {state.error ? (
                <div className={styles.errorText} role="alert">
                    {state.error}
                </div>
            ) : (
                <div className={styles.scrubberRow}>
                    <span className={styles.timeLabel}>{formatDuration(state.currentTime)}</span>

                    <div ref={scrubberWrapRef} className={styles.scrubberTrackWrap}>
                        <div className={styles.scrubberTrack}>
                            <div
                                className={styles.scrubberFill}
                                style={{
                                    width: `calc(${progressRatio} * (100% - 7px) + 3.5px)`,
                                }}
                            />
                        </div>
                        <svg
                            className={styles.scrubberThumb}
                            style={{
                                left: `calc(${progressRatio} * (100% - 7px))`,
                            }}
                            viewBox="0 0 7 7"
                            width="7"
                            height="7"
                            aria-hidden="true"
                        >
                            <polygon points="3.5,0 7,3.5 3.5,7 0,3.5" fill="#ffffff" />
                        </svg>
                        <input
                            type="range"
                            className={styles.scrubberInput}
                            min={0}
                            max={effectiveDuration || 1}
                            step={0.1}
                            value={Math.min(state.currentTime, effectiveDuration || 1)}
                            onChange={handleScrub}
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
                            : formatRemainingTime(state.currentTime, effectiveDuration)}
                    </button>
                </div>
            )}
        </div>
    );
}
