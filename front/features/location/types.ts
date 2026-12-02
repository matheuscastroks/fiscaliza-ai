export type RadiusMeters = 500 | 1000 | 2000 | 5000;
export type Neighborhood = { id: string; name: string };
export type Point = { latitude: number; longitude: number };
export type CapturedDeviceLocation = Point & { accuracyMeters: number | null; capturedAt: number };
export type TerritorySelection =
  | { kind: 'municipality' }
  | { kind: 'neighborhood'; id?: string; name: string }
  | ({ kind: 'radius'; radiusMeters: RadiusMeters; neighborhood: Neighborhood | null; accuracyMeters?: number | null; capturedAt?: number } & Point);
