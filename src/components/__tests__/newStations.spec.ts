import { describe, it, expect, beforeEach } from 'vitest';
import { nextTick } from 'vue';
import { setActivePinia, createPinia } from 'pinia';
import { stationStore } from '@/helper';
import stationStores from '@/stationStores';
import { cnlStore } from '@/stores/cnlStore';
import { geometricStore } from '@/stores/geometricStore';
import { meppStore } from '@/stores/meppStore';
import { sapeleNippStore } from '@/stores/sapeleNippStore';
import { sapeleSteamStore } from '@/stores/sapeleSteamStore';
import { ibomStore } from '@/stores/ibomStore';

describe('New and Updated Power Stations', () => {
    beforeEach(() => {
        setActivePinia(createPinia());
        localStorage.clear();
    });

    it('registers all requested stations in stationStores with details enabled', () => {
        const expected = [
            'CNL',
            'GEOMETRIC',
            'MEPP',
            'SAPELE NIPP',
            'SAPELE STEAM',
            'IBOM POWER',
        ];

        for (const name of expected) {
            const entry = stationStores.find((s) => s.name === name);
            expect(entry).toBeDefined();
            expect(entry?.showDetails).toBe(true);
        }
    });

    it('resolves and ingests CNL payload', () => {
        const resolved = stationStore('cnl');
        expect(resolved).toBeDefined();
        expect(resolved.$id).toBe('cnl');

        const store = cnlStore();
        store.set({
            id: 'cnl',
            t: '10:16:41',
            units: [
                {
                    id: 'gt21',
                    pd: {
                        mw: '45.5',
                        a: '1800',
                        v: '11.4',
                        mx: '8.2',
                        pf: '0.98',
                        f: '50.0',
                    },
                },
            ],
        });

        expect(store.isConnected).toBe(true);
        expect(store.isConnectionLost).toBe(false);
        expect(store.station.sections).toHaveLength(1);
        expect(store.station.sections[0].id).toBe('gt21');
        expect(store.vals.mw).toBe('45.50');
        expect(store.vals.mx).toBe('8.20');
        expect(store.vals.kv).toBe(11);
        expect(store.vals.t).toBe('10:16:41');
    });

    it('resolves and aggregates all three Geometric plant payloads with time field', async () => {
        const plant1 = stationStore('geometricPlant1');
        const plant2 = stationStore('geometricPlant2');
        const plant3 = stationStore('geometricPlant3');

        expect(plant1).toBeDefined();
        expect(plant2).toBeDefined();
        expect(plant3).toBeDefined();

        const aggStore = geometricStore();
        expect(aggStore.isConnected).toBe(false);
        expect(aggStore.isConnectionLost).toBe(false);

        plant1.set({
            id: 'geometricPlant1',
            units: [
                {
                    id: 'gt1',
                    pd: { mw: '35.0', a: '1400', v: '11.2', mx: '5.5', pf: '0.98', f: '50.0' },
                },
            ],
            time: '10:20:00',
        });

        plant2.set({
            id: 'geometricPlant2',
            units: [
                {
                    id: 'gt2',
                    pd: { mw: '40.5', a: '1600', v: '15.6', mx: '6.5', pf: '0.98', f: '50.0' },
                },
            ],
            time: '10:20:05',
        });

        plant3.set({
            id: 'geometricPlant3',
            units: [
                {
                    id: 'gt3',
                    pd: { mw: '24.5', a: '1000', v: '11.5', mx: '3.0', pf: '0.99', f: '50.0' },
                },
            ],
            time: '10:20:10',
        });

        await nextTick();

        expect(aggStore.isConnected).toBe(true);
        expect(aggStore.isConnectionLost).toBe(false);
        expect(aggStore.vals.mw).toBe('100.00');
        expect(aggStore.vals.mx).toBe('15.00');
        expect(aggStore.vals.kv).toBe(15);
        expect(['10:20:00', '10:20:05', '10:20:10']).toContain(aggStore.vals.t);
        expect(aggStore.station.sections.map((s) => s.id)).toEqual(['gt1', 'gt2', 'gt3']);

        plant1.disconnected();
        expect(aggStore.isConnected).toBe(true);

        plant2.disconnected();
        plant3.disconnected();
        expect(aggStore.isConnected).toBe(false);
        expect(aggStore.isConnectionLost).toBe(true);
    });

    it('handles empty string values in Geometric payloads without NaN', async () => {
        const plant1 = stationStore('geometricPlant1');
        const aggStore = geometricStore();

        plant1.set({
            id: 'geometricPlant1',
            units: [
                {
                    id: 'gt1',
                    pd: { mw: '', a: '', v: '', mx: '', pf: '', f: '' },
                },
            ],
            time: '',
        });

        await nextTick();

        expect(aggStore.isConnected).toBe(true);
        expect(aggStore.vals.mw).toBe('-');
    });

    it('resolves and ingests MEPP payload', () => {
        const resolved = stationStore('mepp');
        expect(resolved).toBeDefined();
        expect(resolved.$id).toBe('mepp');

        const store = meppStore();
        store.set({
            id: 'mepp',
            units: [
                {
                    id: 'gt1',
                    pd: { mw: '22.5', a: '900', v: '11.8', mx: '4.1', pf: '0.98', f: '50.0' },
                },
            ],
            t: '11:00:00',
        });

        expect(store.isConnected).toBe(true);
        expect(store.station.sections).toHaveLength(1);
        expect(store.vals.mw).toBe('22.50');
        expect(store.vals.mx).toBe('4.10');
        expect(store.vals.kv).toBe(11);
        expect(store.vals.t).toBe('11:00:00');
    });

    it('resolves and ingests Sapele NIPP payload with sapeleNippPs id', () => {
        const resolved = stationStore('sapeleNippPs');
        expect(resolved).toBeDefined();
        expect(resolved.$id).toBe('sapeleNipp');

        const store = sapeleNippStore();
        store.set({
            id: 'sapeleNippPs',
            units: [
                { id: 'gt1', pd: { mw: '100.0', a: '1000', v: '15.2', mx: '10.0', pf: '0.98', f: '50.0' } },
                { id: 'gt2', pd: { mw: '95.5', a: '950', v: '15.5', mx: '9.5', pf: '0.98', f: '50.0' } },
                { id: 'gt3', pd: { mw: '0.0', a: '0', v: '0', mx: '0', pf: '0', f: '0' } },
                { id: 'gt4', pd: { mw: '80.5', a: '850', v: '15.1', mx: '8.5', pf: '0.98', f: '50.0' } },
            ],
            t: '12:00:00',
        });

        expect(store.isConnected).toBe(true);
        expect(store.station.id).toBe('sapeleNippPs');
        expect(store.station.sections).toHaveLength(4);
        expect(store.vals.mw).toBe('276.00');
        expect(store.vals.mx).toBe('28.00');
        expect(store.vals.kv).toBe(15);
        expect(store.vals.t).toBe('12:00:00');
    });

    it('resolves and ingests Sapele Steam payload with sapele-steam id', () => {
        const resolved = stationStore('sapele-steam');
        expect(resolved).toBeDefined();
        expect(resolved.$id).toBe('sapele');

        const store = sapeleSteamStore();
        store.set({
            id: 'sapele-steam',
            units: [
                { id: 'st1', pd: { mw: '50.0', a: '500', v: '16.0', mx: '5.0', pf: '0.98', f: '50.0' } },
                { id: 'st2', pd: { mw: '60.0', a: '600', v: '16.2', mx: '6.0', pf: '0.98', f: '50.0' } },
                { id: 'st3', pd: { mw: '0.0', a: '0', v: '0', mx: '0', pf: '0', f: '0' } },
                { id: 'st4', pd: { mw: '0.0', a: '0', v: '0', mx: '0', pf: '0', f: '0' } },
            ],
            t: '12:05:00',
        });

        expect(store.isConnected).toBe(true);
        expect(store.station.id).toBe('sapele-steam');
        expect(store.station.sections).toHaveLength(4);
        expect(store.vals.mw).toBe('110.00');
        expect(store.vals.mx).toBe('11.00');
        expect(store.vals.kv).toBe(16);
        expect(store.vals.t).toBe('12:05:00');
    });

    it('resolves and ingests Ibom Power payload with ibom id', () => {
        const resolved = stationStore('ibom');
        expect(resolved).toBeDefined();
        expect(resolved.$id).toBe('ibom');

        const store = ibomStore();
        store.set({
            id: 'ibom',
            units: [
                {
                    id: 'gt3',
                    pd: { mw: '88.4', a: '1200', v: '11.9', mx: '12.3', pf: '0.99', f: '50.0' },
                },
            ],
            t: '12:10:00',
        });

        expect(store.isConnected).toBe(true);
        expect(store.station.id).toBe('ibom');
        expect(store.station.sections).toHaveLength(1);
        expect(store.station.sections[0].id).toBe('gt3');
        expect(store.vals.mw).toBe('88.40');
        expect(store.vals.mx).toBe('12.30');
        expect(store.vals.kv).toBe(11);
        expect(store.vals.t).toBe('12:10:00');
    });
});
