export enum PvType {
  MONOCRYSTALLINE = 'Monocrystalline',
  POLYCRYSTALLINE = 'Polycrystalline',
  THIN_FILM = 'Thin Film',
}

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface SimulationParams {
  location: Coordinates;
  pvType: PvType;
  systemCapacity: number; // in kWp
  systemLosses: number; // percentage
  tilt: number;
  azimuth: number; // 0 is North, 180 is South
  isOptimized: boolean;
}

export interface MonthlyProduction {
  month: string;
  energy: number; // kWh
}

export interface SimulationResult {
  monthlyProduction: MonthlyProduction[];
  yearlyMean: number; // kWh
  yearlyStdDev: number; // kWh
  calculatedHorizonFactor: number; // 0 to 1, representing blocking
  optimalTilt?: number;
  optimalAzimuth?: number;
  description: string;
}

export interface DistributionPoint {
  production: number;
  probability: number;
}