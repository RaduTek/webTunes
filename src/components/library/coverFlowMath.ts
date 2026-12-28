export const COVERFLOW_ANGLE = 62; // Side cover Y-axis rotation in degrees
export const COVERFLOW_SIDE_GAP = 0.68; // Distance from center to first side cover (in cover sizes)
export const COVERFLOW_SPACING = 0.27; // Spacing between adjacent side covers (in cover sizes)
export const COVERFLOW_DEPTH = 0.45; // Z-axis recess of side covers (in cover sizes)
export const COVERFLOW_EASE_TIME = 110; // Exponential smoothing time constant in ms
export const COVERFLOW_FLIP_TIME = 500; // Duration of 180-deg center cover flip in ms
export const COVERFLOW_DRAG_THRESHOLD = 5; // Minimum px movement before a pointer drag begins
export const COVERFLOW_FLICK_TIME = 120; // Inertia multiplier in ms for flick gestures
export const COVERFLOW_FLICK_LIMIT = 5; // Maximum extra covers traveled from a flick

export function clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, value));
}

export interface CoverPlacement {
    x: number;
    translateZ: number;
    rotateY: number;
    brightness: number;
    transform: string;
}

export function computeEdgeDistance(stageWidth: number, coverSize: number): number {
    if (stageWidth <= 0 || coverSize <= 0) {
        return 5;
    }
    return Math.max(2, (stageWidth / 2 / coverSize - COVERFLOW_SIDE_GAP) / COVERFLOW_SPACING + 1);
}

export function computeCoverPlacement(
    offset: number,
    coverSize: number,
    edgeDistance = 6,
): CoverPlacement {
    const side = clamp(offset, -1, 1);
    const distance = Math.abs(side);
    const absOffset = Math.abs(offset);
    const x = (side * COVERFLOW_SIDE_GAP + (offset - side) * COVERFLOW_SPACING) * coverSize;
    const translateZ = distance === 0 ? 0 : -distance * COVERFLOW_DEPTH * coverSize;
    const rotateY = side === 0 ? 0 : -side * COVERFLOW_ANGLE;
    const edgeProgress = clamp(absOffset / Math.max(1, edgeDistance), 0, 1);
    const brightness = Number((1 - 0.94 * Math.pow(edgeProgress, 0.85)).toFixed(3));
    const perspective = Math.max(1, coverSize * 3);

    const transform =
        `translateX(${x.toFixed(2)}px) ` +
        `perspective(${perspective.toFixed(1)}px) ` +
        `translateZ(${translateZ.toFixed(2)}px) ` +
        `rotateY(${rotateY.toFixed(2)}deg)`;

    return { x, translateZ, rotateY, brightness, transform };
}

/**
 * Eased state of a cover turning around by `progress` (0 = front, 1 = back). Which face is seen
 * depends on the cover's own rotation too, since it can slide aside while still turning.
 */
export function computeCoverFlip(
    coverRotateY: number,
    progress: number,
): { ease: number; angle: number; showBack: boolean } {
    const ease = progress * progress * (3 - 2 * progress);
    const angle = ease * 180;
    const showBack = Math.cos(((coverRotateY + angle) * Math.PI) / 180) < 0;
    return { ease, angle, showBack };
}

export function computeCoverZIndex(index: number, centerIndex: number, totalCount: number): number {
    const last = Math.max(0, totalCount - 1);
    return index <= centerIndex ? last + 2 + index : last - index + 1;
}

export function computeVisibleReach(stageWidth: number, coverSize: number): number {
    if (stageWidth <= 0 || coverSize <= 0) {
        return 3;
    }
    return Math.ceil(stageWidth / 2 / (coverSize * COVERFLOW_SPACING)) + 2;
}

export function computeThumbWidth(trackWidth: number, itemCount: number): number {
    if (trackWidth <= 0) {
        return 44;
    }
    const available = Math.max(0, trackWidth - 4);
    if (itemCount <= 1) {
        return available;
    }
    return clamp(Math.round((available * 9) / (itemCount + 8)), 44, available);
}

export function computeThumbOffset(
    position: number,
    lastIndex: number,
    thumbRange: number,
): number {
    if (lastIndex <= 0 || thumbRange <= 0) {
        return 0;
    }
    return Math.round(clamp(position / lastIndex, 0, 1) * thumbRange);
}

export function stepEase(
    current: number,
    target: number,
    elapsedMs: number,
    reducedMotion: boolean,
): number {
    if (reducedMotion) {
        return target;
    }
    const next = current + (target - current) * (1 - Math.exp(-elapsedMs / COVERFLOW_EASE_TIME));
    return Math.abs(target - next) < 0.002 ? target : next;
}
