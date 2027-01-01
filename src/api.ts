import { getAuth } from 'firebase/auth';
import app from './firebaseConfig';

const API_BASE = 'https://metron-api.duckdns.org';

export async function apiFetch(path: string, options: RequestInit = {}): Promise<Response> {
    const user = getAuth(app).currentUser;
    if (!user) throw new Error('Please sign in first');

    const token = await user.getIdToken();
    const headers = new Headers(options.headers);
    headers.set('Authorization', `Bearer ${token}`);
    return fetch(`${API_BASE}${path}`, { ...options, headers });
}

// Sends and receives JSON. Throws an Error with the server's message if the request fails.
export async function apiJson<T>(path: string, method = 'GET', body?: object): Promise<T> {
    const response = await apiFetch(path, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: body && JSON.stringify(body),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error ?? 'Something went wrong. Please try again.');
    return data;
}
