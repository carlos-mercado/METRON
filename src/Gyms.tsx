import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiJson } from './api';
import { useUnits } from './Context';
import { distanceMeters, formatDistance, getLocation, type Point } from './location';
import './styles/Records.css';

export interface Gym extends Point {
    id: string;
    name: string;
    address?: string;
}

function Gyms()
{
    const { units } = useUnits();
    const [gyms, setGyms] = useState<Gym[] | null>(null);
    const [location, setLocation] = useState<Point | null>(null);
    const [locating, setLocating] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        apiJson<{ gyms: Gym[] }>('/gyms')
            .then(data => setGyms(data.gyms))
            .catch(err => setError(err.message));
    }, []);

    // The location is only used here to sort the list. It is not sent anywhere.
    async function sortByDistance() {
        setLocating(true);
        setError('');
        try {
            setLocation(await getLocation());
        } catch (err) {
            setError((err as Error).message);
        } finally {
            setLocating(false);
        }
    }

    if (!gyms) return <p className="records">{error || 'Loading...'}</p>;

    const sorted = location
        ? [...gyms].sort((a, b) => distanceMeters(location, a) - distanceMeters(location, b))
        : gyms;

    return (
        <main className="records">
            <h1>Gyms</h1>
            <p>Pick a gym to see its leaderboard.</p>
            <button onClick={sortByDistance} disabled={locating}>
                {locating ? 'Finding you...' : 'Sort by distance'}
            </button>
            {error && <p role="alert">{error}</p>}

            <ul className="gymList">
                {sorted.map(gym => (
                    <li key={gym.id}>
                        <Link to={`/gyms/${gym.id}`}>
                            <span>{gym.name}{gym.address && <small>{gym.address}</small>}</span>
                            {location && <span>{formatDistance(distanceMeters(location, gym), units)}</span>}
                        </Link>
                    </li>
                ))}
            </ul>

            <small>
                Some locations © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>
            </small>
        </main>
    );
}

export default Gyms;
