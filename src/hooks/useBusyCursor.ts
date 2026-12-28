import { useEffect } from 'react';

/*
 * The Mac OS X spinning beach ball. Browsers show only the first frame of an animated cursor
 * image, so the spin is made by swapping in one rotated still after another.
 */
/* The ball is 20px across; the rest of the image is room for its shadow. */
const SIZE = 28;
const CENTER_X = 14;
const CENTER_Y = 12;
const FRAME_COUNT = 18;
const FRAME_MS = 50;
const COLORS = ['#f0453a', '#f7941d', '#fbd914', '#5cbd3c', '#2e9be6', '#8b52c6'];

/** One sixth of the ball, curved so that the six of them swirl. */
const WEDGE = 'M0 0C2-4 6-6 10 0A10 10 0 0 1 5 8.66C5 3 3 1 0 0Z';

function stop(offset: number, color: string, opacity: number) {
    return `<stop offset="${offset}" stop-color="${color}" stop-opacity="${opacity}"/>`;
}

/* The Aqua finish, which stays put while the colors turn underneath it: light from above. */
const SHADING =
    `<defs>` +
    `<radialGradient id="shadow">` +
    stop(0.55, '#000', 0.55) +
    stop(1, '#000', 0) +
    `</radialGradient>` +
    // Darkens toward the edge, so that the disc reads as a sphere.
    `<radialGradient id="depth" cx="0.5" cy="0.45" r="0.55">` +
    stop(0.6, '#000', 0) +
    stop(0.85, '#001040', 0.2) +
    stop(1, '#001040', 0.55) +
    `</radialGradient>` +
    // Light passing through the gel and pooling at the bottom.
    `<radialGradient id="glow">` +
    stop(0, '#fff', 0.75) +
    stop(1, '#fff', 0) +
    `</radialGradient>` +
    // The hard-edged reflection across the top.
    `<linearGradient id="gloss" x1="0" y1="0" x2="0" y2="1">` +
    stop(0, '#fff', 0.95) +
    stop(1, '#fff', 0.15) +
    `</linearGradient>` +
    `</defs>`;

function frame(index: number) {
    const turn = (360 / FRAME_COUNT) * index;
    const wedges = COLORS.map(
        (color, i) => `<path d="${WEDGE}" fill="${color}" transform="rotate(${i * 60})"/>`,
    ).join('');
    const svg =
        `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" ` +
        `viewBox="${-CENTER_X} ${-CENTER_Y} ${SIZE} ${SIZE}">` +
        SHADING +
        `<circle cy="2.5" r="12.5" fill="url(#shadow)"/>` +
        `<g transform="rotate(${turn})">${wedges}</g>` +
        `<circle r="10" fill="url(#depth)"/>` +
        `<ellipse cy="5.8" rx="6.5" ry="3.8" fill="url(#glow)"/>` +
        `<ellipse cy="-4.9" rx="6.8" ry="4.5" fill="url(#gloss)"/>` +
        `<circle r="9.75" fill="none" stroke="#102050" stroke-opacity="0.45" stroke-width="0.5"/>` +
        `</svg>`;
    return `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${CENTER_X} ${CENTER_Y}, wait`;
}

const FRAMES = Array.from({ length: FRAME_COUNT }, (_, index) => frame(index));

/** How many components are loading right now; the ball spins while this is above zero. */
let busyCount = 0;
let stopSpinning: (() => void) | null = null;

function startSpinning() {
    // A stylesheet rather than a style on <body>, to win over buttons, links and resizers.
    const style = document.createElement('style');
    document.head.append(style);

    let index = 0;
    const draw = () => {
        style.textContent = `*, *::before, *::after { cursor: ${FRAMES[index]} !important; }`;
        index = (index + 1) % FRAME_COUNT;
    };
    draw();

    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const timer = still ? undefined : window.setInterval(draw, FRAME_MS);

    return () => {
        window.clearInterval(timer);
        style.remove();
    };
}

/** Shows the beach ball cursor over the whole window for as long as `busy` is true. */
export function useBusyCursor(busy: boolean) {
    useEffect(() => {
        if (!busy) {
            return;
        }
        busyCount += 1;
        stopSpinning ??= startSpinning();

        return () => {
            busyCount -= 1;
            if (busyCount === 0) {
                stopSpinning?.();
                stopSpinning = null;
            }
        };
    }, [busy]);
}
