import { useLocation } from 'react-router-dom';
import {
    NextIcon,
    PauseIcon,
    PlayIcon,
    PrevIcon,
    VolumeHighIcon,
    VolumeLowIcon,
    VolumeMuteIcon,
} from '@/components/icons/TransportIcons';
import {
    AlbumListViewIcon,
    ClearIcon,
    CoverFlowViewIcon,
    GridViewIcon,
    ListViewIcon,
    SearchIcon,
} from '@/components/icons/ViewIcons';
import { useWheelSlider } from '@/hooks/useWheelSlider';
import { usePlayerActions, usePlayerState, usePlayerVolume } from '@/state/PlayerContext';
import { useSource } from '@/state/SourceContext';
import { useViewMode } from '@/state/ViewModeContext';
import { LcdDisplay } from './LcdDisplay';
import styles from './TopBar.module.css';

function VolumeControl() {
    const { volume, isMuted } = usePlayerVolume();
    const { previewVolume, setVolume, toggleMute } = usePlayerActions();

    const playerVolume = isMuted ? 0 : volume;
    const volumeSlider = useWheelSlider({
        value: playerVolume,
        min: 0,
        max: 1,
        stepPer100Px: 0.05,
        resetKey: playerVolume,
        onPreview: previewVolume,
        onCommit: setVolume,
    });
    const effectiveVolume = volumeSlider.value;

    return (
        <div className={styles.volumeGroup}>
            <button
                type="button"
                className={styles.volumeIconBtn}
                onClick={toggleMute}
                title={isMuted ? 'Unmute' : 'Mute'}
                aria-label={isMuted ? 'Unmute' : 'Mute'}
            >
                {effectiveVolume === 0 ? <VolumeMuteIcon /> : <VolumeLowIcon />}
            </button>

            <div ref={volumeSlider.wrapRef} className={styles.volumeTrackWrap}>
                <div className={styles.volumeTrack}>
                    <div
                        className={styles.volumeTrackFilled}
                        style={{
                            transform: `scaleX(${effectiveVolume})`,
                        }}
                    />
                </div>
                <div
                    className={styles.volumeKnobTrack}
                    style={{
                        transform: `translate3d(${effectiveVolume * 100}%, 0, 0)`,
                    }}
                >
                    <div className={styles.volumeKnob} />
                </div>
                <input
                    type="range"
                    className={styles.volumeInput}
                    min={0}
                    max={1}
                    step={0.01}
                    value={effectiveVolume}
                    {...volumeSlider.inputProps}
                    aria-label="Volume"
                />
            </div>

            <button
                type="button"
                className={styles.volumeIconBtn}
                onClick={() => setVolume(1)}
                title="Max Volume"
                aria-label="Max Volume"
            >
                <VolumeHighIcon />
            </button>
        </div>
    );
}

export function TopBar() {
    const { currentTrack, isPlaying } = usePlayerState();
    const { togglePlayPause, playNext, playPrevious } = usePlayerActions();
    const { searchQuery, setSearchQuery } = useSource();
    const { viewMode, setViewMode } = useViewMode();
    const location = useLocation();

    const isAlbumsPage = location.pathname === '/music/albums';
    const isSourcesPage = location.pathname.startsWith('/sources');

    return (
        <header className={styles.topBar}>
            <div className={styles.leftCluster}>
                <div className={styles.transportGroup} role="group" aria-label="Playback controls">
                    <button
                        type="button"
                        className={styles.transportBtn}
                        onClick={playPrevious}
                        disabled={!currentTrack}
                        title="Previous Track"
                        aria-label="Previous Track"
                    >
                        <PrevIcon />
                    </button>

                    <button
                        type="button"
                        className={`${styles.transportBtn} ${styles.playBtn}`}
                        onClick={togglePlayPause}
                        disabled={!currentTrack}
                        title={isPlaying ? 'Pause' : 'Play'}
                        aria-label={isPlaying ? 'Pause' : 'Play'}
                    >
                        {isPlaying ? <PauseIcon /> : <PlayIcon className={styles.playGlyph} />}
                    </button>

                    <button
                        type="button"
                        className={styles.transportBtn}
                        onClick={playNext}
                        disabled={!currentTrack}
                        title="Next Track"
                        aria-label="Next Track"
                    >
                        <NextIcon />
                    </button>
                </div>

                <VolumeControl />
            </div>

            <LcdDisplay />

            <div className={styles.rightCluster}>
                <div className={styles.viewSwitcher} role="group" aria-label="View mode">
                    <button
                        type="button"
                        className={`${styles.segmentBtn} ${viewMode === 'list' ? styles.segmentActive : ''}`}
                        onClick={() => setViewMode('list')}
                        disabled={isSourcesPage}
                        title="List View"
                        aria-label="List View"
                        aria-pressed={viewMode === 'list'}
                    >
                        <ListViewIcon />
                    </button>
                    <button
                        type="button"
                        className={`${styles.segmentBtn} ${viewMode === 'grid' ? styles.segmentActive : ''}`}
                        onClick={() => setViewMode('grid')}
                        disabled={isSourcesPage}
                        title={isAlbumsPage ? 'Grid View' : 'Album List View'}
                        aria-label={isAlbumsPage ? 'Grid View' : 'Album List View'}
                        aria-pressed={viewMode === 'grid'}
                    >
                        {isAlbumsPage ? <GridViewIcon /> : <AlbumListViewIcon />}
                    </button>
                    <button
                        type="button"
                        className={`${styles.segmentBtn} ${viewMode === 'coverflow' ? styles.segmentActive : ''}`}
                        onClick={() => setViewMode('coverflow')}
                        disabled={isSourcesPage}
                        title="Cover Flow View"
                        aria-label="Cover Flow View"
                        aria-pressed={viewMode === 'coverflow'}
                    >
                        <CoverFlowViewIcon />
                    </button>
                </div>

                <div className={styles.searchBox}>
                    <SearchIcon className={styles.searchIcon} />
                    <input
                        type="search"
                        className={styles.searchInput}
                        placeholder="Search"
                        value={searchQuery}
                        onChange={(event) => setSearchQuery(event.target.value)}
                        aria-label="Search library"
                    />
                    {searchQuery && (
                        <button
                            type="button"
                            className={styles.clearBtn}
                            onClick={() => setSearchQuery('')}
                            aria-label="Clear search"
                        >
                            <ClearIcon />
                        </button>
                    )}
                </div>
            </div>
        </header>
    );
}
