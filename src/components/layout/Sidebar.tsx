import type { KeyboardEvent } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import addGlyph from '@/assets/sidebar/add.svg';
import albumsGlyph from '@/assets/sidebar/albums.svg';
import artistsGlyph from '@/assets/sidebar/artists.svg';
import genresGlyph from '@/assets/sidebar/genres.svg';
import ipodGlyph from '@/assets/sidebar/ipod.svg';
import musicGlyph from '@/assets/sidebar/music.svg';
import playlistGlyph from '@/assets/sidebar/playlist.svg';
import serverGlyph from '@/assets/sidebar/server.svg';
import { SidebarIcon } from '@/components/icons/SidebarIcon';
import { useCollapsiblePane } from '@/hooks/useCollapsiblePane';
import { useDevice } from '@/state/DeviceContext';
import { useSource } from '@/state/SourceContext';
import { focusItem, getPageSize, navigateList } from '@/utils/listNavigation';
import { NowPlayingArtwork } from './NowPlayingArtwork';
import styles from './Sidebar.module.css';

interface SidebarProps {
    width: number;
    showArtwork: boolean;
    isResizing?: boolean;
}

export function Sidebar({ width, showArtwork, isResizing = false }: SidebarProps) {
    const { sources, activeSourceId, playlists, selectSource, getSourceUnavailableReason } =
        useSource();
    const { device } = useDevice();
    const navigate = useNavigate();
    const artworkPane = useCollapsiblePane(showArtwork, { propertyName: 'height' });

    const handleSourceClick = (sourceId: string) => {
        if (getSourceUnavailableReason(sourceId) !== null) {
            return;
        }
        selectSource(sourceId);
        navigate('/music/songs');
    };

    const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        const scroller = event.currentTarget;
        const items = Array.from(
            scroller.querySelectorAll<HTMLElement>('a, button:not(:disabled)'),
        );
        const index = items.indexOf(event.target as HTMLElement);
        if (index === -1) {
            return;
        }
        const next = navigateList(event, index, items.length, {
            pageSize: getPageSize(scroller, items[index]),
        });
        if (next === null || next === index) {
            return;
        }
        focusItem(scroller, items[next]);
        // Views open as they are reached; switching source waits for Enter
        if (items[next] instanceof HTMLAnchorElement) {
            items[next].click();
        }
    };

    return (
        <aside className={styles.sidebar} style={{ width }} aria-label="Library navigation">
            <div className={styles.scroller} onKeyDown={handleKeyDown}>
                <section className={styles.section}>
                    <h2 className={styles.sectionHeader}>LIBRARY</h2>
                    <ul className={styles.navList}>
                        <li>
                            <NavLink
                                to="/music/songs"
                                className={({ isActive }) =>
                                    `${styles.navItem} ${isActive ? styles.active : ''}`
                                }
                            >
                                <SidebarIcon glyph={musicGlyph} />
                                <span className={styles.label}>Music</span>
                            </NavLink>
                        </li>
                        <li>
                            <NavLink
                                to="/music/albums"
                                className={({ isActive }) =>
                                    `${styles.navItem} ${isActive ? styles.active : ''}`
                                }
                            >
                                <SidebarIcon glyph={albumsGlyph} />
                                <span className={styles.label}>Albums</span>
                            </NavLink>
                        </li>
                        <li>
                            <NavLink
                                to="/music/artists"
                                className={({ isActive }) =>
                                    `${styles.navItem} ${isActive ? styles.active : ''}`
                                }
                            >
                                <SidebarIcon glyph={artistsGlyph} />
                                <span className={styles.label}>Artists</span>
                            </NavLink>
                        </li>
                        <li>
                            <NavLink
                                to="/music/genres"
                                className={({ isActive }) =>
                                    `${styles.navItem} ${isActive ? styles.active : ''}`
                                }
                            >
                                <SidebarIcon glyph={genresGlyph} />
                                <span className={styles.label}>Genres</span>
                            </NavLink>
                        </li>
                    </ul>
                </section>

                <section className={styles.section}>
                    <h2 className={styles.sectionHeader}>SOURCES</h2>
                    <ul className={styles.navList}>
                        {sources.map((source) => {
                            const isSelected = source.id === activeSourceId;
                            const unavailableReason = getSourceUnavailableReason(source.id);
                            const isUnavailable = unavailableReason !== null;
                            const defaultTitle =
                                source.serverUrl ||
                                (source.type === 'local'
                                    ? 'Folder on this computer'
                                    : 'Built-in offline demo catalog');
                            return (
                                <li key={source.id}>
                                    <button
                                        type="button"
                                        className={`${styles.navItem} ${styles.sourceBtn} ${isUnavailable ? styles.unavailable : ''}`}
                                        disabled={isUnavailable}
                                        onClick={() => handleSourceClick(source.id)}
                                        title={
                                            isUnavailable
                                                ? `${source.name} — Unavailable (${unavailableReason})`
                                                : defaultTitle
                                        }
                                    >
                                        <SidebarIcon glyph={serverGlyph} />
                                        <span className={styles.label}>{source.name}</span>
                                        {isUnavailable ? (
                                            <span className={styles.unavailableTag}>
                                                Unavailable
                                            </span>
                                        ) : (
                                            isSelected && (
                                                <span
                                                    className={styles.activeDot}
                                                    title="Active source"
                                                />
                                            )
                                        )}
                                    </button>
                                </li>
                            );
                        })}
                        <li>
                            <NavLink
                                to="/sources"
                                className={({ isActive }) =>
                                    `${styles.navItem} ${isActive ? styles.active : ''}`
                                }
                            >
                                <SidebarIcon glyph={addGlyph} />
                                <span className={styles.label}>Manage Sources...</span>
                            </NavLink>
                        </li>
                    </ul>
                </section>

                <section className={styles.section}>
                    <h2 className={styles.sectionHeader}>DEVICES</h2>
                    <ul className={styles.navList}>
                        <li>
                            <NavLink
                                to={`/devices/${encodeURIComponent(device.id)}`}
                                className={({ isActive }) =>
                                    `${styles.navItem} ${isActive ? styles.active : ''}`
                                }
                            >
                                <SidebarIcon glyph={ipodGlyph} />
                                <span className={styles.label}>{device.name}</span>
                            </NavLink>
                        </li>
                    </ul>
                </section>

                <section className={styles.section}>
                    <h2 className={styles.sectionHeader}>PLAYLISTS</h2>
                    {playlists.length === 0 ? (
                        <p className={styles.emptyHint}>No playlists</p>
                    ) : (
                        <ul className={styles.navList}>
                            {playlists.map((playlist) => (
                                <li key={playlist.id}>
                                    <NavLink
                                        to={`/playlists/${encodeURIComponent(playlist.id)}`}
                                        className={({ isActive }) =>
                                            `${styles.navItem} ${isActive ? styles.active : ''}`
                                        }
                                    >
                                        <SidebarIcon glyph={playlistGlyph} />
                                        <span className={styles.label}>{playlist.name}</span>
                                    </NavLink>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            </div>
            {artworkPane.mounted && (
                <div
                    className={`${styles.artworkPane} ${isResizing ? styles.noTransition : ''}`}
                    style={{ height: artworkPane.expanded ? width : 0 }}
                    aria-hidden={!artworkPane.expanded}
                    inert={!artworkPane.expanded}
                    onTransitionEnd={artworkPane.onTransitionEnd}
                >
                    <NowPlayingArtwork />
                </div>
            )}
        </aside>
    );
}
