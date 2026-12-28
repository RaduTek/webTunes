import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Sidebar } from './Sidebar';
import { StatusBar } from './StatusBar';
import { TopBar } from './TopBar';
import styles from './AppShell.module.css';

const DEFAULT_SIDEBAR_WIDTH = 185;
const MIN_SIDEBAR_WIDTH = 150;
const MAX_SIDEBAR_WIDTH = 320;
const STORAGE_ARTWORK_KEY = 'webtunes.showArtwork.v1';

export function AppShell({ children }: { children: ReactNode }) {
    const [sidebarWidth, setSidebarWidth] = useState(DEFAULT_SIDEBAR_WIDTH);
    const draggingRef = useRef(false);
    const [showArtwork, setShowArtwork] = useState(() => {
        try {
            return localStorage.getItem(STORAGE_ARTWORK_KEY) === 'true';
        } catch {
            return false;
        }
    });

    useEffect(() => {
        try {
            localStorage.setItem(STORAGE_ARTWORK_KEY, String(showArtwork));
        } catch {
            // Ignore storage errors.
        }
    }, [showArtwork]);

    const handleMouseMove = useCallback((event: MouseEvent) => {
        if (!draggingRef.current) {
            return;
        }
        const clamped = Math.max(MIN_SIDEBAR_WIDTH, Math.min(MAX_SIDEBAR_WIDTH, event.clientX));
        setSidebarWidth(clamped);
    }, []);

    const handleMouseUp = useCallback(() => {
        if (draggingRef.current) {
            draggingRef.current = false;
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

    const startResizing = () => {
        draggingRef.current = true;
        document.body.style.cursor = 'col-resize';
    };

    return (
        <div className={styles.shell}>
            <TopBar sidebarWidth={sidebarWidth} />
            <div className={styles.body}>
                <Sidebar width={sidebarWidth} showArtwork={showArtwork} />
                <div
                    className={styles.resizer}
                    onMouseDown={startResizing}
                    role="separator"
                    aria-orientation="vertical"
                    aria-label="Resize sidebar"
                />
                <main className={styles.innerFrame}>{children}</main>
            </div>
            <StatusBar
                showArtwork={showArtwork}
                onToggleArtwork={() => setShowArtwork((shown) => !shown)}
            />
        </div>
    );
}
