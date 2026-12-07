<template>
    <div class="w-full overflow-x-auto">
        <table class="w-full border-collapse border border-gray-300 font-bold">
            <thead>
                <tr class="bg-black text-white font-extrabold text-xs">
                    <th :class="cellClasses">S/N</th>
                    <th :class="cellClasses">Station</th>
                    <th :class="cellClasses">Power(MW)</th>
                    <th :class="cellClasses">REACTIVE POWER (MVar)</th>
                    <th :class="cellClasses">VOLTAGE (kV)</th>
                    <th :class="cellClasses">STATUS</th>
                    <th :class="cellClasses">Declared Load</th>
                </tr>
            </thead>
            <tbody>
                <StationRow
                    v-for="(station, i) in stations"
                    :key="station.name"
                    :sn="startSn + i"
                    :name="station.name"
                    :store="station.store()"
                    :showDetails="station.showDetails"
                    :classes="cellClasses"
                    @emitTotal="(id, total) => emits('emitTotal', id, total)"
                    @resetTotal="(id) => emits('resetTotal', id)"
                    @startAlarm="() => emits('startAlarm')"
                    @stopAlarm="() => emits('stopAlarm')"
                    @saveLoadDrop="(data) => emits('saveLoadDrop', data)"
                    @acknowledge="(data) => emits('acknowledge', data)"
                />
                <tr v-if="subtotal !== undefined">
                    <td colspan="6" :class="cellClasses" class="text-right font-bold">{{ subtotalLabel }}</td>
                    <td :class="cellClasses" class="font-bold">{{ subtotal }}MW</td>
                </tr>
            </tbody>
        </table>
    </div>
</template>

<script setup lang="ts">
import type { StoreGeneric } from 'pinia';
import StationRow from '@/components/StationRow.vue';

export interface StationEntry {
    name: string;
    store: () => StoreGeneric;
    showDetails: boolean;
}

withDefaults(
    defineProps<{
        stations: StationEntry[];
        startSn?: number;
        cellClasses?: string;
        subtotal?: string | number;
        subtotalLabel?: string;
    }>(),
    {
        startSn: 1,
        cellClasses: 'border border-gray-300 px-1.5 py-1 text-xs',
        subtotalLabel: 'Subtotal:',
    }
);

const emits = defineEmits([
    'emitTotal',
    'resetTotal',
    'startAlarm',
    'stopAlarm',
    'saveLoadDrop',
    'acknowledge',
]);
</script>
