import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getAuth } from 'firebase/auth';
import { apiJson } from './api';
import { useAuth } from './Auth';
import { useUnits } from './Context';
import app from './firebaseConfig';
import type { Gym } from './Gyms';
import NicknameForm from './NicknameForm';
import { LIFTS, formatWeight, gymMaster, rankLift, toKg, type Lift, type LiftRecord } from './leaderboard';
import { getLocation } from './location';
import './styles/Records.css';

function googleFirstName(): string {
    const name = getAuth(app).currentUser?.displayName ?? '';
    return name.split(' ')[0].slice(0, 20);
}

function Records()
{
    const { gymId } = useParams();
    const { userId } = useAuth();
    const { units } = useUnits();
    const [gymName, setGymName] = useState('');
    const [records, setRecords] = useState<LiftRecord[] | null>(null);
    const [nickname, setNickname] = useState<string | null>(null);
    const [editingNickname, setEditingNickname] = useState(false);
    const [lift, setLift] = useState<Lift>('squat');
    const [weight, setWeight] = useState('');
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    const recordsPath = `/gyms/${gymId}/records`;

    useEffect(() => {
        async function load() {
            try {
                const [gymData, recordData, profile] = await Promise.all([
                    apiJson<{ gyms: Gym[] }>('/gyms'),
                    apiJson<{ records: LiftRecord[] }>(recordsPath),
                    apiJson<{ nickname: string | null }>('/profile'),
                ]);
                setGymName(gymData.gyms.find(gym => gym.id === gymId)?.name ?? '');
                setRecords(recordData.records);
                setNickname(profile.nickname);
            } catch (err) {
                setError((err as Error).message);
            }
        }
        load();
    }, [gymId, recordsPath]);

    async function submitRecord(event: FormEvent) {
        event.preventDefault();
        setSaving(true);
        setError('');
        try {
            const location = await getLocation();
            const submission = { lift, weight: Number(weight), unit: units, ...location };
            const { record } = await apiJson<{ record: LiftRecord }>(recordsPath, 'POST', submission);
            setRecords([...(records ?? []), record]);
            setWeight('');
        } catch (err) {
            setError((err as Error).message);
        } finally {
            setSaving(false);
        }
    }

    function nicknameSaved(name: string) {
        setNickname(name);
        setEditingNickname(false);
        setRecords((records ?? []).map(record => record.userId === userId ? { ...record, name } : record));
    }

    if (!records) return <p className="records">{error || 'Loading...'}</p>;

    const master = gymMaster(records);
    const ranked = rankLift(records, lift);

    return (
        <main className="records">
            <p><Link to="/gyms">All gyms</Link></p>
            <section className="gymMaster">
                <h1>{gymName}</h1>
                {master
                    ? <p>👑 Gym Master {master.name}: {formatWeight(master.kg, units)} total</p>
                    : <p>No gym master yet. Submit a PR to claim the title.</p>}
            </section>

            <div className="liftTabs">
                {LIFTS.map(name => (
                    <button key={name} aria-pressed={name === lift} onClick={() => setLift(name)}>
                        {name}
                    </button>
                ))}
            </div>

            {ranked.length === 0 && <p>No {lift} records yet.</p>}
            <ol>
                {ranked.map((record, index) => (
                    <li key={record.userId} className={record.userId === userId ? 'ownRecord' : ''}>
                        <span>{index + 1}. {record.name}</span>
                        <span>{formatWeight(toKg(record), units)}</span>
                    </li>
                ))}
            </ol>

            {!nickname || editingNickname ? (
                <NicknameForm suggestion={nickname ?? googleFirstName()} onSaved={nicknameSaved} />
            ) : (
                <>
                    <form onSubmit={submitRecord}>
                        <input
                            type="number"
                            min="0.5"
                            step="any"
                            required
                            value={weight}
                            onChange={event => setWeight(event.target.value)}
                            placeholder={`${lift} 1RM (${units})`}
                            aria-label={`${lift} one-rep max in ${units}`}
                        />
                        <button disabled={saving}>{saving ? 'Checking...' : 'Submit PR'}</button>
                    </form>
                    {error && <p role="alert">{error}</p>}
                    <small>You must be at the gym to submit. Your location is checked but not saved.</small>
                    <p><button onClick={() => setEditingNickname(true)}>Change nickname ({nickname})</button></p>
                </>
            )}
        </main>
    );
}

export default Records;
