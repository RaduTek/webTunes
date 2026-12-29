import type { Device, DeviceMediaType } from '@/types/device';

export interface CapacitySegment {
    type: DeviceMediaType | 'free';
    label: string;
    bytes: number;
}

const MEDIA_LABELS: [DeviceMediaType, string][] = [
    ['audio', 'Audio'],
    ['video', 'Video'],
    ['photos', 'Photos'],
    ['other', 'Other'],
];

/** How a device's space is divided, in display order: what is in use by type, then what is free. */
export function getCapacitySegments(
    device: Pick<Device, 'capacityBytes' | 'usedBytes'>,
): CapacitySegment[] {
    const used = MEDIA_LABELS.map(([type, label]) => ({
        type,
        label,
        bytes: Math.max(0, device.usedBytes[type]),
    })).filter((segment) => segment.bytes > 0);
    const usedTotal = used.reduce((total, segment) => total + segment.bytes, 0);
    const free = Math.max(0, device.capacityBytes - usedTotal);
    return [...used, { type: 'free', label: 'Free', bytes: free }];
}
