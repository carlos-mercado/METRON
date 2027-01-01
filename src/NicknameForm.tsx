import { useState, type FormEvent } from 'react';
import { apiJson } from './api';

interface NicknameFormProps {
    suggestion: string;
    onSaved: (nickname: string) => void;
}

function NicknameForm({ suggestion, onSaved }: NicknameFormProps)
{
    const [nickname, setNickname] = useState(suggestion);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    async function save(event: FormEvent) {
        event.preventDefault();
        setSaving(true);
        setError('');
        try {
            const saved = await apiJson<{ nickname: string }>('/profile', 'PUT', { nickname });
            onSaved(saved.nickname);
        } catch (err) {
            setError((err as Error).message);
            setSaving(false);
        }
    }

    return (
        <>
            <p>Choose the nickname everyone will see on leaderboards.</p>
            <form onSubmit={save}>
                <input
                    required
                    maxLength={20}
                    value={nickname}
                    onChange={event => setNickname(event.target.value)}
                    placeholder="Nickname"
                    aria-label="Nickname"
                />
                <button disabled={saving}>Save</button>
            </form>
            {error && <p role="alert">{error}</p>}
        </>
    );
}

export default NicknameForm;
