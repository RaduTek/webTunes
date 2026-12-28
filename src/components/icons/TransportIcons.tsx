import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

export function PlayIcon(props: IconProps) {
    return (
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" {...props}>
            <path d="M4.2 2.6L13.2 8l-9 5.4V2.6z" fill="currentColor" />
        </svg>
    );
}

export function PauseIcon(props: IconProps) {
    return (
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" {...props}>
            <rect x="3.5" y="2.8" width="3.2" height="10.4" rx="0.6" fill="currentColor" />
            <rect x="9.3" y="2.8" width="3.2" height="10.4" rx="0.6" fill="currentColor" />
        </svg>
    );
}

export function PrevIcon(props: IconProps) {
    return (
        <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true" {...props}>
            <path d="M8.4 8L14 4.2v7.6L8.4 8zM2.6 8l5.6-3.8v7.6L2.6 8z" fill="currentColor" />
            <rect x="1.6" y="4.2" width="1.4" height="7.6" fill="currentColor" />
        </svg>
    );
}

export function NextIcon(props: IconProps) {
    return (
        <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true" {...props}>
            <path d="M7.6 8L2 4.2v7.6L7.6 8zm5.8 0L7.8 4.2v7.6L13.4 8z" fill="currentColor" />
            <rect x="13" y="4.2" width="1.4" height="7.6" fill="currentColor" />
        </svg>
    );
}

export function VolumeMuteIcon(props: IconProps) {
    return (
        <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true" {...props}>
            <path d="M2 6h2.8L8.5 3v10L4.8 10H2V6z" fill="currentColor" />
            <path
                d="M11 6l3.5 4M14.5 6L11 10"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
            />
        </svg>
    );
}

export function VolumeLowIcon(props: IconProps) {
    return (
        <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true" {...props}>
            <path d="M2.5 6h2.8L9 3v10l-3.7-3H2.5V6z" fill="currentColor" />
            <path
                d="M11.2 6.1a2.8 2.8 0 0 1 0 3.8"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
            />
        </svg>
    );
}

export function VolumeHighIcon(props: IconProps) {
    return (
        <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true" {...props}>
            <path d="M1.5 6h2.6L7.8 3v10l-3.7-3H1.5V6z" fill="currentColor" />
            <path
                d="M10 5.9a3 3 0 0 1 0 4.2M12.2 4.1a5.5 5.5 0 0 1 0 7.8"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.35"
                strokeLinecap="round"
            />
        </svg>
    );
}

export function ShuffleIcon(props: IconProps) {
    return (
        <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true" {...props}>
            <path
                d="M2 4.5h2.4c1.2 0 2 .6 2.8 2.2l1.6 3.1c.7 1.3 1.5 1.7 2.6 1.7H13"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.45"
                strokeLinecap="round"
            />
            <path
                d="M2 11.5h2.4c1.2 0 2-.6 2.8-2.2l1.6-3.1c.7-1.3 1.5-1.7 2.6-1.7H13"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.45"
                strokeLinecap="round"
            />
            <path d="M12 2.8l2.6 1.7L12 6.2V2.8zM12 9.8l2.6 1.7-2.6 1.7V9.8z" fill="currentColor" />
        </svg>
    );
}

export function RepeatIcon(props: IconProps) {
    return (
        <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true" {...props}>
            <path
                d="M12.5 5H5.2A2.7 2.7 0 0 0 2.5 7.7v.6"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.45"
                strokeLinecap="round"
            />
            <path d="M11.6 3.1l2.7 1.9-2.7 1.9V3.1z" fill="currentColor" />
            <path
                d="M3.5 11h7.3a2.7 2.7 0 0 0 2.7-2.7v-.6"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.45"
                strokeLinecap="round"
            />
            <path d="M4.4 9.1L1.7 11l2.7 1.9V9.1z" fill="currentColor" />
        </svg>
    );
}
