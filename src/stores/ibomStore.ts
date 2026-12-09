import { stationId } from '@/enums';
import { createRealtimeStationStore } from './createStationStore';

export const ibomStore = createRealtimeStationStore('ibom', stationId.Ibom);
