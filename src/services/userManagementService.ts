import { useAxios } from "@/composables/useAxios";
import type {
  ManagedUser,
  ManagedUserListResponse,
  UpdateUserPasswordResponse,
} from "@/types/user-management.type";

function normalizeUsers(response: ManagedUserListResponse): ManagedUser[] {
  if (Array.isArray(response)) return response;
  return response.data ?? response.result ?? response.users ?? [];
}

export async function getUsers(search = ""): Promise<ManagedUser[]> {
  const axios = useAxios();
  const params = search.trim() ? { search: search.trim() } : undefined;
  const { data } = await axios.get<ManagedUserListResponse>("/users", { params });
  return normalizeUsers(data);
}

export async function updateUserPassword(
  userId: ManagedUser["id"],
  password: string,
): Promise<UpdateUserPasswordResponse> {
  const axios = useAxios();
  const { data } = await axios.put<UpdateUserPasswordResponse>(`/users/${userId}/password`, {
    password,
  });
  return data;
}

// Tanpa entity_type berarti akun PUSAT. Backend hanya menerimanya dari admin PUSAT yang login.
export async function createPusatAccount(payload: {
  name: string;
  email: string;
  password: string;
}): Promise<void> {
  await useAxios().post("/auth/register", payload);
}
