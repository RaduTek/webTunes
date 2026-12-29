import ipodClassicPicture from '@/assets/devices/ipod-classic.svg';
import type { Device } from '@/types/device';

const GB = 1024 ** 3;

/** Stands in for a connected iPod until there is a real device interface. */
export const DEMO_DEVICE: Device = {
    id: 'demo-ipod',
    name: 'My iPod',
    model: 'iPod classic',
    pictureUrl: ipodClassicPicture,
    // What a 160 GB drive comes to in binary units
    capacityBytes: 148.77 * GB,
    usedBytes: {
        audio: 61.42 * GB,
        video: 23.85 * GB,
        photos: 4.31 * GB,
        other: 1.26 * GB,
    },
    softwareVersion: '2.0.4',
    serialNumber: 'DEMO0000000',
};
