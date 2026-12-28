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
                d="M9.75 8L19.15 2.1v11.8L9.75 8zM0.35 8L9.75 2.1v11.8L0.35 8z"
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
                d="M12.25 8L2.85 2.1v11.8L12.25 8zm9.4 0L12.25 2.1v11.8L21.65 8z"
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
