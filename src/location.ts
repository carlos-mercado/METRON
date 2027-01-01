import type { Unit } from './leaderboard';

export interface Point {
    lat: number;
    lng: number;
}

export interface Location extends Point {
    accuracy: number; // meters
}

// Asks the browser where the user is. Throws an Error with a message to show them.
export function getLocation(): Promise<Location> {
    return new Promise((resolve, reject) => {
        if (!navigator.geolocation) {
            reject(new Error('Your browser does not support location.'));
            return;
        }
        navigator.geolocation.getCurrentPosition(
            ({ coords }) => resolve({ lat: coords.latitude, lng: coords.longitude, accuracy: coords.accuracy }),
            error => reject(new Error(error.code === 1 // permission denied
                ? 'Please allow location access in your browser settings.'
                : 'Could not find your location. Please try again.')),
            { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 },
        );
    });
}

// Haversine formula, same as geo.py in the backend.
export function distanceMeters(start: Point, end: Point): number {
    const radians = (degrees: number) => degrees * Math.PI / 180;
    const a = Math.sin(radians(end.lat - start.lat) / 2) ** 2
        + Math.cos(radians(start.lat)) * Math.cos(radians(end.lat))
        * Math.sin(radians(end.lng - start.lng) / 2) ** 2;
    return 2 * 6371000 * Math.asin(Math.sqrt(Math.min(1, a)));
}

// Miles for people who lift in pounds, kilometers for everyone else.
export function formatDistance(meters: number, unit: Unit): string {
    return unit === 'lbs' ? `${(meters / 1609.344).toFixed(1)} mi` : `${(meters / 1000).toFixed(1)} km`;
}
