import { stationId } from '@/enums';
import { createPlantSubStore } from './createStationStore';

export const useGeometricPlant1Store = createPlantSubStore(
    'useGeometricPlant1',
    stationId.GeometricPlant1
);
