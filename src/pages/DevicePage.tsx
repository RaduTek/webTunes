import { useId } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { TabBar } from '@/components/controls/TabBar';
import { DeviceBar } from '@/components/device/DeviceBar';
import { DeviceMusic } from '@/components/device/DeviceMusic';
import { DeviceSummary } from '@/components/device/DeviceSummary';
import { useDevice } from '@/state/DeviceContext';
import styles from './DevicePage.module.css';

const TABS = [
    { id: 'summary', label: 'Summary', Content: DeviceSummary },
    { id: 'music', label: 'Music', Content: DeviceMusic },
];

export function DevicePage() {
    const { deviceId, tab } = useParams<{ deviceId: string; tab?: string }>();
    const { device } = useDevice();
    const navigate = useNavigate();
    const idPrefix = useId();

    if (deviceId !== device.id) {
        return <Navigate to="/music/songs" replace />;
    }
    const devicePath = `/devices/${encodeURIComponent(device.id)}`;
    const selected = TABS.find(({ id }) => id === tab);
    if (!selected) {
        return <Navigate to={`${devicePath}/${TABS[0].id}`} replace />;
    }

    return (
        <div className={styles.page}>
            <TabBar
                tabs={TABS}
                selectedId={selected.id}
                // Replaced, so that Back leaves the device rather than retracing its tabs
                onSelect={(id) => navigate(`${devicePath}/${id}`, { replace: true })}
                label={device.name}
                idPrefix={idPrefix}
            />
            {/* Keyed so that each tab starts scrolled to its top */}
            <div
                key={selected.id}
                className={styles.panel}
                role="tabpanel"
                id={`${idPrefix}-panel`}
                aria-labelledby={`${idPrefix}-tab-${selected.id}`}
                tabIndex={0}
            >
                <div className={styles.content}>
                    <selected.Content />
                </div>
            </div>
            <DeviceBar device={device} />
        </div>
    );
}
