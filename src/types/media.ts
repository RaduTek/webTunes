export interface Track {
    id: string;
    sourceId: string;
    title: string;
    artist: string;
    artistId: string;
    album: string;
    albumId: string;
    albumArtist: string;
    trackNumber: number;
    discNumber: number;
    durationSeconds: number;
    year: number | null;
    genre: string;
    playCount: number;
    bitrateKbps: number | null;
    fileSizeBytes: number | null;
    artworkUrl: string | null;
}

export interface Album {
    id: string;
    sourceId: string;
    title: string;
    artist: string;
    artistId: string;
    year: number | null;
    genre: string;
    trackCount: number;
    durationSeconds: number;
    artworkUrl: string | null;
}

export interface Artist {
    id: string;
    sourceId: string;
    name: string;
    albumCount: number;
    trackCount: number;
    artworkUrl: string | null;
}

export interface Genre {
    name: string;
    trackCount: number;
    albumCount: number;
}

export interface Playlist {
    id: string;
    sourceId: string;
    name: string;
    trackCount: number;
    durationSeconds: number;
    description: string;
}

export interface LibrarySummary {
    trackCount: number;
    totalDurationSeconds: number;
    totalSizeBytes: number;
}
