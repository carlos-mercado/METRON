export const LIFTS = ['squat', 'bench', 'deadlift'] as const;
export type Lift = (typeof LIFTS)[number];

export type Unit = 'kg' | 'lbs';

// A submitted one-rep max. Lists of records are always oldest first.
export interface LiftRecord {
    userId: string;
    name: string;
    lift: Lift;
    weight: number;
    unit: Unit;
}

export interface Total {
    userId: string;
    name: string;
    kg: number;
    reached: number; // position of the record that completed this total
}

const KG_PER_LB = 0.45359237;

export function toKg(record: LiftRecord): number {
    return record.unit === 'kg' ? record.weight : record.weight * KG_PER_LB;
}

// For display, e.g. "142.9 kg" or "315 lbs".
export function formatWeight(kg: number, unit: Unit): string {
    const weight = unit === 'kg' ? kg : kg / KG_PER_LB;
    return `${Math.round(weight * 10) / 10} ${unit}`;
}

// Each person's best for one lift, heaviest first. Ties go to whoever got there first.
export function rankLift(records: LiftRecord[], lift: Lift): LiftRecord[] {
    const sorted = records
        .filter(record => record.lift === lift)
        .sort((a, b) => toKg(b) - toKg(a)); // sorting keeps the older of two equal lifts first

    const seen = new Set<string>();
    return sorted.filter(record => {
        if (seen.has(record.userId)) return false;
        seen.add(record.userId);
        return true;
    });
}

// Each person's best lifts added together, heaviest first. A missing lift adds nothing.
export function rankTotals(records: LiftRecord[]): Total[] {
    const totals = new Map<string, Total>();

    for (const lift of LIFTS) {
        for (const record of rankLift(records, lift)) {
            const total = totals.get(record.userId) ?? { userId: record.userId, name: record.name, kg: 0, reached: 0 };
            total.kg += toKg(record);
            total.reached = Math.max(total.reached, records.indexOf(record));
            totals.set(record.userId, total);
        }
    }

    return [...totals.values()].sort((a, b) => b.kg - a.kg || a.reached - b.reached);
}

// The person with the highest total, or undefined if the gym has no records yet.
export function gymMaster(records: LiftRecord[]): Total | undefined {
    return rankTotals(records)[0];
}
