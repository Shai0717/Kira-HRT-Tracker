import { absorbedThenEliminated } from './kernels.ts';

const fastWeight = 5.2786;
const terminalRate = Math.LN2 / 43.9;
const fastRate = 0.25;
const totalExposureH = 14 / (0.0035 * 60);

export const CPA_ORAL_PK = {
    bioavailability: 0.88,
    absorptionRate: 0.5,
    fastEliminationRate: fastRate,
    terminalEliminationRate: terminalRate,
    fastWeight,
    slowWeight: (totalExposureH - fastWeight / fastRate) * terminalRate,
    volumeLPerKG: 14,
};

/**
 * Approximate oral CPA central amount (mg), adapted from the MIT-licensed
 * Oyama HRT Tracker model and its cited Androcur SmPC parameters.
 */
export function cpaOralAmountMG(doseMG: number, elapsedH: number): number {
    if (!Number.isFinite(doseMG) || doseMG <= 0 || !Number.isFinite(elapsedH) || elapsedH < 0) return 0;
    const { bioavailability, absorptionRate, fastEliminationRate, terminalEliminationRate, fastWeight, slowWeight } = CPA_ORAL_PK;
    return absorbedThenEliminated(elapsedH, doseMG, bioavailability * fastWeight, absorptionRate, fastEliminationRate)
        + absorbedThenEliminated(elapsedH, doseMG, bioavailability * slowWeight, absorptionRate, terminalEliminationRate);
}
