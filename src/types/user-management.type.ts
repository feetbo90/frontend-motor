export interface ManagedUser {
  id: number | string;
  name: string;
  email: string;
}

export type ManagedUserListResponse =
  | ManagedUser[]
  | {
      data?: ManagedUser[];
      result?: ManagedUser[];
      users?: ManagedUser[];
    };

export interface UpdateUserPasswordResponse {
  message?: string;
}
