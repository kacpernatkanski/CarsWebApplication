import type { CarPhoto } from './CarPhoto';
import type { Feature } from './Feature';

export interface Car {
  id: string;
  brand: string;
  model: string;
  doorsNumber: number;
  luggageCapacity: number;
  engineCapacity: number;
  fuelType: string;
  productionDate: string;
  averageFuelConsumption: number;
  bodyType: string;
  photos: CarPhoto[];
  features: Feature[];
}

export type NewCar = Omit<Car, 'id' | 'photos' | 'features'>;