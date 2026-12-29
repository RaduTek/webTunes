import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/controls/Button';
import { Checkbox } from '@/components/controls/Checkbox';
import { ProgressBar } from '@/components/controls/ProgressBar';
import { ServerSourceIcon } from '@/components/icons/SidebarIcons';
import { DEMO_SOURCE_ID } from '@/sources/demo/demoCatalog';
import { useSource } from '@/state/SourceContext';
import type { SourceConnectionConfig } from '@/types/source';
import { SourceNameInput } from './SourceNameInput';
import styles from './SourcesPage.module.css';

function describeSource(source: SourceConnectionConfig): string {
    switch (source.type) {
        case 'demo':
            return 'Built-in offline sample music catalog';
        case 'local': {
            const count = source.skippedCount;
            const skipped = count ? ` • ${count} ${count === 1 ? 'file' : 'files'} skipped` : '';
            return `Local folder • ${source.trackCount ?? 0} songs${skipped}`;
        }
        default:
            return `${source.serverUrl} • ${source.username}`;
    }
}

export function SourcesPage() {
    const {
        sources,
        activeSourceId,
        selectSource,
        connectJellyfin,
        renameSource,
        removeSource,
        demoHidden,
        canHideDemo,
        setHideDemo,
        scan,
        addLocalFolder,
        rescanSource,
        isOnline,
        getSourceUnavailableReason,
        recheckSource,
    } = useSource();
    const navigate = useNavigate();

    const [serverUrl, setServerUrl] = useState('');
    const [displayName, setDisplayName] = useState('');
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const [recheckingId, setRecheckingId] = useState<string | null>(null);

    const [folderError, setFolderError] = useState<string | null>(null);
    const canAddFolders = 'showDirectoryPicker' in window;

    const runFolderAction = async (action: () => Promise<void>) => {
        setFolderError(null);
        try {
            await action();
        } catch (err: unknown) {
            setFolderError(err instanceof Error ? err.message : 'Unable to read the folder.');
        }
    };

    const handleAddFolder = () =>
        runFolderAction(async () => {
            if (await addLocalFolder()) {
                navigate('/music/songs');
            }
        });

    const handleSubmit = async (event: FormEvent) => {
        event.preventDefault();
        setError(null);
        setSuccessMessage(null);

        if (!serverUrl.trim() || !username.trim()) {
            setError('Server URL and username are required.');
            return;
        }

        setSubmitting(true);
        try {
            const added = await connectJellyfin({
                serverUrl,
                username,
                password,
                displayName,
            });
            setSuccessMessage(`Connected to ${added.name}.`);
            setServerUrl('');
            setDisplayName('');
            setUsername('');
            setPassword('');
            navigate('/music/songs');
        } catch (err: unknown) {
            setError(
                err instanceof Error ? err.message : 'Unable to connect to the Jellyfin server.',
            );
        } finally {
            setSubmitting(false);
        }
    };

    const handleRecheck = async (sourceId: string) => {
        setRecheckingId(sourceId);
        try {
            await recheckSource(sourceId);
        } finally {
            setRecheckingId((current) => (current === sourceId ? null : current));
        }
    };

    return (
        <div className={styles.page}>
            <div className={styles.container}>
                <header className={styles.header}>
                    <h1 className={styles.title}>Media Sources</h1>
                    <p className={styles.subtitle}>
                        Add music from this computer, connect a Jellyfin server or switch between
                        libraries. Browser-based iPod sync will plug into this modular layer.
                    </p>
                </header>

                <section className={styles.card}>
                    <h2 className={styles.cardTitle}>Connected Sources</h2>
                    <ul className={styles.sourceList}>
                        {sources.map((source) => {
                            const isActive = source.id === activeSourceId;
                            const unavailableReason = getSourceUnavailableReason(source.id);
                            const isUnavailable = unavailableReason !== null;
                            const isRechecking = recheckingId === source.id;
                            return (
                                <li
                                    key={source.id}
                                    className={`${styles.sourceRow} ${isUnavailable ? styles.sourceRowUnavailable : ''}`}
                                >
                                    <div className={styles.sourceInfo}>
                                        <ServerSourceIcon className={styles.sourceIcon} />
                                        <div>
                                            <div className={styles.sourceName}>
                                                <SourceNameInput
                                                    name={source.name}
                                                    onRename={(name) =>
                                                        renameSource(source.id, name)
                                                    }
                                                />
                                                {isActive && (
                                                    <span className={styles.activeBadge}>
                                                        Active
                                                    </span>
                                                )}
                                                {isUnavailable && (
                                                    <span
                                                        className={styles.unavailableBadge}
                                                        title={unavailableReason}
                                                    >
                                                        Unavailable
                                                    </span>
                                                )}
                                            </div>
                                            <div className={styles.sourceMeta}>
                                                {describeSource(source)}
                                                {isUnavailable && ` • ${unavailableReason}`}
                                            </div>
                                        </div>
                                    </div>

                                    <div className={styles.sourceActions}>
                                        {isUnavailable && isOnline && (
                                            <Button
                                                disabled={isRechecking}
                                                onClick={() => void handleRecheck(source.id)}
                                            >
                                                {isRechecking ? 'Checking...' : 'Retry'}
                                            </Button>
                                        )}
                                        {!isActive && (
                                            <Button
                                                disabled={isUnavailable}
                                                onClick={() => {
                                                    selectSource(source.id);
                                                    navigate('/music/songs');
                                                }}
                                            >
                                                Use Source
                                            </Button>
                                        )}
                                        {source.type === 'local' && canAddFolders && (
                                            <Button
                                                disabled={scan !== null}
                                                onClick={() =>
                                                    runFolderAction(() => rescanSource(source.id))
                                                }
                                            >
                                                Rescan
                                            </Button>
                                        )}
                                        {source.id !== DEMO_SOURCE_ID && (
                                            <Button
                                                color="red"
                                                onClick={() => removeSource(source.id)}
                                            >
                                                Disconnect
                                            </Button>
                                        )}
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                    <div className={styles.listOptions}>
                        <Checkbox
                            checked={demoHidden}
                            disabled={!canHideDemo}
                            onChange={(event) => setHideDemo(event.target.checked)}
                        >
                            Hide demo library
                        </Checkbox>
                        {!canHideDemo && (
                            <span className={styles.sourceMeta}>Add another source first.</span>
                        )}
                    </div>
                </section>

                <section className={styles.card}>
                    <h2 className={styles.cardTitle}>Add Local Folder</h2>
                    <div className={styles.form}>
                        <p className={styles.sourceMeta}>
                            {canAddFolders
                                ? 'Play the music in a folder on this computer. Files stay where they are.'
                                : 'This browser can’t open local folders. Use a Chromium-based browser, over HTTPS or on localhost.'}
                        </p>
                        {scan && (
                            <div role="status" className={`${styles.sourceMeta} ${styles.scan}`}>
                                {scan.total
                                    ? `Scanning "${scan.name}": ${scan.done} of ${scan.total} files`
                                    : `Looking through "${scan.name}"...`}
                                <ProgressBar
                                    value={scan.done}
                                    max={scan.total}
                                    label={`Scanning ${scan.name}`}
                                />
                            </div>
                        )}
                        {folderError && (
                            <div className={styles.errorBox} role="alert">
                                {folderError}
                            </div>
                        )}
                        {canAddFolders && (
                            <div className={styles.formFooter}>
                                <Button
                                    color="blue"
                                    disabled={scan !== null}
                                    onClick={handleAddFolder}
                                >
                                    Choose Folder...
                                </Button>
                            </div>
                        )}
                    </div>
                </section>

                <section className={styles.card}>
                    <h2 className={styles.cardTitle}>Add Jellyfin Server</h2>
                    <form className={styles.form} onSubmit={handleSubmit}>
                        {!isOnline && (
                            <div className={styles.infoBox} role="status">
                                Offline Mode: reconnect to the internet to add a Jellyfin server.
                            </div>
                        )}
                        <div className={styles.field}>
                            <label htmlFor="jf-url" className={styles.label}>
                                Server URL
                            </label>
                            <input
                                id="jf-url"
                                type="text"
                                className={styles.input}
                                placeholder="https://music.example.com or http://localhost:8096"
                                value={serverUrl}
                                onChange={(e) => setServerUrl(e.target.value)}
                                required
                            />
                        </div>

                        <div className={styles.fieldRow}>
                            <div className={styles.field}>
                                <label htmlFor="jf-user" className={styles.label}>
                                    Username
                                </label>
                                <input
                                    id="jf-user"
                                    type="text"
                                    className={styles.input}
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    autoComplete="username"
                                    required
                                />
                            </div>

                            <div className={styles.field}>
                                <label htmlFor="jf-pass" className={styles.label}>
                                    Password
                                </label>
                                <input
                                    id="jf-pass"
                                    type="password"
                                    className={styles.input}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    autoComplete="current-password"
                                />
                            </div>
                        </div>

                        <div className={styles.field}>
                            <label htmlFor="jf-name" className={styles.label}>
                                Display Name (optional)
                            </label>
                            <input
                                id="jf-name"
                                type="text"
                                className={styles.input}
                                placeholder="Home Jellyfin"
                                value={displayName}
                                onChange={(e) => setDisplayName(e.target.value)}
                            />
                        </div>

                        {error && (
                            <div className={styles.errorBox} role="alert">
                                {error}
                            </div>
                        )}
                        {successMessage && (
                            <div className={styles.successBox} role="status">
                                {successMessage}
                            </div>
                        )}

                        <div className={styles.formFooter}>
                            <Button color="blue" type="submit" disabled={submitting || !isOnline}>
                                {submitting ? 'Connecting...' : 'Sign In & Connect'}
                            </Button>
                        </div>
                    </form>
                </section>
            </div>
        </div>
    );
}
