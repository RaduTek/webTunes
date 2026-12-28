import { useEffect, useRef, useState } from 'react';
import styles from './SourcesPage.module.css';

const SAVE_DELAY_MS = 500;

/** A source's name, editable in place and saved once typing pauses. */
export function SourceNameInput({
    name,
    onRename,
}: {
    name: string;
    onRename: (name: string) => void;
}) {
    const [draft, setDraft] = useState(name);
    const save = () => {
        const trimmed = draft.trim();
        // A source can't go without a name, so an empty box saves nothing
        if (trimmed && trimmed !== name) {
            onRename(trimmed);
        }
    };
    const saveRef = useRef(save);
    saveRef.current = save;

    useEffect(() => {
        const timer = window.setTimeout(() => saveRef.current(), SAVE_DELAY_MS);
        return () => window.clearTimeout(timer);
    }, [draft]);

    // Leaving the page mustn't lose what was typed just before
    useEffect(() => () => saveRef.current(), []);

    return (
        <input
            type="text"
            className={`${styles.input} ${styles.nameInput}`}
            value={draft}
            size={Math.max(12, draft.length + 1)}
            aria-label={`Name of ${name}`}
            spellCheck={false}
            onChange={(event) => setDraft(event.target.value)}
            onBlur={() => {
                save();
                setDraft(draft.trim() || name);
            }}
            onKeyDown={(event) => {
                if (event.key === 'Enter') {
                    event.currentTarget.blur();
                }
            }}
        />
    );
}
