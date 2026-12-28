import { useNavigate } from 'react-router-dom';
import addGlyph from '@/assets/glyphs/add.svg';
import artworkHideGlyph from '@/assets/glyphs/artwork-hide.svg';
import artworkShowGlyph from '@/assets/glyphs/artwork-show.svg';
import queueHideGlyph from '@/assets/glyphs/queue-hide.svg';
import queueShowGlyph from '@/assets/glyphs/queue-show.svg';
import repeatOneGlyph from '@/assets/glyphs/repeat-one.svg';
import repeatGlyph from '@/assets/glyphs/repeat.svg';
import shuffleGlyph from '@/assets/glyphs/shuffle.svg';
import { usePlayer } from '@/state/PlayerContext';
import { useSource } from '@/state/SourceContext';
import { formatLibrarySummary } from '@/utils/format';
import { GlyphButton } from './GlyphButton';
import styles from './StatusBar.module.css';

interface StatusBarProps {
    showArtwork: boolean;
    onToggleArtwork: () => void;
    showQueue: boolean;
    onToggleQueue: () => void;
}

export function StatusBar({
    showArtwork,
    onToggleArtwork,
    showQueue,
    onToggleQueue,
}: StatusBarProps) {
    const { state, toggleShuffle, cycleRepeat } = usePlayer();
    const { statusSummary, activeSourceConfig } = useSource();
    const navigate = useNavigate();

    const repeatTitle =
        state.repeat === 'off'
            ? 'Repeat: Off'
            : state.repeat === 'all'
              ? 'Repeat: All'
              : 'Repeat: One';

    return (
        <footer className={styles.statusBar}>
            <div className={styles.leftControls}>
                <GlyphButton
                    glyph={addGlyph}
                    title="New Playlist (not implemented yet)"
                    aria-label="New Playlist"
                />
                <GlyphButton
                    glyph={shuffleGlyph}
                    selected={state.shuffle}
                    onClick={toggleShuffle}
                    title={state.shuffle ? 'Shuffle: On' : 'Shuffle: Off'}
                    aria-label="Toggle Shuffle"
                    aria-pressed={state.shuffle}
                />
                <GlyphButton
                    glyph={state.repeat === 'one' ? repeatOneGlyph : repeatGlyph}
                    width={30}
                    selected={state.repeat !== 'off'}
                    onClick={cycleRepeat}
                    title={repeatTitle}
                    aria-label={repeatTitle}
                    aria-pressed={state.repeat !== 'off'}
                />
                <GlyphButton
                    glyph={showArtwork ? artworkHideGlyph : artworkShowGlyph}
                    onClick={onToggleArtwork}
                    title={showArtwork ? 'Hide Artwork' : 'Show Artwork'}
                    aria-label="Toggle Artwork"
                    aria-pressed={showArtwork}
                />
            </div>

            <div className={styles.centerTotals}>{formatLibrarySummary(statusSummary)}</div>

            <div className={styles.rightStatus}>
                <button
                    type="button"
                    className={styles.sourcePill}
                    onClick={() => navigate('/sources')}
                    title="Switch or configure media sources"
                >
                    {activeSourceConfig.name}
                </button>
                <GlyphButton
                    glyph={showQueue ? queueHideGlyph : queueShowGlyph}
                    onClick={onToggleQueue}
                    title={showQueue ? 'Hide Queue' : 'Show Queue'}
                    aria-label="Toggle Queue"
                    aria-pressed={showQueue}
                />
            </div>
        </footer>
    );
}
