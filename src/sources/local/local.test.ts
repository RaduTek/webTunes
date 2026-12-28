// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { createDemoWavBuffer } from '@/sources/demo/demoAudio';
import { buildCatalog } from './localCatalog';
import { scanFolder } from './localScanner';

function file(name: string, content: BlobPart = createDemoWavBuffer(name, 2)) {
    return { kind: 'file', name, getFile: async () => new File([content], name) };
}

function folder(name: string, entries: unknown[]): FileSystemDirectoryHandle {
    return {
        kind: 'directory',
        name,
        async *values() {
            yield* entries;
        },
    } as unknown as FileSystemDirectoryHandle;
}

describe('local files', () => {
    it('scans nested folders, leaving out what it cannot use', async () => {
        const music = folder('Music', [
            folder('Album', [file('One.wav'), file('._One.wav'), file('cover.jpg')]),
            file('Two.wav'),
            file('Old.wma'),
            file('Broken.flac', 'not audio'),
            folder('Lists', [
                file(
                    'Mix.m3u8',
                    '\uFEFF#EXTM3U\r\n#EXTINF:2,x\r\n..\\Two.wav\r\n/home/me/Music/Album/One.wav\r\n' +
                        '../Two.wav\r\nMissing.mp3\r\nhttp://example.com/a.mp3\r\n',
                ),
                // Latin-1, as old Windows players wrote it
                file(
                    'Old.m3u',
                    new Uint8Array(
                        [...'#PLAYLIST:Caf\xe9\nfile:///x/two.WAV'].map((c) => c.charCodeAt(0)),
                    ),
                ),
                file('Nothing.m3u', 'Missing.mp3'),
            ]),
        ]);

        const { tracks, playlists, skipped } = await scanFolder(music, {
            sourceId: 'local-1',
            canPlay: () => true,
        });

        expect(tracks.map((track) => track.path).sort()).toEqual(['Album/One.wav', 'Two.wav']);
        expect(tracks[0].durationSeconds).toBeCloseTo(2, 0);
        expect(skipped).toBe(2);

        const path = (id: string) => tracks.find((track) => track.id === id)?.path;
        expect(playlists.map(({ name, trackIds }) => [name, trackIds.map(path)])).toEqual([
            ['Café', ['Two.wav']],
            ['Mix', ['Two.wav', 'Album/One.wav']],
        ]);

        const catalog = buildCatalog(tracks, new Map());
        expect(catalog.tracks.map((track) => track.title)).toEqual(['One', 'Two']);
        expect(catalog.albums).toMatchObject([{ title: 'Unknown Album', trackCount: 2 }]);
        expect(catalog.artists).toMatchObject([{ name: 'Unknown Artist', albumCount: 1 }]);
    });
});
