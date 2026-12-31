import assert from 'node:assert/strict';
import test from 'node:test';
import { Ester, Route, interpolateConcentration_CPA, modelledEvents, runSimulation } from '../../logic.ts';
import type { DoseEvent } from '../../logic.ts';
import { CPA_ORAL_PK, cpaOralAmountMG } from './cpaOral.ts';

const concentrationAt = (doseMG: number, elapsedH: number, weightKG: number): number =>
    cpaOralAmountMG(doseMG, elapsedH) * 1e6 / (CPA_ORAL_PK.volumeLPerKG * weightKG * 1000);

test('CPA oral curve matches the reference high-dose and low-dose anchors', () => {
    assert.ok(Math.abs(concentrationAt(100, 3, 70) - 285) < 1);
    assert.ok(Math.abs(concentrationAt(2, 3, 70) - 5.7) < 0.1);
    assert.equal(cpaOralAmountMG(100, -1), 0);
});

test('simulation keeps CPA in its own ng/mL series instead of adding it to E2', () => {
    const event: DoseEvent = {
        id: 'cpa-reference-test',
        route: Route.oral,
        timeH: Date.now() / 3_600_000 - 4,
        doseMG: 100,
        ester: Ester.CPA,
        extras: {},
    };
    const simulation = runSimulation([event], 70);

    assert.ok(simulation);
    assert.equal(modelledEvents([event]).length, 1);
    assert.ok(simulation.concPGmL_CPA.some(value => value > 0));
    assert.ok(simulation.concPGmL_E2.every(value => value === 0));
    assert.ok((interpolateConcentration_CPA(simulation, event.timeH + 3) ?? 0) > 0);
});
