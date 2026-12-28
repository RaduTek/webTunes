import { useNavigate } from 'react-router-dom';
import { PlusIcon } from '@/components/icons/SidebarIcons';
import { RepeatIcon, ShuffleIcon } from '@/components/icons/TransportIcons';
import { usePlayer } from '@/state/PlayerContext';
import { useSource } from '@/state/SourceContext';
import { formatLibrarySummary } from '@/utils/format';
import styles from './StatusBar.module.css';

export function StatusBar() {
    const { state, toggleShuffle, cycleRepeat } = usePlayer();
    const { statusSummary, activeSourceConfig } = useSource();
    const navigate = useNavigate();

    const repeatTitle =
        state.repeat === 'off'
            ? 'Repeat: Off'
            : state.repeat === 'all'
              ? 'Repeat: All'
              : 'Repeat: One';

    return (
        <footer className={styles.statusBar}>
            <div className={styles.leftControls}>
                <button
                    type="button"
                    className={styles.iconBtn}
                    onClick={() => navigate('/sources')}
                    title="Manage Media Sources"
                    aria-label="Manage Media Sources"
                >
                    <PlusIcon />
                </button>

                <button
                    type="button"
                    className={`${styles.iconBtn} ${state.shuffle ? styles.activeBtn : ''}`}
                    onClick={toggleShuffle}
                    title={state.shuffle ? 'Shuffle: On' : 'Shuffle: Off'}
                    aria-label="Toggle Shuffle"
                    aria-pressed={state.shuffle}
                >
                    <ShuffleIcon />
                </button>

                <button
                    type="button"
                    className={`${styles.iconBtn} ${state.repeat !== 'off' ? styles.activeBtn : ''}`}
                    onClick={cycleRepeat}
                    title={repeatTitle}
                    aria-label={repeatTitle}
                    aria-pressed={state.repeat !== 'off'}
                >
                    <RepeatIcon />
                    {state.repeat === 'one' && <span className={styles.repeatBadge}>1</span>}
                </button>
            </div>

            <div className={styles.centerTotals}>{formatLibrarySummary(statusSummary)}</div>

            <div className={styles.rightStatus}>
                <button
                    type="button"
                    className={styles.sourcePill}
                    onClick={() => navigate('/sources')}
                    title="Switch or configure media sources"
                >
                    {activeSourceConfig.name}
                </button>
            </div>
        </footer>
    );
}
