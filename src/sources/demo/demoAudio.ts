/**
 * Pure-TypeScript procedural WAV generator for the built-in Demo Library.
 * Produces short, pleasant polyphonic chord loops as in-memory Blob URLs so
 * the audio player, scrubber, volume, and queue work offline with zero network calls.
 */

export const DEMO_SAMPLE_RATE = 22050;
const audioUrlCache = new Map<string, string>();

const CHORD_PROGRESSIONS: number[][][] = [
    [
        [261.63, 329.63, 392.0],
        [220.0, 261.63, 329.63],
        [174.61, 220.0, 261.63],
        [196.0, 246.94, 293.66],
    ],
    [
        [293.66, 369.99, 440.0],
        [246.94, 293.66, 369.99],
        [196.0, 246.94, 293.66],
        [220.0, 277.18, 329.63],
    ],
    [
        [246.94, 311.13, 369.99],
        [207.65, 246.94, 311.13],
        [164.81, 207.65, 246.94],
        [185.0, 220.0, 277.18],
    ],
    [
        [220.0, 261.63, 329.63, 392.0],
        [174.61, 220.0, 261.63, 329.63],
        [196.0, 246.94, 293.66, 349.23],
        [261.63, 329.63, 392.0, 493.88],
    ],
];

function hashString(input: string): number {
    let hash = 0;
    for (let i = 0; i < input.length; i += 1) {
        hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
    }
    return hash;
}

function writeAscii(view: DataView, offset: number, value: string): void {
    for (let i = 0; i < value.length; i += 1) {
        view.setUint8(offset + i, value.charCodeAt(i));
    }
}

export function createDemoWavBuffer(trackId: string, durationSeconds = 12): ArrayBuffer {
    const totalSamples = Math.floor(DEMO_SAMPLE_RATE * durationSeconds);
    const dataByteLength = totalSamples * 2;
    const buffer = new ArrayBuffer(44 + dataByteLength);
    const view = new DataView(buffer);

    writeAscii(view, 0, 'RIFF');
    view.setUint32(4, 36 + dataByteLength, true);
    writeAscii(view, 8, 'WAVE');
    writeAscii(view, 12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, DEMO_SAMPLE_RATE, true);
    view.setUint32(28, DEMO_SAMPLE_RATE * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeAscii(view, 36, 'data');
    view.setUint32(40, dataByteLength, true);

    const seed = hashString(trackId);
    const progression = CHORD_PROGRESSIONS[seed % CHORD_PROGRESSIONS.length];
    const transpose = 0.88 + (seed % 7) * 0.045;
    const chordDuration = durationSeconds / progression.length;

    for (let i = 0; i < totalSamples; i += 1) {
        const t = i / DEMO_SAMPLE_RATE;
        const chordIndex = Math.min(progression.length - 1, Math.floor(t / chordDuration));
        const localT = t - chordIndex * chordDuration;
        const chord = progression[chordIndex];

        const attack = Math.min(1, localT / 0.14);
        const release = Math.min(1, Math.max(0, (chordDuration - localT) / 0.25));
        const envelope = attack * release;

        let sample = 0;
        for (let n = 0; n < chord.length; n += 1) {
            const freq = chord[n] * transpose;
            sample += Math.sin(2 * Math.PI * freq * t) * 0.55;
            sample += Math.sin(2 * Math.PI * freq * 2 * t) * 0.12;
        }

        // Gentle bass pulse
        const bassFreq = (chord[0] * transpose) / 2;
        sample += Math.sin(2 * Math.PI * bassFreq * t) * 0.35;

        const fadeOut = Math.min(1, Math.max(0, (durationSeconds - t) / 0.4));
        const normalized = Math.max(
            -1,
            Math.min(1, (sample / chord.length) * envelope * fadeOut * 0.42),
        );
        view.setInt16(44 + i * 2, Math.round(normalized * 32767), true);
    }

    return buffer;
}

export function getDemoTrackAudioUrl(trackId: string, durationSeconds = 12): string {
    const cached = audioUrlCache.get(trackId);
    if (cached) {
        return cached;
    }

    const wavBuffer = createDemoWavBuffer(trackId, durationSeconds);
    const blob = new Blob([wavBuffer], { type: 'audio/wav' });
    const url = URL.createObjectURL(blob);
    audioUrlCache.set(trackId, url);
    return url;
}
