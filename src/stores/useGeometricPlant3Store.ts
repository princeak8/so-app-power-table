import { stationId } from '@/enums';
import { createPlantSubStore } from './createStationStore';

export const useGeometricPlant3Store = createPlantSubStore(
    'useGeometricPlant3',
    stationId.GeometricPlant3
);
