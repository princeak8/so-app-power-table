import { stationId } from '@/enums';
import { createRealtimeStationStore } from './createStationStore';

export const meppStore = createRealtimeStationStore('mepp', stationId.Mepp);
