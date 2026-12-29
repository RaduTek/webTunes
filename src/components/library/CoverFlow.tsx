import {
    type MouseEvent as ReactMouseEvent,
    useCallback,
    useEffect,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
    type KeyboardEvent,
    type PointerEvent as ReactPointerEvent,
} from 'react';
import type { Album, Track } from '@/types/media';
import { useContextMenu } from '@/components/menu/ContextMenu';
import { useAlbumMenuItems } from '@/components/menu/useAlbumMenuItems';
import { useTrackMenuItems } from '@/components/menu/useTrackMenuItems';
import { formatDuration } from '@/utils/format';
import { focusItem, getPageSize, navigateList } from '@/utils/listNavigation';
import { queueDragSource } from '@/utils/queueDrag';
import {
    COVERFLOW_DRAG_THRESHOLD,
    COVERFLOW_FLICK_LIMIT,
    COVERFLOW_FLICK_TIME,
    COVERFLOW_FLIP_TIME,
    clamp,
    computeCoverFlip,
    computeCoverPlacement,
    computeCoverZIndex,
    computeEdgeDistance,
    computeThumbOffset,
    computeThumbWidth,
    computeVisibleReach,
    stepEase,
} from './coverFlowMath';
import styles from './CoverFlow.module.css';

export interface CoverFlowProps {
    albums: Album[];
    activeAlbumId?: string | null;
    externalSelectSeq?: number;
    tracksByAlbumId: Map<string, Track[]>;
    playingTrackId?: string | null;
    onActiveAlbumChange?: (album: Album) => void;
    onPlayAlbum?: (album: Album) => void;
    onPlayTrack?: (track: Track, albumTracks: Track[]) => void;
    onOpenAlbum?: (album: Album) => void;
}

interface StageMetrics {
    stageWidth: number;
    stageHeight: number;
    coverSize: number;
    itemTop: number;
    trackWidth: number;
    thumbWidth: number;
    thumbRange: number;
}

function getMonogram(title: string): string {
    const words = title.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) {
        return '?';
    }
    if (words.length === 1) {
        return words[0].slice(0, 2).toUpperCase();
    }
    return (words[0][0] + words[1][0]).toUpperCase();
}

export function CoverFlow({
    albums,
    activeAlbumId,
    externalSelectSeq = 0,
    tracksByAlbumId,
    playingTrackId,
    onActiveAlbumChange,
    onPlayAlbum,
    onPlayTrack,
    onOpenAlbum,
}: CoverFlowProps) {
    const openContextMenu = useContextMenu();
    const trackMenuItems = useTrackMenuItems();
    const albumMenuItems = useAlbumMenuItems();
    const openAlbumMenu = (event: ReactMouseEvent, album: Album) =>
        openContextMenu(event, albumMenuItems(album.id, tracksByAlbumId.get(album.id)));
    const rootRef = useRef<HTMLDivElement | null>(null);
    const stageRef = useRef<HTMLDivElement | null>(null);
    const trackRef = useRef<HTMLDivElement | null>(null);
    const thumbRef = useRef<HTMLDivElement | null>(null);
    const cardRef = useRef<HTMLDivElement | null>(null);
    const cardShadeRef = useRef<HTMLDivElement | null>(null);
    const captionRef = useRef<HTMLDivElement | null>(null);

    const itemNodesRef = useRef<Map<number, HTMLDivElement>>(new Map());
    const itemShadeNodesRef = useRef<Map<number, HTMLDivElement>>(new Map());

    const [activeIndex, setActiveIndex] = useState(0);
    const [windowRange, setWindowRange] = useState<{ start: number; end: number }>({
        start: 0,
        end: Math.min(albums.length - 1, 14),
    });
    const [flippedIndex, setFlippedIndex] = useState<number | null>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [failedImages, setFailedImages] = useState<Set<string>>(() => new Set());

    const [metrics, setMetrics] = useState<StageMetrics>({
        stageWidth: 800,
        stageHeight: 300,
        coverSize: 180,
        itemTop: 28,
        trackWidth: 480,
        thumbWidth: 80,
        thumbRange: 400,
    });

    const lastIndex = Math.max(0, albums.length - 1);

    // Mutable animation state (updated in rAF without React re-renders)
    const animRef = useRef({
        position: 0,
        target: 0,
        flip: 0,
        flipTarget: 0,
        flipped: -1,
        rafId: 0,
        lastFrameTime: 0,
        lastCaptionIndex: 0,
        lastWindowCenter: 0,
        pendingNotify: false,
    });

    const lastSyncedAlbumIdRef = useRef<string | null>(activeAlbumId ?? null);
    const wheelSnapTimerRef = useRef<number | null>(null);
    const dragRef = useRef<{
        pointerId: number;
        startX: number;
        startTarget: number;
        moved: boolean;
        moves: Array<{ x: number; time: number }>;
    } | null>(null);
    const thumbDragRef = useRef<{
        pointerId: number;
        grabOffset: number;
        trackLeft: number;
    } | null>(null);

    const flushSettledSelection = useCallback(() => {
        const anim = animRef.current;
        if (
            !anim.pendingNotify ||
            dragRef.current !== null ||
            thumbDragRef.current !== null ||
            wheelSnapTimerRef.current !== null
        ) {
            return;
        }
        anim.pendingNotify = false;
        const list = albumsRef.current;
        if (list.length === 0) {
            return;
        }
        const idx = clamp(Math.round(anim.position), 0, list.length - 1);
        const album = list[idx];
        if (album && album.id !== lastSyncedAlbumIdRef.current) {
            lastSyncedAlbumIdRef.current = album.id;
            onActiveAlbumChangeRef.current?.(album);
        }
    }, []);

    const metricsRef = useRef(metrics);
    metricsRef.current = metrics;

    const albumsRef = useRef(albums);
    albumsRef.current = albums;

    const onActiveAlbumChangeRef = useRef(onActiveAlbumChange);
    onActiveAlbumChangeRef.current = onActiveAlbumChange;

    const reducedMotionRef = useRef(false);
    useEffect(() => {
        const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
        if (!mq) {
            return;
        }
        reducedMotionRef.current = mq.matches;
        const onChange = (event: MediaQueryListEvent) => {
            reducedMotionRef.current = event.matches;
        };
        mq.addEventListener('change', onChange);
        return () => mq.removeEventListener('change', onChange);
    }, []);

    const cardBox = useMemo(() => {
        const side = Math.round(
            Math.min(
                Math.max(180, metrics.stageWidth - 28),
                Math.max(180, metrics.stageHeight - 20),
                metrics.coverSize * 1.4,
            ),
        );
        const top = Math.max(8, Math.round((metrics.stageHeight - side) / 2));
        const fontSize = Math.min(side / 20, 15 * Math.max(0.85, metrics.coverSize / 220));
        return { width: side, height: side, top, fontSize };
    }, [metrics.stageWidth, metrics.stageHeight, metrics.coverSize]);

    const cardBoxRef = useRef(cardBox);
    cardBoxRef.current = cardBox;

    // Apply current animation state directly to DOM nodes
    const renderDom = useCallback(() => {
        const anim = animRef.current;
        const m = metricsRef.current;
        const list = albumsRef.current;
        const total = list.length;
        const last = Math.max(0, total - 1);
        const centerIndex = clamp(Math.round(anim.position), 0, last);

        const edgeDistance = computeEdgeDistance(m.stageWidth, m.coverSize);

        // Turns either face of the flipping cover while it grows into the size of the card
        const box = cardBoxRef.current;
        const cardY = box.top + box.height / 2 - m.itemTop - m.coverSize / 2;
        const turn = (
            base: string,
            ease: number,
            deg: number,
            ownW: number,
            ownH: number,
            ownY: number,
        ) => {
            const width = m.coverSize + (box.width - m.coverSize) * ease;
            const height = m.coverSize + (box.height - m.coverSize) * ease;
            return (
                `${base} translateY(${(cardY * ease).toFixed(2)}px) rotateY(${deg.toFixed(2)}deg) ` +
                `scale(${(width / ownW).toFixed(4)}, ${(height / ownH).toFixed(4)}) ` +
                `translateY(${(-ownY).toFixed(2)}px)`
            );
        };

        // Update mounted cover transforms and brightness
        itemNodesRef.current.forEach((node, index) => {
            const offset = index - anim.position;
            const placement = computeCoverPlacement(offset, m.coverSize, edgeDistance);
            const zIndex = computeCoverZIndex(index, centerIndex, total);
            const isFlipping = index === anim.flipped;
            const flip = isFlipping ? computeCoverFlip(placement.rotateY, anim.flip) : null;

            node.style.visibility = flip?.showBack ? 'hidden' : '';
            node.style.zIndex = String(zIndex);
            node.style.transform = flip
                ? turn(placement.transform, flip.ease, flip.angle, m.coverSize, m.coverSize, 0)
                : placement.transform;
            const shade = itemShadeNodesRef.current.get(index);
            if (shade) {
                shade.style.opacity =
                    placement.brightness < 0.999 ? (1 - placement.brightness).toFixed(3) : '0';
            }
        });

        // The card is updated separately, as its cover may already be scrolled out of the window
        const cardNode = cardRef.current;
        if (cardNode) {
            const index = anim.flipped;
            const placement = computeCoverPlacement(
                index - anim.position,
                m.coverSize,
                edgeDistance,
            );
            const flip = computeCoverFlip(placement.rotateY, anim.flip);
            // Hidden rather than transparent, so the unseen face can't swallow clicks
            cardNode.style.visibility = index !== -1 && flip.showBack ? '' : 'hidden';
            cardNode.style.transform =
                anim.flip === 1 && anim.position === index
                    ? 'none'
                    : turn(
                          placement.transform,
                          flip.ease,
                          flip.angle - 180,
                          box.width,
                          box.height,
                          cardY,
                      );
            // Rise above the controls only while centered; otherwise stack like the cover
            cardNode.style.zIndex =
                index === centerIndex ? '' : String(computeCoverZIndex(index, centerIndex, total));
            if (cardShadeRef.current) {
                cardShadeRef.current.style.opacity =
                    placement.brightness < 0.999 ? (1 - placement.brightness).toFixed(3) : '0';
            }
        }

        // Fade caption out while flip card is open
        if (captionRef.current) {
            const opacity = anim.flipped === -1 ? 1 : clamp(1 - anim.flip * 2, 0, 1);
            captionRef.current.style.opacity = String(opacity);
            captionRef.current.style.visibility = opacity > 0 ? '' : 'hidden';
        }

        // Update scrollbar thumb position
        if (thumbRef.current) {
            const x = computeThumbOffset(anim.position, last, m.thumbRange);
            thumbRef.current.style.transform = `translate3d(${x}px, 0, 0)`;
        }

        // Expand virtualized window if position moved near edge
        const reach = computeVisibleReach(m.stageWidth, m.coverSize) + 4;
        if (Math.abs(centerIndex - anim.lastWindowCenter) >= 2) {
            anim.lastWindowCenter = centerIndex;
            setWindowRange({
                start: clamp(centerIndex - reach, 0, last),
                end: clamp(centerIndex + reach, 0, last),
            });
        }

        if (centerIndex !== anim.lastCaptionIndex && total > 0) {
            anim.lastCaptionIndex = centerIndex;
            setActiveIndex(centerIndex);
        }
    }, []);

    const startAnimation = useCallback(() => {
        const anim = animRef.current;
        if (anim.rafId !== 0) {
            return;
        }
        // Timed from the first frame, so a slow render of the card doesn't skip part of the flip
        anim.lastFrameTime = 0;

        const tick = (now: number) => {
            const elapsed = anim.lastFrameTime === 0 ? 16 : clamp(now - anim.lastFrameTime, 1, 100);
            anim.lastFrameTime = now;

            anim.position = stepEase(anim.position, anim.target, elapsed, reducedMotionRef.current);

            if (anim.flip !== anim.flipTarget) {
                anim.flip = reducedMotionRef.current
                    ? anim.flipTarget
                    : clamp(
                          anim.flip + (anim.flipTarget ? 1 : -1) * (elapsed / COVERFLOW_FLIP_TIME),
                          0,
                          1,
                      );
            }

            if (anim.flipped !== -1 && anim.flip === 0 && anim.flipTarget === 0) {
                anim.flipped = -1;
                setFlippedIndex(null);
            }

            renderDom();

            if (anim.position !== anim.target || anim.flip !== anim.flipTarget) {
                anim.rafId = requestAnimationFrame(tick);
            } else {
                anim.rafId = 0;
                flushSettledSelection();
            }
        };

        anim.rafId = requestAnimationFrame(tick);
    }, [renderDom, flushSettledSelection]);

    useEffect(() => {
        const anim = animRef.current;
        return () => {
            if (anim.rafId !== 0) {
                cancelAnimationFrame(anim.rafId);
                anim.rafId = 0;
            }
        };
    }, []);

    // The scrollbar thumb is where focus rests, so that the keys keep driving Cover Flow
    const focusThumb = useCallback(() => {
        thumbRef.current?.focus({ preventScroll: true });
    }, []);

    const closeCard = useCallback(() => {
        // The card's content would take the focus with it as it goes
        if (cardRef.current?.contains(document.activeElement)) {
            focusThumb();
        }
        const anim = animRef.current;
        if (anim.flipped !== -1 && anim.flipTarget !== 0) {
            anim.flipTarget = 0;
            startAnimation();
        }
    }, [focusThumb, startAnimation]);

    const openCard = useCallback(
        (index: number) => {
            const anim = animRef.current;
            if (anim.flipped !== index) {
                anim.flip = 0;
                anim.flipped = index;
                setFlippedIndex(index);
            }
            anim.flipTarget = 1;
            startAnimation();
        },
        [startAnimation],
    );

    const scrollTo = useCallback(
        (value: number, notifyParent = true) => {
            const anim = animRef.current;
            const list = albumsRef.current;
            const next = clamp(value, 0, Math.max(0, list.length - 1));
            anim.target = next;
            if (Math.round(next) !== anim.flipped) {
                closeCard();
            }
            anim.pendingNotify = notifyParent;
            if (anim.target !== anim.position) {
                startAnimation();
            } else {
                flushSettledSelection();
            }
        },
        [closeCard, startAnimation, flushSettledSelection],
    );

    const step = useCallback(
        (delta: number) => {
            scrollTo(Math.round(animRef.current.target) + delta, true);
        },
        [scrollTo],
    );

    // Sync when albums list changes (e.g. search filter or source change)
    useEffect(() => {
        const anim = animRef.current;
        const maxIdx = Math.max(0, albums.length - 1);
        const syncedIdx = lastSyncedAlbumIdRef.current
            ? albums.findIndex((album) => album.id === lastSyncedAlbumIdRef.current)
            : -1;
        const clamped = syncedIdx !== -1 ? syncedIdx : clamp(Math.round(anim.target), 0, maxIdx);
        anim.position = clamped;
        anim.target = clamped;
        anim.flipped = -1;
        anim.flip = 0;
        anim.flipTarget = 0;
        anim.lastCaptionIndex = clamped;
        anim.lastWindowCenter = clamped;
        lastSyncedAlbumIdRef.current = albums[clamped]?.id ?? null;
        setFlippedIndex(null);
        setActiveIndex(clamped);
        const reach =
            computeVisibleReach(metricsRef.current.stageWidth, metricsRef.current.coverSize) + 4;
        setWindowRange({
            start: clamp(clamped - reach, 0, maxIdx),
            end: clamp(clamped + reach, 0, maxIdx),
        });
        renderDom();
    }, [albums, renderDom]);

    // Sync only on explicit external selection requests (e.g. clicking a track in TrackTable),
    // never from Cover Flow's own onActiveAlbumChange emissions.
    const lastExternalSeqRef = useRef(externalSelectSeq);
    useEffect(() => {
        if (externalSelectSeq === lastExternalSeqRef.current) {
            return;
        }
        lastExternalSeqRef.current = externalSelectSeq;
        if (!activeAlbumId) {
            return;
        }
        const idx = albums.findIndex((album) => album.id === activeAlbumId);
        if (idx !== -1) {
            lastSyncedAlbumIdRef.current = activeAlbumId;
            scrollTo(idx, false);
        }
    }, [externalSelectSeq, activeAlbumId, albums, scrollTo]);

    // Measure stage & scrollbar via ResizeObserver
    useEffect(() => {
        const stage = stageRef.current;
        const track = trackRef.current;
        if (!stage) {
            return;
        }

        const measure = () => {
            const stageWidth = stage.clientWidth || 800;
            const stageHeight = stage.clientHeight || 300;
            const bottomChrome = isFullscreen ? 110 : 72;
            const coverSize = isFullscreen
                ? clamp(Math.round(Math.min(stageWidth, stageHeight) * 0.52), 180, 420)
                : clamp(Math.round((stageHeight - bottomChrome) * 0.72), 110, 260);
            const itemTop = Math.max(14, Math.round((stageHeight - coverSize - bottomChrome) / 2));
            const trackWidth = track?.clientWidth ?? 480;
            const thumbWidth = computeThumbWidth(trackWidth, albumsRef.current.length);
            const thumbRange = Math.max(0, trackWidth - thumbWidth);

            const next: StageMetrics = {
                stageWidth,
                stageHeight,
                coverSize,
                itemTop,
                trackWidth,
                thumbWidth,
                thumbRange,
            };
            metricsRef.current = next;
            setMetrics(next);

            const reach = computeVisibleReach(stageWidth, coverSize) + 4;
            const center = clamp(
                Math.round(animRef.current.position),
                0,
                Math.max(0, albumsRef.current.length - 1),
            );
            setWindowRange({
                start: clamp(center - reach, 0, Math.max(0, albumsRef.current.length - 1)),
                end: clamp(center + reach, 0, Math.max(0, albumsRef.current.length - 1)),
            });
            renderDom();
        };

        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(stage);
        if (track) {
            observer.observe(track);
        }
        return () => observer.disconnect();
    }, [isFullscreen, albums.length, renderDom]);

    // Re-apply DOM transforms whenever mounted items or metrics update. Must run before paint:
    // newly mounted covers and the card would otherwise flash untransformed in the center.
    useLayoutEffect(() => {
        renderDom();
    }, [albums, windowRange, metrics, flippedIndex, renderDom]);

    // Native wheel listener (non-passive so preventDefault works cleanly)
    useEffect(() => {
        const root = rootRef.current;
        if (!root) {
            return;
        }
        const onWheel = (event: WheelEvent) => {
            // Allow scrolling inside the flipped tracklist card
            if ((event.target as HTMLElement | null)?.closest(`.${styles.cardTracks}`)) {
                return;
            }
            const rawDelta =
                Math.abs(event.deltaX) >= Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
            if (!rawDelta) {
                return;
            }
            event.preventDefault();
            const scale = event.deltaMode === 1 ? 33 : 1;
            scrollTo(animRef.current.target + (rawDelta * scale) / 110);

            if (wheelSnapTimerRef.current !== null) {
                window.clearTimeout(wheelSnapTimerRef.current);
            }
            wheelSnapTimerRef.current = window.setTimeout(() => {
                wheelSnapTimerRef.current = null;
                step(0);
            }, 150);
        };

        root.addEventListener('wheel', onWheel, { passive: false });
        return () => {
            root.removeEventListener('wheel', onWheel);
            if (wheelSnapTimerRef.current !== null) {
                window.clearTimeout(wheelSnapTimerRef.current);
            }
        };
    }, [scrollTo, step]);

    // Fullscreen sync
    useEffect(() => {
        const onFullscreenChange = () => {
            const active = document.fullscreenElement === rootRef.current;
            setIsFullscreen(active);
        };
        document.addEventListener('fullscreenchange', onFullscreenChange);
        return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
    }, []);

    const toggleFullscreen = useCallback(async () => {
        const root = rootRef.current;
        if (!root) {
            return;
        }
        if (document.fullscreenElement === root) {
            try {
                await document.exitFullscreen();
            } catch {
                setIsFullscreen(false);
            }
            return;
        }
        if (isFullscreen) {
            setIsFullscreen(false);
            return;
        }
        if (root.requestFullscreen) {
            try {
                await root.requestFullscreen();
                return;
            } catch {
                // Fallback to fixed-position fullscreen overlay
            }
        }
        setIsFullscreen(true);
    }, [isFullscreen]);

    // Stage pointer drag / flick / tap
    const handleStagePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
        if ((event.target as HTMLElement).closest(`.${styles.card}`)) {
            return;
        }
        // Without this the browser's own mouse down would blur the thumb again
        event.preventDefault();
        focusThumb();
        if (event.button !== 0 && event.pointerType === 'mouse') {
            return;
        }
        event.currentTarget.setPointerCapture(event.pointerId);
        dragRef.current = {
            pointerId: event.pointerId,
            startX: event.clientX,
            startTarget: animRef.current.target,
            moved: false,
            moves: [{ x: event.clientX, time: performance.now() }],
        };
    };

    const handleStagePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
        const drag = dragRef.current;
        if (!drag || drag.pointerId !== event.pointerId) {
            return;
        }
        const dx = event.clientX - drag.startX;
        if (!drag.moved && Math.abs(dx) < COVERFLOW_DRAG_THRESHOLD) {
            return;
        }
        drag.moved = true;
        const now = performance.now();
        drag.moves.push({ x: event.clientX, time: now });
        while (drag.moves.length > 1 && now - drag.moves[0].time > 100) {
            drag.moves.shift();
        }
        scrollTo(drag.startTarget - dx / (metricsRef.current.coverSize * 0.42));
    };

    const handleStagePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
        const drag = dragRef.current;
        if (!drag || drag.pointerId !== event.pointerId) {
            return;
        }
        dragRef.current = null;
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            event.currentTarget.releasePointerCapture(event.pointerId);
        }

        if (drag.moved) {
            const first = drag.moves[0];
            const latest = drag.moves[drag.moves.length - 1];
            const now = performance.now();
            if (first && latest && now - latest.time < 80) {
                const velocity = (latest.x - first.x) / Math.max(latest.time - first.time, 16);
                const flickDelta = clamp(
                    (velocity * COVERFLOW_FLICK_TIME) / (metricsRef.current.coverSize * 0.42),
                    -COVERFLOW_FLICK_LIMIT,
                    COVERFLOW_FLICK_LIMIT,
                );
                animRef.current.target = clamp(animRef.current.target - flickDelta, 0, lastIndex);
            }
            step(0);
            return;
        }

        // Click / tap without drag
        const targetEl = document.elementFromPoint(
            event.clientX,
            event.clientY,
        ) as HTMLElement | null;
        const coverEl = targetEl?.closest<HTMLElement>('[data-cover-index]');
        const clickedIndex = coverEl ? Number(coverEl.dataset.coverIndex) : -1;
        const currentCenter = Math.round(animRef.current.target);

        if (animRef.current.flipped !== -1 && animRef.current.flipTarget === 1) {
            closeCard();
        } else if (clickedIndex >= 0 && clickedIndex !== currentCenter) {
            scrollTo(clickedIndex);
        } else if (clickedIndex >= 0) {
            openCard(clickedIndex);
        }
    };

    // Scrollbar track / thumb pointer drag
    const handleTrackPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
        if (event.button !== 0 && event.pointerType === 'mouse') {
            return;
        }
        event.preventDefault();
        focusThumb();

        const trackEl = trackRef.current;
        const thumbEl = thumbRef.current;
        if (!trackEl || !thumbEl) {
            return;
        }

        const trackRect = trackEl.getBoundingClientRect();
        const thumbRect = thumbEl.getBoundingClientRect();
        const onThumb = event.target === thumbEl;
        const grabOffset = onThumb
            ? event.clientX - thumbRect.left
            : metricsRef.current.thumbWidth / 2;

        trackEl.setPointerCapture(event.pointerId);
        thumbDragRef.current = {
            pointerId: event.pointerId,
            grabOffset,
            trackLeft: trackRect.left,
        };
        setIsDragging(true);

        if (!onThumb) {
            const ratio =
                (event.clientX - grabOffset - trackRect.left) /
                (metricsRef.current.thumbRange || 1);
            scrollTo(ratio * lastIndex);
        }
    };

    const handleTrackPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
        const drag = thumbDragRef.current;
        if (!drag || drag.pointerId !== event.pointerId) {
            return;
        }
        const ratio =
            (event.clientX - drag.grabOffset - drag.trackLeft) /
            (metricsRef.current.thumbRange || 1);
        scrollTo(ratio * lastIndex);
    };

    const handleTrackPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
        const drag = thumbDragRef.current;
        if (!drag || drag.pointerId !== event.pointerId) {
            return;
        }
        thumbDragRef.current = null;
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            event.currentTarget.releasePointerCapture(event.pointerId);
        }
        setIsDragging(false);
        step(0);
    };

    // Up and down walk the tracks of an open card. Returns whether the key was used for that.
    const handleCardKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        const list = cardRef.current?.querySelector('ul');
        if (!list || animRef.current.flipTarget !== 1) {
            return false;
        }
        const buttons = Array.from(list.querySelectorAll('button'));
        const index = buttons.indexOf(event.target as HTMLButtonElement);
        if (index === -1) {
            // Arriving from the scrollbar or the card itself
            const fromOutside =
                event.target === thumbRef.current || event.target === cardRef.current;
            if (!fromOutside || !/^Arrow(Up|Down)$/.test(event.key)) {
                return false;
            }
            const playing = flippedTracks.findIndex((track) => track.id === playingTrackId);
            focusItem(list, buttons[Math.max(0, playing)]);
            event.preventDefault();
            return true;
        }
        const next = navigateList(event, index, buttons.length, {
            pageSize: getPageSize(list, buttons[index]),
        });
        if (next === null) {
            return false;
        }
        focusItem(list, buttons[next]);
        return true;
    };

    // Keyboard navigation
    const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        if (event.altKey || event.ctrlKey || event.metaKey || handleCardKeyDown(event)) {
            return;
        }
        // Other keys that leave the card would take the focus with it as it closes
        if (
            /^(Arrow(Left|Right)|Escape)$/.test(event.key) &&
            cardRef.current?.contains(event.target as Node)
        ) {
            focusThumb();
        }
        switch (event.key) {
            case 'ArrowLeft':
            case 'ArrowDown':
                step(-1);
                break;
            case 'ArrowRight':
            case 'ArrowUp':
                step(1);
                break;
            case 'PageUp':
                step(-5);
                break;
            case 'PageDown':
                step(5);
                break;
            case 'Home':
                scrollTo(0);
                break;
            case 'End':
                scrollTo(lastIndex);
                break;
            case 'Enter': {
                if (event.target !== thumbRef.current) {
                    return;
                }
                const center = Math.round(animRef.current.target);
                if (animRef.current.flipped !== -1 && animRef.current.flipTarget === 1) {
                    const album = albums[center];
                    if (album) {
                        onPlayAlbum?.(album);
                    }
                } else {
                    openCard(center);
                }
                break;
            }
            case 'Escape':
                if (animRef.current.flipped !== -1 && animRef.current.flipTarget === 1) {
                    closeCard();
                    event.stopPropagation();
                } else if (isFullscreen && !document.fullscreenElement) {
                    setIsFullscreen(false);
                } else {
                    return;
                }
                break;
            default:
                return;
        }
        event.preventDefault();
    };

    const activeAlbum = albums[activeIndex] ?? null;
    const flippedAlbum = flippedIndex !== null ? (albums[flippedIndex] ?? null) : null;
    const flippedTracks = flippedAlbum ? (tracksByAlbumId.get(flippedAlbum.id) ?? []) : [];

    const visibleIndices = useMemo(() => {
        if (albums.length === 0) {
            return [];
        }
        const indices: number[] = [];
        const start = clamp(windowRange.start, 0, albums.length - 1);
        const end = clamp(windowRange.end, 0, albums.length - 1);
        for (let i = start; i <= end; i += 1) {
            indices.push(i);
        }
        return indices;
    }, [albums.length, windowRange.start, windowRange.end]);

    if (albums.length === 0) {
        return (
            <div className={styles.root}>
                <div className={styles.emptyState}>No albums to display in Cover Flow.</div>
            </div>
        );
    }

    const metaParts = activeAlbum
        ? [activeAlbum.artist, activeAlbum.year ? String(activeAlbum.year) : null].filter(Boolean)
        : [];

    return (
        <div
            ref={rootRef}
            className={`${styles.root} ${isDragging ? styles.dragging : ''} ${isFullscreen ? styles.fullscreen : ''}`}
            onKeyDown={handleKeyDown}
        >
            <div
                ref={stageRef}
                className={styles.stage}
                onPointerDown={handleStagePointerDown}
                onPointerMove={handleStagePointerMove}
                onPointerUp={handleStagePointerUp}
                onPointerCancel={handleStagePointerUp}
            >
                {visibleIndices.map((index) => {
                    const album = albums[index];
                    const hasArt = Boolean(album.artworkUrl) && !failedImages.has(album.id);
                    const monogram = getMonogram(album.title);
                    return (
                        <div
                            key={album.id}
                            className={styles.item}
                            style={{
                                top: metrics.itemTop,
                                width: metrics.coverSize,
                                height: metrics.coverSize,
                                marginLeft: -metrics.coverSize / 2,
                            }}
                            ref={(node) => {
                                if (node) {
                                    itemNodesRef.current.set(index, node);
                                } else {
                                    itemNodesRef.current.delete(index);
                                }
                            }}
                        >
                            <div
                                className={styles.cover}
                                data-cover-index={index}
                                onDoubleClick={() => onPlayAlbum?.(album)}
                                onContextMenu={(event) => openAlbumMenu(event, album)}
                                title={`${album.title} — ${album.artist}`}
                            >
                                {hasArt ? (
                                    <img
                                        src={album.artworkUrl ?? undefined}
                                        alt={`${album.title} cover`}
                                        draggable={false}
                                        onError={() => {
                                            setFailedImages((prev) => {
                                                const next = new Set(prev);
                                                next.add(album.id);
                                                return next;
                                            });
                                        }}
                                    />
                                ) : (
                                    <div className={styles.missing}>
                                        <span className={styles.missingMonogram}>{monogram}</span>
                                        <span className={styles.missingTitle}>{album.title}</span>
                                    </div>
                                )}
                            </div>

                            <div className={styles.reflection} aria-hidden="true">
                                {hasArt ? (
                                    <img
                                        src={album.artworkUrl ?? undefined}
                                        alt=""
                                        draggable={false}
                                    />
                                ) : (
                                    <div
                                        className={`${styles.missing} ${styles.reflectionFallback}`}
                                    >
                                        <span className={styles.missingMonogram}>{monogram}</span>
                                    </div>
                                )}
                            </div>

                            <div
                                className={styles.shade}
                                aria-hidden="true"
                                ref={(node) => {
                                    if (node) {
                                        itemShadeNodesRef.current.set(index, node);
                                    } else {
                                        itemShadeNodesRef.current.delete(index);
                                    }
                                }}
                            />
                        </div>
                    );
                })}

                {flippedAlbum && (
                    <div
                        ref={cardRef}
                        className={styles.card}
                        role="group"
                        tabIndex={-1}
                        aria-label={`${flippedAlbum.title} track list`}
                        style={{
                            width: cardBox.width,
                            height: cardBox.height,
                            top: cardBox.top,
                            marginLeft: -cardBox.width / 2,
                            fontSize: `${cardBox.fontSize.toFixed(1)}px`,
                            transformOrigin: `50% ${metrics.itemTop + metrics.coverSize / 2 - cardBox.top}px`,
                        }}
                    >
                        <button
                            type="button"
                            className={styles.cardBar}
                            {...queueDragSource(
                                { kind: 'album', albumId: flippedAlbum.id, tracks: flippedTracks },
                                flippedAlbum.title,
                            )}
                            onClick={() => onOpenAlbum?.(flippedAlbum)}
                            onContextMenu={(event) => openAlbumMenu(event, flippedAlbum)}
                            title={`Open ${flippedAlbum.title}`}
                        >
                            <span className={styles.cardBarText}>
                                <span className={styles.cardTitle}>{flippedAlbum.title}</span>
                                <span className={styles.cardArtist}>{flippedAlbum.artist}</span>
                            </span>
                            {flippedAlbum.artworkUrl && !failedImages.has(flippedAlbum.id) && (
                                <img
                                    src={flippedAlbum.artworkUrl}
                                    alt=""
                                    className={styles.cardBarThumb}
                                    draggable={false}
                                />
                            )}
                        </button>

                        {flippedTracks.length === 0 ? (
                            <div className={styles.cardEmpty}>No tracks available.</div>
                        ) : (
                            <ul className={styles.cardTracks}>
                                {flippedTracks.map((track, idx) => {
                                    const isPlaying = playingTrackId === track.id;
                                    return (
                                        <li key={track.id} className={styles.cardTrackRow}>
                                            <button
                                                type="button"
                                                {...queueDragSource(
                                                    { kind: 'tracks', tracks: [track] },
                                                    track.title,
                                                )}
                                                className={`${styles.cardTrackBtn} ${isPlaying ? styles.cardTrackPlaying : ''}`}
                                                onClick={() => onPlayTrack?.(track, flippedTracks)}
                                                onContextMenu={(event) =>
                                                    openContextMenu(
                                                        event,
                                                        trackMenuItems(track, () =>
                                                            onPlayTrack?.(track, flippedTracks),
                                                        ),
                                                    )
                                                }
                                            >
                                                <span className={styles.cardTrackNum}>
                                                    {track.trackNumber > 0
                                                        ? track.trackNumber
                                                        : idx + 1}
                                                </span>
                                                <span className={styles.cardTrackName}>
                                                    {track.title}
                                                </span>
                                                <span className={styles.cardTrackTime}>
                                                    {formatDuration(track.durationSeconds)}
                                                </span>
                                            </button>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                        <div ref={cardShadeRef} className={styles.cardShade} aria-hidden="true" />
                    </div>
                )}
            </div>

            <div ref={captionRef} className={styles.caption}>
                {activeAlbum && (
                    <>
                        <button
                            type="button"
                            className={styles.titleBtn}
                            onClick={() => onOpenAlbum?.(activeAlbum)}
                            title={activeAlbum.title}
                        >
                            {activeAlbum.title}
                        </button>
                        <div className={styles.meta}>{metaParts.join(' · ') || '\u00a0'}</div>
                    </>
                )}
            </div>

            <div className={styles.controlsBar}>
                <div className={styles.scrollbar}>
                    <button
                        type="button"
                        className={`${styles.arrow} ${styles.prev}`}
                        onClick={() => {
                            focusThumb();
                            step(-1);
                        }}
                        disabled={activeIndex <= 0}
                        title="Previous Album"
                        aria-label="Previous Album"
                    >
                        <svg viewBox="0 0 8 10" width="6" height="8" aria-hidden="true">
                            <path d="M7 1L1.5 5 7 9z" fill="currentColor" />
                        </svg>
                    </button>

                    <div
                        ref={trackRef}
                        className={styles.track}
                        onPointerDown={handleTrackPointerDown}
                        onPointerMove={handleTrackPointerMove}
                        onPointerUp={handleTrackPointerUp}
                        onPointerCancel={handleTrackPointerUp}
                    >
                        <div
                            ref={thumbRef}
                            className={styles.thumb}
                            style={{ width: metrics.thumbWidth }}
                            tabIndex={0}
                            role="slider"
                            aria-label="Browse albums"
                            aria-valuemin={1}
                            aria-valuemax={albums.length}
                            aria-valuenow={activeIndex + 1}
                            aria-valuetext={
                                activeAlbum ? `${activeAlbum.title} by ${activeAlbum.artist}` : ''
                            }
                        />
                    </div>

                    <button
                        type="button"
                        className={`${styles.arrow} ${styles.next}`}
                        onClick={() => {
                            focusThumb();
                            step(1);
                        }}
                        disabled={activeIndex >= lastIndex}
                        title="Next Album"
                        aria-label="Next Album"
                    >
                        <svg viewBox="0 0 8 10" width="6" height="8" aria-hidden="true">
                            <path d="M1 1l5.5 4L1 9z" fill="currentColor" />
                        </svg>
                    </button>
                </div>

                <button
                    type="button"
                    className={styles.expand}
                    onClick={() => {
                        focusThumb();
                        void toggleFullscreen();
                    }}
                    title={isFullscreen ? 'Exit Full Screen' : 'Full Screen'}
                    aria-label={isFullscreen ? 'Exit Full Screen' : 'Full Screen'}
                >
                    <svg
                        viewBox="0 0 18 18"
                        width="16"
                        height="16"
                        className={styles.expandIcon}
                        aria-hidden="true"
                    >
                        {isFullscreen ? (
                            <>
                                <path
                                    d="M15.2 4.3L12.7 6.8 14.5 8.6H9.8V3.9L11.6 5.7 14.1 3.2z"
                                    fill="currentColor"
                                />
                                <path
                                    d="M2.8 13.7L5.3 11.2 3.5 9.4H8.2V14.1L6.4 12.3 3.9 14.8z"
                                    fill="currentColor"
                                />
                            </>
                        ) : (
                            <>
                                <path
                                    d="M9.6 6.8L12.1 4.3 10.3 2.5H15V7.2L13.2 5.4 10.7 7.9z"
                                    fill="currentColor"
                                />
                                <path
                                    d="M8.4 11.2L5.9 13.7 7.7 15.5H3V10.8L4.8 12.6 7.3 10.1z"
                                    fill="currentColor"
                                />
                            </>
                        )}
                    </svg>
                </button>
            </div>
        </div>
    );
}
