import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

export function MusicNoteIcon(props: IconProps) {
    return (
        <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true" {...props}>
            <path
                d="M6.2 12.1a1.9 1.9 0 1 1-1.2-1.77V4.1L13 2.5v7.9a1.9 1.9 0 1 1-1.2-1.77V4.45L6.2 5.55v6.55z"
                fill="currentColor"
            />
        </svg>
    );
}

export function AlbumsIcon(props: IconProps) {
    return (
        <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true" {...props}>
            <rect
                x="2.2"
                y="2.2"
                width="11.6"
                height="11.6"
                rx="1.6"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.35"
            />
            <circle cx="8" cy="8" r="2.7" fill="none" stroke="currentColor" strokeWidth="1.3" />
            <circle cx="8" cy="8" r="0.8" fill="currentColor" />
        </svg>
    );
}

export function ArtistsIcon(props: IconProps) {
    return (
        <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true" {...props}>
            <circle cx="8" cy="5.2" r="2.6" fill="currentColor" />
            <path d="M3 13.4c.4-2.5 2.4-4 5-4s4.6 1.5 5 4H3z" fill="currentColor" />
        </svg>
    );
}

export function GenresIcon(props: IconProps) {
    return (
        <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true" {...props}>
            <path
                d="M2.5 3.5h4.8l6.2 6.2-4.8 4.8-6.2-6.2V3.5z"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.35"
                strokeLinejoin="round"
            />
            <circle cx="5.4" cy="6.4" r="1.1" fill="currentColor" />
        </svg>
    );
}

export function PlaylistIcon(props: IconProps) {
    return (
        <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true" {...props}>
            <path
                d="M2.2 4h7.2M2.2 7.2h7.2M2.2 10.4h4.8"
                stroke="currentColor"
                strokeWidth="1.35"
                strokeLinecap="round"
            />
            <path
                d="M11.8 12.1a1.5 1.5 0 1 1-1-1.42V6.3l3.2-.7v4.9a1.5 1.5 0 1 1-1-1.42V7.1l-1.2.26v4.74z"
                fill="currentColor"
            />
        </svg>
    );
}

export function ServerSourceIcon(props: IconProps) {
    return (
        <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true" {...props}>
            <rect
                x="2.2"
                y="2.5"
                width="11.6"
                height="4.4"
                rx="1.1"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.3"
            />
            <rect
                x="2.2"
                y="9.1"
                width="11.6"
                height="4.4"
                rx="1.1"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.3"
            />
            <circle cx="4.5" cy="4.7" r="0.8" fill="currentColor" />
            <circle cx="4.5" cy="11.3" r="0.8" fill="currentColor" />
        </svg>
    );
}

export function PlusIcon(props: IconProps) {
    return (
        <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true" {...props}>
            <path
                d="M8 3.2v9.6M3.2 8h9.6"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
            />
        </svg>
    );
}
