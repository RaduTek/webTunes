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
