import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { TrackInfoProvider } from '@/components/info/TrackInfoProvider';
import { AppShell } from '@/components/layout/AppShell';
import { ContextMenuProvider } from '@/components/menu/ContextMenu';
import { AlbumDetailPage } from '@/pages/AlbumDetailPage';
import { AlbumsPage } from '@/pages/AlbumsPage';
import { ArtistsPage } from '@/pages/ArtistsPage';
import { DevicePage } from '@/pages/DevicePage';
import { GenresPage } from '@/pages/GenresPage';
import { PlaylistPage } from '@/pages/PlaylistPage';
import { SongsPage } from '@/pages/SongsPage';
import { SourcesPage } from '@/pages/SourcesPage';
import { DeviceProvider } from '@/state/DeviceContext';
import { PlayerProvider } from '@/state/PlayerContext';
import { SourceProvider } from '@/state/SourceContext';
import { ThemeProvider } from '@/state/ThemeContext';
import { ViewModeProvider } from '@/state/ViewModeContext';

export function App() {
    return (
        <ThemeProvider>
            <SourceProvider>
                <DeviceProvider>
                    <PlayerProvider>
                        <ContextMenuProvider>
                            <TrackInfoProvider>
                                <HashRouter>
                                    <ViewModeProvider>
                                        <AppShell>
                                            <Routes>
                                                <Route
                                                    path="/"
                                                    element={<Navigate to="/music/songs" replace />}
                                                />
                                                <Route
                                                    path="/music/songs"
                                                    element={<SongsPage />}
                                                />
                                                <Route
                                                    path="/music/albums"
                                                    element={<AlbumsPage />}
                                                />
                                                <Route
                                                    path="/music/albums/:albumId"
                                                    element={<AlbumDetailPage />}
                                                />
                                                <Route
                                                    path="/music/artists"
                                                    element={<ArtistsPage />}
                                                />
                                                <Route
                                                    path="/music/artists/:artistId"
                                                    element={<ArtistsPage />}
                                                />
                                                <Route
                                                    path="/music/genres"
                                                    element={<GenresPage />}
                                                />
                                                <Route
                                                    path="/music/genres/:genreName"
                                                    element={<GenresPage />}
                                                />
                                                <Route
                                                    path="/playlists/:playlistId"
                                                    element={<PlaylistPage />}
                                                />
                                                <Route
                                                    path="/devices/:deviceId/:tab?"
                                                    element={<DevicePage />}
                                                />
                                                <Route path="/sources" element={<SourcesPage />} />
                                                <Route
                                                    path="*"
                                                    element={<Navigate to="/music/songs" replace />}
                                                />
                                            </Routes>
                                        </AppShell>
                                    </ViewModeProvider>
                                </HashRouter>
                            </TrackInfoProvider>
                        </ContextMenuProvider>
                    </PlayerProvider>
                </DeviceProvider>
            </SourceProvider>
        </ThemeProvider>
    );
}
