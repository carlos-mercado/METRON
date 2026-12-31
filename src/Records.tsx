import { useEffect, useState, type FormEvent } from 'react';
import { apiFetch } from './api';
import { useAuth } from './Auth';
import { useUnits } from './Context';
import { LIFTS, formatWeight, gymMaster, rankLift, toKg, type Lift, type LiftRecord } from './leaderboard';
import './styles/Records.css';

// Everyone shares one gym until people can create and join their own.
const RECORDS_PATH = '/gyms/metron/records';

function Records()
{
    const { userId } = useAuth();
    const { units } = useUnits();
    const [records, setRecords] = useState<LiftRecord[] | null>(null);
    const [lift, setLift] = useState<Lift>('squat');
    const [weight, setWeight] = useState('');
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        async function load() {
            try {
                const response = await apiFetch(RECORDS_PATH);
                if (!response.ok) throw new Error(`Status ${response.status}`);
                setRecords((await response.json()).records);
            } catch (err) {
                console.error('Failed to load records:', err);
                setError('Could not load the leaderboard.');
            }
        }
        load();
    }, []);

    async function submitRecord(event: FormEvent) {
        event.preventDefault();
        setSaving(true);
        setError('');
        try {
            const response = await apiFetch(RECORDS_PATH, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ lift, weight: Number(weight), unit: units }),
            });
            const data = await response.json();
            if (response.ok) {
                setRecords([...(records ?? []), data.record]);
                setWeight('');
            } else {
                setError(data.error);
            }
        } catch (err) {
            console.error('Failed to submit record:', err);
            setError('Could not submit your PR.');
        } finally {
            setSaving(false);
        }
    }

    if (!records) return <p className="records">{error || 'Loading...'}</p>;

    const master = gymMaster(records);
    const ranked = rankLift(records, lift);

    return (
        <main className="records">
            <section className="gymMaster">
                <h1>Gym Master</h1>
                {master
                    ? <p>👑 {master.name}: {formatWeight(master.kg, units)} total</p>
                    : <p>No one yet. Submit a PR to claim the title.</p>}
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
                <button disabled={saving}>Submit PR</button>
            </form>
            {error && <p role="alert">{error}</p>}
        </main>
    );
}

export default Records;
