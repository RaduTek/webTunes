import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ServerSourceIcon } from '@/components/icons/SidebarIcons';
import { DEMO_SOURCE_ID } from '@/sources/demo/demoCatalog';
import { useSource } from '@/state/SourceContext';
import styles from './SourcesPage.module.css';

export function SourcesPage() {
    const { sources, activeSourceId, selectSource, connectJellyfin, removeSource } = useSource();
    const navigate = useNavigate();

    const [serverUrl, setServerUrl] = useState('');
    const [displayName, setDisplayName] = useState('');
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);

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

    return (
        <div className={styles.page}>
            <div className={styles.container}>
                <header className={styles.header}>
                    <h1 className={styles.title}>Media Sources</h1>
                    <p className={styles.subtitle}>
                        Connect a Jellyfin server or switch between available libraries. Additional
                        sources and browser-based iPod sync will plug into this modular layer.
                    </p>
                </header>

                <section className={styles.card}>
                    <h2 className={styles.cardTitle}>Connected Sources</h2>
                    <ul className={styles.sourceList}>
                        {sources.map((source) => {
                            const isActive = source.id === activeSourceId;
                            return (
                                <li key={source.id} className={styles.sourceRow}>
                                    <div className={styles.sourceInfo}>
                                        <ServerSourceIcon className={styles.sourceIcon} />
                                        <div>
                                            <div className={styles.sourceName}>
                                                {source.name}
                                                {isActive && (
                                                    <span className={styles.activeBadge}>
                                                        Active
                                                    </span>
                                                )}
                                            </div>
                                            <div className={styles.sourceMeta}>
                                                {source.type === 'demo'
                                                    ? 'Built-in offline sample music catalog'
                                                    : `${source.serverUrl} • ${source.username}`}
                                            </div>
                                        </div>
                                    </div>

                                    <div className={styles.sourceActions}>
                                        {!isActive && (
                                            <button
                                                type="button"
                                                className={styles.metalBtn}
                                                onClick={() => {
                                                    selectSource(source.id);
                                                    navigate('/music/songs');
                                                }}
                                            >
                                                Use Source
                                            </button>
                                        )}
                                        {source.id !== DEMO_SOURCE_ID && (
                                            <button
                                                type="button"
                                                className={`${styles.metalBtn} ${styles.dangerBtn}`}
                                                onClick={() => removeSource(source.id)}
                                            >
                                                Disconnect
                                            </button>
                                        )}
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                </section>

                <section className={styles.card}>
                    <h2 className={styles.cardTitle}>Add Jellyfin Server</h2>
                    <form className={styles.form} onSubmit={handleSubmit}>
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
                            <button
                                type="submit"
                                className={styles.primaryBtn}
                                disabled={submitting}
                            >
                                {submitting ? 'Connecting...' : 'Sign In & Connect'}
                            </button>
                        </div>
                    </form>
                </section>
            </div>
        </div>
    );
}
