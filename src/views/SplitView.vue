<template>
    <div class="w-full px-4 py-2">
        <h1 class="text-3xl font-bold text-green-800 text-center mb-4">GENERATION LOSS DETECTION SYSTEM</h1>

        <div class="flex justify-between items-center mb-4">
            <h2 class="text-xl font-bold">Power Stations (Split View)</h2>
            <h2 class="text-xl font-bold">Total: {{ total }}MW</h2>
            <audio ref="alarm" src="/alarm/alert-alarm-1.wav"></audio>
        </div>

        <div class="grid grid-cols-1 xl:grid-cols-2 gap-4 items-start">
            <StationTable
                :stations="leftStations"
                :startSn="1"
                :subtotal="leftTotal"
                subtotalLabel="Table 1 Subtotal:"
                @emitTotal="getStationTotal"
                @resetTotal="resetStationTotal"
                @startAlarm="startAlarm"
                @stopAlarm="stopAlarm"
                @saveLoadDrop="saveLoadDrop"
                @acknowledge="acknowledgeStationIncidence"
            />
            <StationTable
                :stations="rightStations"
                :startSn="midpoint + 1"
                :subtotal="rightTotal"
                subtotalLabel="Table 2 Subtotal:"
                @emitTotal="getStationTotal"
                @resetTotal="resetStationTotal"
                @startAlarm="startAlarm"
                @stopAlarm="stopAlarm"
                @saveLoadDrop="saveLoadDrop"
                @acknowledge="acknowledgeStationIncidence"
            />
        </div>
    </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import axios from 'axios';
import stationStores from '@/stationStores';
import StationTable, { type StationEntry } from '@/components/StationTable.vue';
import { type saveDropData, type acknowledgeStationData } from '@/types';
import { inStorage, storage, putInStorage } from '@/localStorage';
import { settings } from '@/enums';
import { retrieveLoadDropsFromStorage } from '@/helper';

const midpoint = Math.ceil(stationStores.length / 2);
const leftStations = stationStores.slice(0, midpoint) as StationEntry[];
const rightStations = stationStores.slice(midpoint) as StationEntry[];

const stationsTotal = ref<Record<string, string | number>>({});
const alarm = ref<HTMLAudioElement | null>(null);

const formatTotal = (sum: number): string => {
    return sum.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
};

const sumStations = (stations: StationEntry[]): string => {
    const sum = stations.reduce((acc, entry) => {
        const stationId = entry.store().station?.id;
        if (!stationId) return acc;
        const val = parseFloat(String(stationsTotal.value[stationId] ?? 0));
        return acc + (Number.isNaN(val) ? 0 : val);
    }, 0);
    return formatTotal(sum);
};

onMounted(() => {
    // Seed totals from already-connected stores when navigating from another route
    stationStores.forEach((entry) => {
        const store = entry.store();
        const stationId = store.station?.id;
        const mw = store.vals?.mw;
        if (stationId && store.isConnected && mw !== '' && mw !== '-' && mw !== undefined) {
            stationsTotal.value[stationId] = mw;
        }
    });
});

function saveLoadDrop(data: saveDropData) {
    data.calType = inStorage(settings.LoadDropOption)
        ? String(storage(settings.LoadDropOption))
        : String(import.meta.env.VITE_DB_CAL_TYPE);
    const url = `${import.meta.env.VITE_DB_URL}load_drop/save`;
    axios.post(url, data).catch((err) => {
        console.log('error saving load drop:', err);
        storeLoadDropInStorage(data);
    });
}

function storeLoadDropInStorage(data: saveDropData) {
    const loadDrops = inStorage(settings.LoadDropsData) ? retrieveLoadDropsFromStorage() : [];
    loadDrops.push(data);
    putInStorage(settings.LoadDropsData, JSON.stringify(loadDrops));
}

function acknowledgeStationIncidence(data: acknowledgeStationData) {
    const url = `${import.meta.env.VITE_DB_URL}load_drop/acknowledge_station`;
    axios
        .post(url, data)
        .then((res) => {
            console.log('response:', res);
        })
        .catch((err) => {
            console.log('error:', err);
        });
}

function startAlarm() {
    if (alarm.value) {
        alarm.value.play();
    }
}

const stopAlarm = () => {
    if (alarm.value) {
        alarm.value.pause();
        alarm.value.currentTime = 0;
    }
};

const getStationTotal = (id: string, stationVal: string | number) => {
    stationsTotal.value[id] = stationVal;
};

const resetStationTotal = (id: string) => {
    stationsTotal.value[id] = 0;
};

const leftTotal = computed(() => sumStations(leftStations));
const rightTotal = computed(() => sumStations(rightStations));
const total = computed(() => sumStations(stationStores as StationEntry[]));
</script>
