export type VehicleType = "motor" | "mobil";

export interface Workshop {
  id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  distance: number;
  distanceLabel: string;
  type: string;
  supportedVehicleTypes: VehicleType[];
  serviceTypeConfirmationRequired: boolean;
  serviceTypeMessage: string;
  openingHours?: string;
  phone?: string;
  website?: string;
}
