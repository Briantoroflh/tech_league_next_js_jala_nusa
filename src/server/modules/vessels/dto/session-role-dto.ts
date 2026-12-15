export type RoleCode = "NELAYAN" | "PETUGAS_DERMAGA";

export interface RoleDto {
  roleId: number;
  roleCode: RoleCode;
  roleName: string;
}

export interface SessionRoleDto {
  userId: number;
  fullName: string;
  email: string | null;
  isDemoAccount: boolean;
  role: RoleDto;
}
