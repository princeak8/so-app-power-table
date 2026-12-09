import { stationId } from '@/enums';
import { createRealtimeStationStore } from './createStationStore';

export const cnlStore = createRealtimeStationStore('cnl', stationId.Cnl);
