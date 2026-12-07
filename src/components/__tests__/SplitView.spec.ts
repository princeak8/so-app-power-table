import { describe, it, expect, beforeEach } from 'vitest';
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import SplitView from '@/views/SplitView.vue';
import stationStores from '@/stationStores';

describe('SplitView', () => {
    beforeEach(() => {
        setActivePinia(createPinia());
    });

    it('renders two side-by-side tables splitting all stations evenly with continuous S/N', () => {
        const wrapper = mount(SplitView, {
            global: {
                plugins: [createPinia()],
                stubs: {
                    Teleport: true,
                    StationModal: true,
                },
            },
        });

        const tables = wrapper.findAll('table');
        expect(tables).toHaveLength(2);

        const midpoint = Math.ceil(stationStores.length / 2);
        const leftRows = tables[0].findAll('tbody tr');
        const rightRows = tables[1].findAll('tbody tr');

        // Each table has station rows + 1 subtotal row
        expect(leftRows).toHaveLength(midpoint + 1);
        expect(rightRows).toHaveLength(stationStores.length - midpoint + 1);

        // Verify S/N continuity and station names at the boundaries
        expect(leftRows[0].text()).toContain('1');
        expect(leftRows[0].text()).toContain(stationStores[0].name);
        expect(leftRows[midpoint - 1].text()).toContain(String(midpoint));
        expect(leftRows[midpoint - 1].text()).toContain(stationStores[midpoint - 1].name);

        expect(rightRows[0].text()).toContain(String(midpoint + 1));
        expect(rightRows[0].text()).toContain(stationStores[midpoint].name);
        const lastRightIdx = stationStores.length - midpoint - 1;
        expect(rightRows[lastRightIdx].text()).toContain(String(stationStores.length));
        expect(rightRows[lastRightIdx].text()).toContain(stationStores[stationStores.length - 1].name);
    });
});
