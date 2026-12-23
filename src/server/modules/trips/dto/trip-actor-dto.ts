export interface TripActorDto {
  userId: number;
  fullName: string;
  email: string | null;
  roleCode: "NELAYAN" | "PETUGAS_DERMAGA";
}
