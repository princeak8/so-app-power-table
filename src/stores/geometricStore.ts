import { ref, computed, watch } from 'vue';
import { defineStore } from 'pinia';

import { type powerDropType } from '@/types/index';
import {
    initializeStation,
    currentTime,
    checkPowerDrop,
    mergeVals,
} from '@/helper';
import { useGeometricPlant1Store } from './useGeometricPlant1Store';
import { useGeometricPlant2Store } from './useGeometricPlant2Store';
import { useGeometricPlant3Store } from './useGeometricPlant3Store';
import { stationId, settings } from '@/enums';
import { values, getAverage } from '@/utilities';
import { inStorage, storage } from '@/localStorage';

const storeId = 'geometric';

export const geometricStore = defineStore(storeId, () => {
    const stationStore = ref(initializeStation(stationId.Geometric));
    const { VITE_POWER_SAMPLE_SIZE } = import.meta.env;

    const plant1Store = useGeometricPlant1Store();
    const plant2Store = useGeometricPlant2Store();
    const plant3Store = useGeometricPlant3Store();
    const plantStores = [plant1Store, plant2Store, plant3Store];

    const powerSampleArr = ref<string[]>([]);
    const powerTarget = ref(0);
    const referencePower = ref(0);

    const currPower = ref(0);
    const prevPower = ref(0);

    const powerDrop = ref<powerDropType>({
        drop: 0,
        status: false,
        percentage: 0,
    });

    watch(
        () => powerSampleArr.value.length,
        () => {
            const arr = powerSampleArr.value;
            const sampleSize = inStorage(settings.SampleSize)
                ? storage(settings.SampleSize)
                : VITE_POWER_SAMPLE_SIZE;
            if (arr.length >= sampleSize) {
                powerTarget.value = getAverage(arr);
                referencePower.value = powerTarget.value;
                powerSampleArr.value.shift();
            }
        }
    );

    function disconnected() {
        plantStores.forEach((s) => s.disconnected());
    }

    function connect() {
        plantStores.forEach((s) => s.connect());
    }

    function checkConnection() {
        plantStores.forEach((s) => s.checkConnection());
    }

    function acknowledgePowerDrop() {
        powerDrop.value = { drop: 0, status: false, percentage: 0 };
    }

    const isConnected = computed(() => plantStores.some((s) => s.isConnected));

    const isConnectionLost = computed(
        () => !isConnected.value && plantStores.some((s) => s.isConnectionLost)
    );

    const lastConnected = computed(() => {
        const times = plantStores
            .map((s) => s.lastConnected)
            .filter((time): time is number => typeof time === 'number');
        return times.length > 0 ? Math.max(...times) : undefined;
    });

    const mergedVals = computed(() =>
        mergeVals(plant1Store.vals, plant2Store.vals, plant3Store.vals)
    );

    const vals = computed(() => {
        const { power, mvar, voltage, t } = mergedVals.value;
        const latestPlantTime = plantStores
            .filter((s) => typeof s.lastConnected === 'number' && s.vals?.t)
            .sort((a, b) => (b.lastConnected ?? 0) - (a.lastConnected ?? 0))[0]
            ?.vals?.t;
        const val = values(power, mvar, voltage);
        return { ...val, t: latestPlantTime || t };
    });

    const station = computed(() => {
        const combinedSections = plantStores.flatMap((s) =>
            s.hasData ? s.station.sections : []
        );
        return {
            ...stationStore.value,
            t: vals.value.t || stationStore.value.t,
            sections:
                combinedSections.length > 0
                    ? combinedSections
                    : stationStore.value.sections,
        };
    });

    watch(
        () => vals.value,
        (val) => {
            const loadDropOption = localStorage.getItem(settings.LoadDropOption);
            const declaredPower = localStorage.getItem(storeId);
            const parsedMw = parseFloat(val.mw);
            const hasValidMw =
                val.mw !== '' && val.mw !== '-' && !Number.isNaN(parsedMw);

            if (!hasValidMw) {
                if (
                    loadDropOption &&
                    loadDropOption == settings.DeclaredPower &&
                    declaredPower
                ) {
                    powerTarget.value = parseFloat(declaredPower);
                    referencePower.value = powerTarget.value;
                }
                return;
            }

            prevPower.value = currPower.value;
            currPower.value = parsedMw;

            if (
                loadDropOption &&
                loadDropOption == settings.DeclaredPower &&
                declaredPower
            ) {
                powerTarget.value = parseFloat(declaredPower);
                referencePower.value = powerTarget.value;
            } else {
                powerSampleArr.value.push(val.mw);
            }

            const drop = checkPowerDrop(
                powerTarget.value,
                parsedMw,
                prevPower.value,
                storeId
            );
            if (drop) powerDrop.value = drop;
            if (drop?.status) {
                powerSampleArr.value = [];
                powerTarget.value = 0;
            }
        }
    );

    const timeSinceLastConnection = computed(() => {
        return lastConnected.value != undefined
            ? Math.abs(currentTime() - lastConnected.value)
            : false;
    });

    const targetPower = computed(() => powerTarget.value);
    const referenceLoad = computed(() => referencePower.value);
    const prevLoad = computed(() => prevPower.value);

    return {
        station,
        isConnected,
        isConnectionLost,
        lastConnected,
        powerDrop,
        vals,
        targetPower,
        referenceLoad,
        prevLoad,
        timeSinceLastConnection,
        disconnected,
        connect,
        checkConnection,
        acknowledgePowerDrop,
    };
});
