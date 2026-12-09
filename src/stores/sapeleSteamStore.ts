import { stationId } from '@/enums';
import { createRealtimeStationStore } from './createStationStore';

export const sapeleSteamStore = createRealtimeStationStore(
    'sapele',
    stationId.SapeleSteam,
    ['sapele-steam']
);
