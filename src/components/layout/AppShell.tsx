import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { QueueSidebar } from './QueueSidebar';
import { Sidebar } from './Sidebar';
import { StatusBar } from './StatusBar';
import { TopBar } from './TopBar';
import styles from './AppShell.module.css';

const DEFAULT_SIDEBAR_WIDTH = 185;
const MIN_SIDEBAR_WIDTH = 150;
const MAX_SIDEBAR_WIDTH = 320;
const DEFAULT_QUEUE_WIDTH = 220;
const MIN_QUEUE_WIDTH = 180;
const MAX_QUEUE_WIDTH = 360;
const STORAGE_ARTWORK_KEY = 'webtunes.showArtwork.v1';
const STORAGE_QUEUE_KEY = 'webtunes.showQueue.v1';

/** A boolean that is remembered between visits, off by default. */
function useStoredFlag(key: string) {
    const [flag, setFlag] = useState(() => {
        try {
            return localStorage.getItem(key) === 'true';
        } catch {
            return false;
        }
    });

    useEffect(() => {
        try {
            localStorage.setItem(key, String(flag));
        } catch {
            // Ignore storage errors.
        }
    }, [key, flag]);

    return [flag, setFlag] as const;
}

export function AppShell({ children }: { children: ReactNode }) {
    const [sidebarWidth, setSidebarWidth] = useState(DEFAULT_SIDEBAR_WIDTH);
    const [queueWidth, setQueueWidth] = useState(DEFAULT_QUEUE_WIDTH);
    const draggingRef = useRef<'sidebar' | 'queue' | null>(null);
    const [showArtwork, setShowArtwork] = useStoredFlag(STORAGE_ARTWORK_KEY);
    const [showQueue, setShowQueue] = useStoredFlag(STORAGE_QUEUE_KEY);

    const handleMouseMove = useCallback((event: MouseEvent) => {
        if (!draggingRef.current) {
            return;
        }
        if (draggingRef.current === 'sidebar') {
            setSidebarWidth(
                Math.max(MIN_SIDEBAR_WIDTH, Math.min(MAX_SIDEBAR_WIDTH, event.clientX)),
            );
        } else {
            const width = window.innerWidth - event.clientX;
            setQueueWidth(Math.max(MIN_QUEUE_WIDTH, Math.min(MAX_QUEUE_WIDTH, width)));
        }
    }, []);

    const handleMouseUp = useCallback(() => {
        if (draggingRef.current) {
            draggingRef.current = null;
            document.body.style.cursor = '';
        }
    }, []);

    useEffect(() => {
        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseup', handleMouseUp);
        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };
    }, [handleMouseMove, handleMouseUp]);

    const startResizing = (target: 'sidebar' | 'queue') => {
        draggingRef.current = target;
        document.body.style.cursor = 'col-resize';
    };

    return (
        <div className={styles.shell}>
            <TopBar sidebarWidth={sidebarWidth} />
            <div className={styles.body}>
                <Sidebar width={sidebarWidth} showArtwork={showArtwork} />
                <div
                    className={styles.resizer}
                    onMouseDown={() => startResizing('sidebar')}
                    role="separator"
                    aria-orientation="vertical"
                    aria-label="Resize sidebar"
                />
                <main className={styles.innerFrame}>{children}</main>
                {showQueue && (
                    <>
                        <div
                            className={styles.resizer}
                            onMouseDown={() => startResizing('queue')}
                            role="separator"
                            aria-orientation="vertical"
                            aria-label="Resize queue"
                        />
                        <QueueSidebar width={queueWidth} />
                    </>
                )}
            </div>
            <StatusBar
                showArtwork={showArtwork}
                onToggleArtwork={() => setShowArtwork((shown) => !shown)}
                showQueue={showQueue}
                onToggleQueue={() => setShowQueue((shown) => !shown)}
            />
        </div>
    );
}
