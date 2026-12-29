import { Checkbox } from '@/components/controls/Checkbox';
import { GroupPanel } from '@/components/controls/GroupPanel';
import { useDevice } from '@/state/DeviceContext';
import type { SyncOptions } from '@/types/device';
import { formatFileSize } from '@/utils/format';
import styles from './DeviceSummary.module.css';

const OPTIONS: [keyof SyncOptions, string][] = [
    ['onlyChecked', 'Sync only checked songs'],
    ['convertBitrate', 'Convert higher bit rate songs to 128 kbps AAC'],
    ['manuallyManage', 'Manually manage music'],
];

export function DeviceSummary() {
    const { device, syncSettings, updateSyncSettings } = useDevice();

    return (
        <>
            <GroupPanel title={device.model}>
                <div className={styles.device}>
                    <img
                        className={styles.picture}
                        src={device.pictureUrl}
                        alt=""
                        width={128}
                        height={128}
                        draggable={false}
                    />
                    <dl className={styles.facts}>
                        <dt>Name:</dt>
                        <dd>{device.name}</dd>
                        <dt>Capacity:</dt>
                        <dd>{formatFileSize(device.capacityBytes)}</dd>
                        <dt>Software Version:</dt>
                        <dd>{device.softwareVersion}</dd>
                        <dt>Serial Number:</dt>
                        <dd>{device.serialNumber}</dd>
                    </dl>
                </div>
            </GroupPanel>

            <GroupPanel title="Options">
                <div className={styles.options}>
                    {OPTIONS.map(([key, label]) => (
                        <Checkbox
                            key={key}
                            checked={syncSettings.options[key]}
                            onChange={(event) => {
                                const { checked } = event.target;
                                updateSyncSettings((settings) => ({
                                    ...settings,
                                    options: { ...settings.options, [key]: checked },
                                }));
                            }}
                        >
                            {label}
                        </Checkbox>
                    ))}
                </div>
            </GroupPanel>
        </>
    );
}
