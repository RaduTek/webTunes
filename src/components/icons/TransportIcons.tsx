import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

export function PlayIcon(props: IconProps) {
    return (
        <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" {...props}>
            <path
                d="M4.2 2.4L17.6 10 4.2 17.6V2.4z"
                fill="currentColor"
                stroke="rgba(0, 0, 0, 0.35)"
                strokeWidth="0.7"
                strokeLinejoin="round"
            />
        </svg>
    );
}

export function PauseIcon(props: IconProps) {
    return (
        <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" {...props}>
            <rect
                x="3.6"
                y="2.6"
                width="4.8"
                height="14.8"
                rx="0.6"
                fill="currentColor"
                stroke="rgba(0, 0, 0, 0.35)"
                strokeWidth="0.7"
            />
            <rect
                x="11.6"
                y="2.6"
                width="4.8"
                height="14.8"
                rx="0.6"
                fill="currentColor"
                stroke="rgba(0, 0, 0, 0.35)"
                strokeWidth="0.7"
            />
        </svg>
    );
}

export function PrevIcon(props: IconProps) {
    return (
        <svg viewBox="0 0 22 16" width="18" height="13" aria-hidden="true" {...props}>
            <path
                d="M11 8L20.4 2.1v11.8L11 8zM1.6 8L11 2.1v11.8L1.6 8z"
                fill="currentColor"
                stroke="rgba(0, 0, 0, 0.35)"
                strokeWidth="0.65"
                strokeLinejoin="round"
            />
        </svg>
    );
}

export function NextIcon(props: IconProps) {
    return (
        <svg viewBox="0 0 22 16" width="18" height="13" aria-hidden="true" {...props}>
            <path
                d="M11 8L1.6 2.1v11.8L11 8zm9.4 0L11 2.1v11.8L20.4 8z"
                fill="currentColor"
                stroke="rgba(0, 0, 0, 0.35)"
                strokeWidth="0.65"
                strokeLinejoin="round"
            />
        </svg>
    );
}

export function VolumeMuteIcon(props: IconProps) {
    return (
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" {...props}>
            <path d="M2 5.8h2.8L8.5 2.8v10.4L4.8 10.2H2V5.8z" fill="currentColor" />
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
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" {...props}>
            <path d="M3 5.8h2.8L9.5 2.8v10.4L5.8 10.2H3V5.8z" fill="currentColor" />
            <path
                d="M11.6 6.2a2.6 2.6 0 0 1 0 3.6"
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
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" {...props}>
            <path d="M1.5 5.8h2.6L7.8 2.8v10.4L4.1 10.2H1.5V5.8z" fill="currentColor" />
            <path
                d="M9.9 5.9a3 3 0 0 1 0 4.2M12.1 4.1a5.5 5.5 0 0 1 0 7.8"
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
