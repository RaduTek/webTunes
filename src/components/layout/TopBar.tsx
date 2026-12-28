import type { ChangeEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArtistsIcon } from '@/components/icons/SidebarIcons';
import {
    NextIcon,
    PauseIcon,
    PlayIcon,
    PrevIcon,
    VolumeHighIcon,
    VolumeLowIcon,
    VolumeMuteIcon,
} from '@/components/icons/TransportIcons';
import { ClearIcon, GridViewIcon, ListViewIcon, SearchIcon } from '@/components/icons/ViewIcons';
import { useWheelSlider } from '@/hooks/useWheelSlider';
import { usePlayer } from '@/state/PlayerContext';
import { useSource } from '@/state/SourceContext';
import { LcdDisplay } from './LcdDisplay';
import styles from './TopBar.module.css';

export function TopBar() {
    const { state, currentTrack, togglePlayPause, playNext, playPrevious, setVolume, toggleMute } =
        usePlayer();
    const { searchQuery, setSearchQuery } = useSource();
    const location = useLocation();
    const navigate = useNavigate();

    const effectiveVolume = state.isMuted ? 0 : state.volume;
    const volumeWrapRef = useWheelSlider({
        value: effectiveVolume,
        min: 0,
        max: 1,
        stepPer100Px: 0.05,
        onChange: setVolume,
    });

    const handleVolumeChange = (event: ChangeEvent<HTMLInputElement>) => {
        setVolume(Number(event.target.value));
    };

    const isSongsActive = location.pathname.startsWith('/music/songs');
    const isAlbumsActive = location.pathname.startsWith('/music/albums');
    const isArtistsActive = location.pathname.startsWith('/music/artists');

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
                        title={state.isPlaying ? 'Pause' : 'Play'}
                        aria-label={state.isPlaying ? 'Pause' : 'Play'}
                    >
                        {state.isPlaying ? (
                            <PauseIcon />
                        ) : (
                            <PlayIcon className={styles.playGlyph} />
                        )}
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

                <div className={styles.volumeGroup}>
                    <button
                        type="button"
                        className={styles.volumeIconBtn}
                        onClick={toggleMute}
                        title={state.isMuted ? 'Unmute' : 'Mute'}
                        aria-label={state.isMuted ? 'Unmute' : 'Mute'}
                    >
                        {effectiveVolume === 0 ? <VolumeMuteIcon /> : <VolumeLowIcon />}
                    </button>

                    <div ref={volumeWrapRef} className={styles.volumeTrackWrap}>
                        <div className={styles.volumeTrack}>
                            <div
                                className={styles.volumeTrackFilled}
                                style={{
                                    width: `calc(${effectiveVolume} * (100% - 13px) + 6.5px)`,
                                }}
                            />
                        </div>
                        <div
                            className={styles.volumeKnob}
                            style={{
                                left: `calc(${effectiveVolume} * (100% - 13px))`,
                            }}
                        />
                        <input
                            type="range"
                            className={styles.volumeInput}
                            min={0}
                            max={1}
                            step={0.01}
                            value={effectiveVolume}
                            onChange={handleVolumeChange}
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
            </div>

            <LcdDisplay />

            <div className={styles.rightCluster}>
                <div className={styles.viewSwitcher} role="group" aria-label="View mode">
                    <button
                        type="button"
                        className={`${styles.segmentBtn} ${isSongsActive ? styles.segmentActive : ''}`}
                        onClick={() => navigate('/music/songs')}
                        title="Songs List View"
                        aria-label="Songs List View"
                    >
                        <ListViewIcon />
                    </button>
                    <button
                        type="button"
                        className={`${styles.segmentBtn} ${isAlbumsActive ? styles.segmentActive : ''}`}
                        onClick={() => navigate('/music/albums')}
                        title="Albums Grid View"
                        aria-label="Albums Grid View"
                    >
                        <GridViewIcon />
                    </button>
                    <button
                        type="button"
                        className={`${styles.segmentBtn} ${isArtistsActive ? styles.segmentActive : ''}`}
                        onClick={() => navigate('/music/artists')}
                        title="Artists View"
                        aria-label="Artists View"
                    >
                        <ArtistsIcon width="13" height="13" />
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
