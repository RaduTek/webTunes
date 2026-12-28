import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

/* iTunes 10.6.3 resource 15540: List view (4 horizontal bars) */
export function ListViewIcon(props: IconProps) {
    return (
        <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true" {...props}>
            <rect x="2.5" y="3.2" width="11" height="1.4" rx="0.2" fill="currentColor" />
            <rect x="2.5" y="6" width="11" height="1.4" rx="0.2" fill="currentColor" />
            <rect x="2.5" y="8.8" width="11" height="1.4" rx="0.2" fill="currentColor" />
            <rect x="2.5" y="11.6" width="11" height="1.4" rx="0.2" fill="currentColor" />
        </svg>
    );
}

/* iTunes 10.6.3 resource 15541: Grid view (3x2 squares) */
export function GridViewIcon(props: IconProps) {
    return (
        <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true" {...props}>
            <rect x="2.2" y="4.1" width="3.1" height="3.1" rx="0.3" fill="currentColor" />
            <rect x="6.45" y="4.1" width="3.1" height="3.1" rx="0.3" fill="currentColor" />
            <rect x="10.7" y="4.1" width="3.1" height="3.1" rx="0.3" fill="currentColor" />
            <rect x="2.2" y="8.6" width="3.1" height="3.1" rx="0.3" fill="currentColor" />
            <rect x="6.45" y="8.6" width="3.1" height="3.1" rx="0.3" fill="currentColor" />
            <rect x="10.7" y="8.6" width="3.1" height="3.1" rx="0.3" fill="currentColor" />
        </svg>
    );
}

/* iTunes 10.6.3 resource 15549: Album List view (2 album squares left + 4 track lines right) */
export function AlbumListViewIcon(props: IconProps) {
    return (
        <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true" {...props}>
            <rect x="2" y="3.6" width="3.4" height="3.4" rx="0.3" fill="currentColor" />
            <rect x="2" y="8.8" width="3.4" height="3.4" rx="0.3" fill="currentColor" />
            <rect x="6.8" y="3.6" width="7.2" height="1.2" rx="0.2" fill="currentColor" />
            <rect x="6.8" y="5.8" width="7.2" height="1.2" rx="0.2" fill="currentColor" />
            <rect x="6.8" y="8.8" width="7.2" height="1.2" rx="0.2" fill="currentColor" />
            <rect x="6.8" y="11" width="7.2" height="1.2" rx="0.2" fill="currentColor" />
        </svg>
    );
}

/* iTunes 10.6.3 resource 15542: Cover Flow view (center square flanked by side cover bars) */
export function CoverFlowViewIcon(props: IconProps) {
    return (
        <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true" {...props}>
            <rect x="1.5" y="3.5" width="1.1" height="9" rx="0.2" fill="currentColor" />
            <rect x="3.4" y="4.3" width="1.1" height="7.4" rx="0.2" fill="currentColor" />
            <rect x="5.4" y="4.6" width="5.2" height="6.8" rx="0.3" fill="currentColor" />
            <rect x="11.5" y="4.3" width="1.1" height="7.4" rx="0.2" fill="currentColor" />
            <rect x="13.4" y="3.5" width="1.1" height="9" rx="0.2" fill="currentColor" />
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
