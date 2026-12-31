export const LIFTS = ['squat', 'bench', 'deadlift'] as const;
export type Lift = (typeof LIFTS)[number];

// A submitted one-rep max.
export interface LiftRecord {
    userId: string;
    lift: Lift;
    weight: number;
    unit: 'kg' | 'lbs';
    date: number; // ms since epoch
}

export interface Total {
    userId: string;
    kg: number;
    date: number; // when this total was reached
}

const KG_PER_LB = 0.45359237;

export function toKg(record: LiftRecord): number {
    return record.unit === 'kg' ? record.weight : record.weight * KG_PER_LB;
}

// Each person's best for one lift, heaviest first. Ties go to whoever got there first.
export function rankLift(records: LiftRecord[], lift: Lift): LiftRecord[] {
    const sorted = records
        .filter(record => record.lift === lift)
        .sort((a, b) => toKg(b) - toKg(a) || a.date - b.date);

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
            const total = totals.get(record.userId) ?? { userId: record.userId, kg: 0, date: 0 };
            total.kg += toKg(record);
            total.date = Math.max(total.date, record.date);
            totals.set(record.userId, total);
        }
    }

    return [...totals.values()].sort((a, b) => b.kg - a.kg || a.date - b.date);
}

// The person with the highest total, or undefined if the gym has no records yet.
export function gymMaster(records: LiftRecord[]): Total | undefined {
    return rankTotals(records)[0];
}
