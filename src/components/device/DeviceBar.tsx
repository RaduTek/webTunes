import { useEffect, useState } from 'react';
import { Button } from '@/components/controls/Button';
import { ProgressBar } from '@/components/controls/ProgressBar';
import { getCapacitySegments } from '@/devices/deviceCapacity';
import type { Device } from '@/types/device';
import { formatFileSize } from '@/utils/format';
import styles from './DeviceBar.module.css';

/** The pretend sync, until there is a device to copy anything to. */
const SYNC_STEPS = 20;
const SYNC_STEP_MS = 150;

function CapacityOverview({ device }: { device: Device }) {
    const segments = getCapacitySegments(device);
    return (
        <>
            <div className={styles.capacity} aria-hidden="true">
                {segments.map(({ type, bytes }) => (
                    <div
                        key={type}
                        className={`${styles.segment} ${styles[type]}`}
                        style={{ flexGrow: bytes / device.capacityBytes }}
                    />
                ))}
            </div>
            <ul className={styles.legend} aria-label="Capacity">
                {segments.map(({ type, label, bytes }) => (
                    <li key={type} className={styles.entry}>
                        <span className={`${styles.cell} ${styles[type]}`} aria-hidden="true" />
                        <span>
                            {label} <strong>{formatFileSize(bytes) || '0 KB'}</strong>
                        </span>
                    </li>
                ))}
            </ul>
        </>
    );
}

/** The bar along the bottom of a device's view: syncing, and what takes up its space. */
export function DeviceBar({ device }: { device: Device }) {
    /** Steps done of a sync under way, otherwise null. */
    const [step, setStep] = useState<number | null>(null);
    const syncing = step !== null;

    useEffect(() => {
        if (!syncing) {
            return;
        }
        const timer = window.setInterval(
            () => setStep((prev) => (prev === null || prev >= SYNC_STEPS ? null : prev + 1)),
            SYNC_STEP_MS,
        );
        return () => window.clearInterval(timer);
    }, [syncing]);

    return (
        <section className={styles.bar} aria-label={device.name}>
            <div className={styles.overview}>
                <p className={styles.total}>
                    Capacity <strong>{formatFileSize(device.capacityBytes)}</strong>
                </p>
                <div className={styles.usage}>
                    {syncing ? (
                        <>
                            <p className={styles.status}>Syncing “{device.name}”…</p>
                            <ProgressBar value={step} max={SYNC_STEPS} label="Sync progress" />
                        </>
                    ) : (
                        <CapacityOverview device={device} />
                    )}
                </div>
            </div>
            <div className={styles.sync}>
                <Button shape="pill" onClick={() => setStep(syncing ? null : 0)}>
                    {syncing ? 'Cancel' : 'Sync'}
                </Button>
            </div>
        </section>
    );
}
