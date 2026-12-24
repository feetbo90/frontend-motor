<template>
  <div class="password-page">
    <header class="page-header">
      <div class="title-group">
        <h1>Password</h1>
        <p class="subtitle">Kelola password user cabang dan unit, serta akun PUSAT.</p>
      </div>
    </header>

    <div class="password-layout">
      <section class="panel users-panel">
        <form class="search-bar" @submit.prevent="loadUsers">
          <div class="search-input-wrap">
            <i class="fas fa-search"></i>
            <input
              v-model="searchTerm"
              class="search-input"
              type="search"
              placeholder="Cari email"
              autocomplete="off"
            />
          </div>
          <button class="btn btn-primary" type="submit" :disabled="isLoadingUsers">
            <i class="fas fa-search"></i>
            <span>Cari</span>
          </button>
          <button
            class="btn btn-reset"
            type="button"
            :disabled="isLoadingUsers && !searchTerm"
            @click="resetSearch"
          >
            <i class="fas fa-rotate"></i>
            <span>Reset</span>
          </button>
        </form>

        <div class="table-shell">
          <table class="users-table">
            <thead>
              <tr>
                <th>Email</th>
                <th class="action-column">Aksi</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="isLoadingUsers">
                <td colspan="2" class="state-cell">
                  <i class="fas fa-spinner fa-spin"></i>
                  <span>Memuat user...</span>
                </td>
              </tr>
              <tr v-else-if="users.length === 0">
                <td colspan="2" class="state-cell">Tidak ada user.</td>
              </tr>
              <template v-else>
                <tr
                  v-for="user in users"
                  :key="String(user.id)"
                  :class="{ selected: selectedUser && String(selectedUser.id) === String(user.id) }"
                >
                  <td>
                    <div class="email-cell">{{ user.email }}</div>
                  </td>
                  <td class="action-column">
                    <button
                      class="btn btn-outline btn-sm user-action-button"
                      :class="{ 'is-selected': selectedUser && String(selectedUser.id) === String(user.id) }"
                      type="button"
                      @click="selectUser(user)"
                    >
                      <i
                        class="fas"
                        :class="
                          selectedUser && String(selectedUser.id) === String(user.id)
                            ? 'fa-check'
                            : 'fa-key'
                        "
                      ></i>
                      <span>
                        {{
                          selectedUser && String(selectedUser.id) === String(user.id)
                            ? "Dipilih"
                            : "Ganti Password"
                        }}
                      </span>
                    </button>
                  </td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>
      </section>

      <section ref="passwordPanel" class="panel password-panel">
        <div class="panel-heading">
          <div>
            <h2>Update Password</h2>
            <p v-if="selectedUser">{{ selectedUser.email }}</p>
            <p v-else>Pilih user dari daftar.</p>
          </div>
          <span class="status-badge" :class="{ active: !!selectedUser }">
            {{ selectedUser ? "User dipilih" : "Belum dipilih" }}
          </span>
        </div>

        <form class="password-form" @submit.prevent="submitPassword">
          <div class="field-group">
            <label for="new-password">Password Baru</label>
            <div class="password-input-wrap" :class="{ invalid: passwordError }">
              <input
                id="new-password"
                v-model="password"
                :type="showPassword ? 'text' : 'password'"
                autocomplete="new-password"
                :disabled="!selectedUser || isUpdating"
                placeholder="Masukkan password baru"
              />
              <button
                class="icon-button"
                type="button"
                :disabled="!selectedUser || isUpdating"
                :title="showPassword ? 'Sembunyikan password' : 'Tampilkan password'"
                :aria-label="showPassword ? 'Sembunyikan password' : 'Tampilkan password'"
                @click="showPassword = !showPassword"
              >
                <i class="fas" :class="showPassword ? 'fa-eye-slash' : 'fa-eye'"></i>
              </button>
            </div>
            <p v-if="passwordError" class="field-error">{{ passwordError }}</p>
          </div>

          <div class="field-group">
            <label for="confirm-password">Konfirmasi Password</label>
            <div class="password-input-wrap" :class="{ invalid: confirmPasswordError }">
              <input
                id="confirm-password"
                v-model="confirmPassword"
                :type="showConfirmPassword ? 'text' : 'password'"
                autocomplete="new-password"
                :disabled="!selectedUser || isUpdating"
                placeholder="Ulangi password baru"
              />
              <button
                class="icon-button"
                type="button"
                :disabled="!selectedUser || isUpdating"
                :title="showConfirmPassword ? 'Sembunyikan konfirmasi' : 'Tampilkan konfirmasi'"
                :aria-label="showConfirmPassword ? 'Sembunyikan konfirmasi' : 'Tampilkan konfirmasi'"
                @click="showConfirmPassword = !showConfirmPassword"
              >
                <i class="fas" :class="showConfirmPassword ? 'fa-eye-slash' : 'fa-eye'"></i>
              </button>
            </div>
            <p v-if="confirmPasswordError" class="field-error">{{ confirmPasswordError }}</p>
          </div>

          <button class="btn btn-secondary submit-button" type="submit" :disabled="!canSubmit">
            <i v-if="isUpdating" class="fas fa-spinner fa-spin"></i>
            <i v-else class="fas fa-lock"></i>
            <span>{{ isUpdating ? "Menyimpan..." : "Simpan Password" }}</span>
          </button>
        </form>
      </section>
    </div>

    <PusatAccountForm @created="loadUsers" />
  </div>
</template>

<script setup lang="ts">
import PusatAccountForm from "@/components/PusatAccountForm.vue";
import { isAxiosError } from "@/composables/useAxios";
import { useNotification } from "@/composables/useNotification";
import { getUsers, updateUserPassword } from "@/services/userManagementService";
import type { ManagedUser } from "@/types/user-management.type";
import { computed, onMounted, ref } from "vue";

const users = ref<ManagedUser[]>([]);
const selectedUser = ref<ManagedUser | null>(null);
const passwordPanel = ref<HTMLElement | null>(null);
const searchTerm = ref("");
const password = ref("");
const confirmPassword = ref("");
const showPassword = ref(false);
const showConfirmPassword = ref(false);
const isLoadingUsers = ref(false);
const isUpdating = ref(false);
const hasSubmitted = ref(false);

const { notifySuccess, notifyError } = useNotification();

const passwordError = computed(() => {
  if (!hasSubmitted.value) return "";
  if (!selectedUser.value) return "Pilih user terlebih dahulu.";
  if (!password.value.trim()) return "Password baru wajib diisi.";
  return "";
});

const confirmPasswordError = computed(() => {
  if (!hasSubmitted.value) return "";
  if (!confirmPassword.value.trim()) return "Konfirmasi password wajib diisi.";
  if (password.value !== confirmPassword.value) return "Konfirmasi password tidak sama.";
  return "";
});

const canSubmit = computed(() => {
  return (
    !!selectedUser.value &&
    !!password.value.trim() &&
    !!confirmPassword.value.trim() &&
    password.value === confirmPassword.value &&
    !isUpdating.value
  );
});

function getErrorMessage(error: unknown, fallback: string): string {
  if (isAxiosError(error)) {
    return error.response?.data?.message ?? error.message ?? fallback;
  }
  return error instanceof Error ? error.message : fallback;
}

function clearPasswordFields(): void {
  password.value = "";
  confirmPassword.value = "";
  showPassword.value = false;
  showConfirmPassword.value = false;
  hasSubmitted.value = false;
}

function selectUser(user: ManagedUser): void {
  selectedUser.value = user;
  clearPasswordFields();
  // Di layar kecil form ada di bawah daftar user, jadi perlu digulirkan ke sana.
  passwordPanel.value?.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

async function loadUsers(): Promise<void> {
  isLoadingUsers.value = true;
  try {
    users.value = await getUsers(searchTerm.value);
    if (
      selectedUser.value &&
      !users.value.some((user) => String(user.id) === String(selectedUser.value?.id))
    ) {
      selectedUser.value = null;
      clearPasswordFields();
    }
  } catch (error: unknown) {
    notifyError({
      title: "Error Message",
      msg: getErrorMessage(error, "Gagal mendapatkan data user."),
    });
  } finally {
    isLoadingUsers.value = false;
  }
}

async function resetSearch(): Promise<void> {
  searchTerm.value = "";
  selectedUser.value = null;
  clearPasswordFields();
  await loadUsers();
}

async function submitPassword(): Promise<void> {
  hasSubmitted.value = true;
  if (!canSubmit.value || !selectedUser.value) return;

  isUpdating.value = true;
  try {
    const response = await updateUserPassword(selectedUser.value.id, password.value);
    notifySuccess({
      title: "Information",
      msg: response.message ?? "Password user berhasil diperbarui.",
    });
    clearPasswordFields();
  } catch (error: unknown) {
    notifyError({
      title: "Error Message",
      msg: getErrorMessage(error, "Gagal mengubah password user."),
    });
  } finally {
    isUpdating.value = false;
  }
}

onMounted(() => {
  void loadUsers();
});
</script>

<style scoped>
.password-page {
  width: 100%;
  padding: 2rem;
}

.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1.25rem;
}

.title-group h1 {
  margin: 0;
  font-size: 1.75rem;
  color: var(--gray-900);
}

.subtitle {
  margin: 0.25rem 0 0;
  color: var(--gray-500);
  font-size: 0.95rem;
}

.password-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.5fr) minmax(320px, 0.8fr);
  gap: 1rem;
  align-items: start;
}

.panel {
  background: #fff;
  border: 1px solid var(--gray-200);
  border-radius: 8px;
  box-shadow: var(--shadow);
}

.users-panel {
  min-width: 0;
}

.search-bar {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto;
  gap: 0.75rem;
  padding: 1rem;
  border-bottom: 1px solid var(--gray-200);
}

.search-input-wrap {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  min-width: 0;
  padding: 0 0.875rem;
  border: 1px solid var(--gray-300);
  border-radius: 8px;
  background: var(--gray-50);
}

.search-input-wrap i {
  color: var(--gray-400);
}

.search-input {
  width: 100%;
  min-width: 0;
  height: 2.5rem;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--gray-800);
  font-size: 0.875rem;
}

.table-shell {
  width: 100%;
  overflow-x: auto;
}

.users-table {
  width: 100%;
  min-width: 480px;
  border-collapse: collapse;
}

.users-table th,
.users-table td {
  padding: 0.875rem 1rem;
  text-align: left;
  border-bottom: 1px solid var(--gray-200);
  vertical-align: middle;
}

.users-table th {
  color: var(--gray-500);
  font-size: 0.75rem;
  font-weight: 700;
  text-transform: uppercase;
  background: var(--gray-50);
}

.users-table tbody tr {
  transition: background 0.2s ease;
}

.users-table tbody tr:hover {
  background: #f8fafc;
}

.users-table tbody tr.selected {
  background: #ecfdf5;
}

.email-cell {
  color: var(--gray-900);
  font-weight: 700;
  overflow-wrap: anywhere;
}

.action-column {
  width: 180px;
  text-align: right;
}

.user-action-button.is-selected {
  background: #16a34a;
  border-color: #16a34a;
  color: #fff;
}

.user-action-button.is-selected:hover:not(:disabled) {
  background: #15803d;
  border-color: #15803d;
  color: #fff;
}

.state-cell {
  height: 7rem;
  color: var(--gray-500);
  text-align: center !important;
}

.state-cell i {
  margin-right: 0.5rem;
}

.password-panel {
  padding: 1rem;
}

.panel-heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 1rem;
}

.panel-heading h2 {
  margin: 0;
  color: var(--gray-900);
  font-size: 1.125rem;
}

.panel-heading p {
  margin: 0.25rem 0 0;
  color: var(--gray-500);
  font-size: 0.85rem;
  overflow-wrap: anywhere;
}

.status-badge {
  flex-shrink: 0;
  padding: 0.25rem 0.5rem;
  border-radius: 999px;
  background: var(--gray-100);
  color: var(--gray-500);
  font-size: 0.75rem;
  font-weight: 700;
  white-space: nowrap;
}

.status-badge.active {
  background: #dcfce7;
  color: #166534;
}

.password-form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.field-group {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.field-group label {
  color: var(--gray-700);
  font-size: 0.875rem;
  font-weight: 600;
}

.password-input-wrap {
  display: flex;
  align-items: center;
  border: 1px solid var(--gray-300);
  border-radius: 8px;
  background: var(--gray-50);
  overflow: hidden;
}

.password-input-wrap:focus-within {
  border-color: var(--primary-fallback);
  box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.12);
}

.password-input-wrap.invalid {
  border-color: var(--error);
}

.password-input-wrap input {
  width: 100%;
  min-width: 0;
  height: 2.75rem;
  padding: 0 0.875rem;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--gray-800);
  font-size: 0.875rem;
}

.password-input-wrap input:disabled {
  cursor: not-allowed;
}

.icon-button {
  width: 2.75rem;
  height: 2.75rem;
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 0;
  border-left: 1px solid var(--gray-200);
  border-radius: 0;
  background: #fff;
  color: var(--gray-500);
}

.icon-button:disabled {
  cursor: not-allowed;
  opacity: 0.6;
}

.field-error {
  margin: 0;
  color: var(--error);
  font-size: 0.8rem;
}

.submit-button {
  width: 100%;
  margin-top: 0.25rem;
}

@media (max-width: 1024px) {
  .password-layout {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .password-page {
    padding: 1rem;
  }

  .search-bar {
    grid-template-columns: 1fr;
  }

  .page-header {
    align-items: flex-start;
  }

  .panel-heading {
    flex-direction: column;
  }

  /* Tombol pindah ke bawah email supaya tidak perlu menggeser tabel */
  .users-table {
    min-width: 0;
  }

  .users-table thead {
    display: none;
  }

  .users-table tr,
  .users-table td {
    display: block;
    width: auto;
  }

  .users-table td:not(:last-child) {
    padding-bottom: 0;
    border-bottom: none;
  }

  .users-table td.action-column {
    text-align: left;
  }
}
</style>
