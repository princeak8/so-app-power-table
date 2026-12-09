import { ref, computed, watch } from 'vue';
import { defineStore } from 'pinia';

import {
    type stationType,
    type powerDropType,
    type singleStoreValsType,
} from '@/types/index';
import {
    initializeStation,
    normalizeStationPayload,
    currentTime,
    checkPowerDrop,
    getPower,
    getMvar,
    getVoltage,
} from '@/helper';
import { settings } from '@/enums';
import { values, getAverage } from '@/utilities';
import { inStorage, storage } from '@/localStorage';

/**
 * Resolve declared power from localStorage using the store id or fallback aliases.
 */
function getDeclaredPower(storeId: string, aliases: string[]): string | null {
    const primary = localStorage.getItem(storeId);
    if (primary) return primary;

    for (const alias of aliases) {
        const val = localStorage.getItem(alias);
        if (val) return val;
    }

    return null;
}

/**
 * Factory for single-endpoint realtime power station Pinia stores.
 */
export function createRealtimeStationStore(
    storeId: string,
    initialStationId: string,
    declaredPowerAliases: string[] = []
) {
    return defineStore(storeId, () => {
        const stationStore = ref(initializeStation(initialStationId));
        const { VITE_POWER_SAMPLE_SIZE } = import.meta.env;

        const connected = ref(false);
        const connectionLost = ref(false);
        const lastConnectedTime = ref<number>();

        const mw = ref();
        const mx = ref();
        const kv = ref();
        const t = ref<string>();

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

        function set(data: stationType | any) {
            const normalized = normalizeStationPayload(data);

            stationStore.value = normalized;
            mw.value = getPower(normalized.sections, true);
            mx.value = getMvar(normalized.sections, true);
            kv.value = getVoltage(normalized.sections);
            t.value = normalized.t;

            const loadDropOption = localStorage.getItem(settings.LoadDropOption);
            const declaredPower = getDeclaredPower(storeId, declaredPowerAliases);

            if (mw.value?.status) {
                prevPower.value = currPower.value;
                currPower.value = parseFloat(mw.value.pwr);

                if (
                    loadDropOption &&
                    loadDropOption == settings.DeclaredPower &&
                    declaredPower
                ) {
                    powerTarget.value = parseFloat(declaredPower);
                    referencePower.value = powerTarget.value;
                } else if (mw.value.pwr) {
                    powerSampleArr.value.push(mw.value.pwr);
                }

                const drop = checkPowerDrop(
                    powerTarget.value,
                    currPower.value,
                    prevPower.value,
                    storeId
                );
                if (drop) powerDrop.value = drop;
                if (drop?.status) {
                    powerSampleArr.value = [];
                    powerTarget.value = 0;
                }
            } else if (
                loadDropOption &&
                loadDropOption == settings.DeclaredPower &&
                declaredPower
            ) {
                powerTarget.value = parseFloat(declaredPower);
                referencePower.value = powerTarget.value;
            }

            connect();
            lastConnectedTime.value = currentTime();
        }

        function disconnected() {
            connected.value = false;
            connectionLost.value = true;
        }

        function connect() {
            connected.value = true;
            connectionLost.value = false;
        }

        function checkConnection() {
            if (lastConnectedTime.value != undefined) {
                if (
                    Math.abs(currentTime() - lastConnectedTime.value) >=
                    import.meta.env.VITE_MAX_NO_UPDATE_TIME
                ) {
                    disconnected();
                }
            } else if (connected.value) {
                disconnected();
            }
        }

        function acknowledgePowerDrop() {
            powerDrop.value = { drop: 0, status: false, percentage: 0 };
        }

        const station = computed(() => stationStore.value);
        const isConnected = computed(() => connected.value);
        const isConnectionLost = computed(() => connectionLost.value);
        const lastConnected = computed(() => lastConnectedTime.value);
        const vals = computed(() => {
            const val = values(mw.value, mx.value, kv.value);
            return { ...val, t: t.value };
        });
        const targetPower = computed(() => powerTarget.value);
        const referenceLoad = computed(() => referencePower.value);
        const prevLoad = computed(() => prevPower.value);
        const timeSinceLastConnection = computed(() => {
            return lastConnectedTime.value != undefined
                ? Math.abs(currentTime() - lastConnectedTime.value)
                : false;
        });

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
            set,
            disconnected,
            connect,
            checkConnection,
            acknowledgePowerDrop,
        };
    });
}

/**
 * Factory for sub-plant Pinia stores whose telemetry is aggregated by a parent station store.
 */
export function createPlantSubStore(storeId: string, initialStationId: string) {
    return defineStore(storeId, () => {
        const stationStore = ref(initializeStation(initialStationId));

        const connected = ref(false);
        const connectionLost = ref(false);
        const lastConnectedTime = ref<number>();
        const hasReceivedData = ref(false);

        const mw = ref();
        const mx = ref();
        const kv = ref();
        const t = ref<string>();

        function set(data: stationType | any) {
            const normalized = normalizeStationPayload(data);

            stationStore.value = normalized;
            mw.value = getPower(normalized.sections, true);
            mx.value = getMvar(normalized.sections, true);
            kv.value = getVoltage(normalized.sections);
            t.value = normalized.t;
            hasReceivedData.value = true;

            connect();
            lastConnectedTime.value = currentTime();
        }

        function disconnected() {
            connected.value = false;
            connectionLost.value = true;
        }

        function connect() {
            connected.value = true;
            connectionLost.value = false;
        }

        function checkConnection() {
            if (lastConnectedTime.value != undefined) {
                if (
                    Math.abs(currentTime() - lastConnectedTime.value) >=
                    import.meta.env.VITE_MAX_NO_UPDATE_TIME
                ) {
                    disconnected();
                }
            } else if (connected.value) {
                disconnected();
            }
        }

        const station = computed(() => stationStore.value);
        const isConnected = computed(() => connected.value);
        const isConnectionLost = computed(() => connectionLost.value);
        const lastConnected = computed(() => lastConnectedTime.value);
        const hasData = computed(() => hasReceivedData.value);
        const vals = computed((): singleStoreValsType => {
            return {
                power: mw.value,
                voltage: kv.value,
                mvar: mx.value,
                t: t.value ?? '',
            };
        });
        const timeSinceLastConnection = computed(() => {
            return lastConnectedTime.value != undefined
                ? Math.abs(currentTime() - lastConnectedTime.value)
                : false;
        });

        return {
            station,
            isConnected,
            isConnectionLost,
            lastConnected,
            hasData,
            vals,
            timeSinceLastConnection,
            set,
            disconnected,
            connect,
            checkConnection,
        };
    });
}
