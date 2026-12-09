import { stationId } from '@/enums';
import { createRealtimeStationStore } from './createStationStore';

export const sapeleNippStore = createRealtimeStationStore(
    'sapeleNipp',
    stationId.SapeleNipp,
    ['sapeleNippPs']
);
