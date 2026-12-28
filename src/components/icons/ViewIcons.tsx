import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

export function ListViewIcon(props: IconProps) {
    return (
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" {...props}>
            <path
                d="M2.5 4h11M2.5 8h11M2.5 12h11"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
            />
        </svg>
    );
}

export function GridViewIcon(props: IconProps) {
    return (
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" {...props}>
            <rect x="2.2" y="2.2" width="4.6" height="4.6" rx="0.8" fill="currentColor" />
            <rect x="9.2" y="2.2" width="4.6" height="4.6" rx="0.8" fill="currentColor" />
            <rect x="2.2" y="9.2" width="4.6" height="4.6" rx="0.8" fill="currentColor" />
            <rect x="9.2" y="9.2" width="4.6" height="4.6" rx="0.8" fill="currentColor" />
        </svg>
    );
}

export function SearchIcon(props: IconProps) {
    return (
        <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true" {...props}>
            <circle cx="6.8" cy="6.8" r="4.3" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <path
                d="M10.1 10.1L13.8 13.8"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
            />
        </svg>
    );
}

export function ClearIcon(props: IconProps) {
    return (
        <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true" {...props}>
            <circle cx="8" cy="8" r="6.5" fill="currentColor" opacity="0.28" />
            <path
                d="M5.5 5.5l5 5M10.5 5.5l-5 5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
            />
        </svg>
    );
}

export function PlayingSpeakerIcon(props: IconProps) {
    return (
        <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true" {...props}>
            <path d="M2 6h2.6L8 3.2v9.6L4.6 10H2V6z" fill="currentColor" />
            <path
                d="M10.2 5.8a3.1 3.1 0 0 1 0 4.4M12.3 4.1a5.4 5.4 0 0 1 0 7.8"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
            />
        </svg>
    );
}

export function ChevronLeftIcon(props: IconProps) {
    return (
        <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true" {...props}>
            <path
                d="M10.2 3.2L5.4 8l4.8 4.8"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}
