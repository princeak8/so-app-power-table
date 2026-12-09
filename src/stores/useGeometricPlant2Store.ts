import { stationId } from '@/enums';
import { createPlantSubStore } from './createStationStore';

export const useGeometricPlant2Store = createPlantSubStore(
    'useGeometricPlant2',
    stationId.GeometricPlant2
);
