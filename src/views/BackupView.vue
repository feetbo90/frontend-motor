<template>
  <div class="backup-page">
    <header class="page-header">
      <div class="title-group">
        <h1>Backup Database</h1>
        <p class="subtitle">Backup, unduh, upload, dan restore seluruh data Pandu Motor.</p>
      </div>
      <button class="btn btn-primary" type="button" :disabled="isBusy" @click="startBackup">
        <i class="fas" :class="isRunning('backup') ? 'fa-spinner fa-spin' : 'fa-database'"></i>
        {{ isRunning('backup') ? 'Sedang backup...' : 'Backup Sekarang' }}
      </button>
    </header>

    <section v-if="job" class="card job" :class="job.status" aria-live="polite">
      <div class="job-heading">
        <i class="fas" :class="jobIcon"></i>
        <div>
          <strong>{{ jobTitle }}</strong>
          <p>{{ job.error || job.log[job.log.length - 1] || 'Memulai...' }}</p>
        </div>
      </div>
      <details v-if="job.log.length">
        <summary>Lihat log</summary>
        <pre>{{ job.log.join('\n') }}</pre>
      </details>
    </section>

    <section class="card">
      <h2>Upload File Backup</h2>
      <div
        class="dropzone"
        :class="{ dragging: isDragging, disabled: isUploading }"
        role="button"
        tabindex="0"
        @click="openFilePicker"
        @keydown.enter.prevent="openFilePicker"
        @dragover.prevent="isDragging = true"
        @dragleave.prevent="isDragging = false"
        @drop.prevent="onDrop"
      >
        <i class="fas fa-cloud-upload-alt"></i>
        <p>Tarik & letakkan file di sini, atau klik untuk memilih</p>
        <small>{{ file ? `${file.name} (${formatSize(file.size)})` : '.dump, .sql.gz, atau .sql' }}</small>
      </div>
      <input ref="fileInput" class="hidden-input" type="file" accept=".dump,.gz,.sql" @change="onFileChange" />

      <div v-if="uploadedBytes !== null && file" class="progress-wrap">
        <div class="progress" role="progressbar" :aria-valuenow="percent" aria-valuemin="0" aria-valuemax="100">
          <div class="progress-bar" :style="{ width: `${percent}%` }"></div>
        </div>
        <small>{{ percent }}% ({{ formatSize(uploadedBytes) }} dari {{ formatSize(file.size) }})</small>
      </div>

      <div class="upload-actions">
        <button v-if="isUploading" class="btn btn-outline" type="button" @click="uploadController?.abort()">
          <i class="fas fa-pause"></i>
          Jeda
        </button>
        <button v-else class="btn btn-primary" type="button" :disabled="!file" @click="startUpload">
          <i class="fas fa-upload"></i>
          {{ uploadedBytes ? 'Lanjutkan Upload' : 'Upload' }}
        </button>
      </div>
      <p class="hint">
        File besar dikirim sedikit demi sedikit. Kalau terputus atau halaman tertutup, pilih file yang sama
        untuk melanjutkan. Upload tidak mengubah database sampai Anda menekan Restore.
      </p>
    </section>

    <section class="card">
      <h2>Daftar Backup</h2>
      <div class="table-shell">
        <table>
          <thead>
            <tr>
              <th>Tanggal</th>
              <th>Nama</th>
              <th>Ukuran</th>
              <th class="action-column">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="isLoading || loadError || items.length === 0">
              <td colspan="4" class="state-cell">
                {{ isLoading ? 'Memuat...' : loadError || 'Belum ada backup.' }}
              </td>
            </tr>
            <template v-for="item in items" :key="item.name">
              <tr>
                <td>{{ formatDate(item.created_at) }}</td>
                <td class="name-cell">
                  <span class="badge" :class="item.kind">{{ item.kind === 'upload' ? 'Upload' : 'Backup' }}</span>
                  <span class="name">{{ item.kind === 'upload' ? item.files[0]?.path : item.name }}</span>
                </td>
                <td>{{ formatSize(item.size) }}</td>
                <td class="action-column">
                  <button
                    class="btn btn-outline btn-sm"
                    type="button"
                    :aria-expanded="openedName === item.name"
                    @click="openedName = openedName === item.name ? '' : item.name"
                  >
                    <i class="fas fa-download"></i>
                    Unduh
                  </button>
                  <button class="btn btn-reset btn-sm" type="button" :disabled="isBusy" @click="askRestore(item)">
                    <i class="fas fa-clock-rotate-left"></i>
                    Restore
                  </button>
                </td>
              </tr>
              <tr v-if="openedName === item.name">
                <td colspan="4" class="files-cell">
                  <ul>
                    <li v-for="entry in downloadableFiles(item)" :key="entry.path">
                      <button type="button" @click="download(item.name, entry.path)">
                        <i class="fas fa-file-arrow-down"></i>
                        <span>{{ fileLabel(entry.path) }}</span>
                        <small>{{ formatSize(entry.size) }}</small>
                      </button>
                    </li>
                  </ul>
                </td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>
    </section>

    <ConfirmModal
      v-if="restoreTarget"
      title="Ganti isi database?"
      :description="`Semua data aplikasi akan diganti dengan backup tanggal ${formatDate(restoreTarget.created_at)}. Data yang diinput setelah backup itu tidak akan tampil lagi. Database lama tetap disimpan di server.`"
      confirm-text="Restore"
      cancel-text="Batal"
      @confirm="confirmRestore"
      @cancel="closeRestore"
    >
      <form class="password-form" @submit.prevent="confirmRestore">
        <label for="restore-password">Masukkan password Anda untuk melanjutkan</label>
        <input id="restore-password" v-model="password" type="password" autocomplete="current-password" />
        <p v-if="restoreError" class="error">{{ restoreError }}</p>
      </form>
    </ConfirmModal>
  </div>
</template>

<script setup lang="ts">
import ConfirmModal from '@/components/ui/ConfirmModal.vue'
import { isAxiosError } from '@/composables/useAxios'
import { useNotification } from '@/composables/useNotification'
import {
  createBackup,
  downloadBackupFile,
  getBackupJob,
  getBackups,
  restoreBackup,
  uploadBackup,
} from '@/services/backupService'
import type { BackupFile, BackupItem, BackupJob } from '@/types/backup.type'
import { computed, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'

const { notifySuccess, notifyError } = useNotification()

const items = ref<BackupItem[]>([])
const job = ref<BackupJob | null>(null)
const isLoading = ref(true)
const loadError = ref('')
const openedName = ref('')

const fileInput = ref<HTMLInputElement | null>(null)
// shallowRef: File yang dibungkus proxy Vue tidak bisa di-slice.
const file = shallowRef<File | null>(null)
const isDragging = ref(false)
const uploadedBytes = ref<number | null>(null)
const uploadController = shallowRef<AbortController | null>(null)

const restoreTarget = ref<BackupItem | null>(null)
const password = ref('')
const restoreError = ref('')
const isRestoring = ref(false)

let pollTimer: ReturnType<typeof setTimeout> | undefined
let isUnmounted = false

const isUploading = computed(() => uploadController.value !== null)
const isBusy = computed(() => job.value?.status === 'running')
const percent = computed(() =>
  file.value && uploadedBytes.value !== null
    ? Math.floor((uploadedBytes.value / file.value.size) * 100)
    : 0,
)
const jobIcon = computed(
  () =>
    ({ running: 'fa-spinner fa-spin', success: 'fa-circle-check', failed: 'fa-circle-xmark' })[
      job.value?.status ?? 'running'
    ],
)
const jobTitle = computed(() => {
  if (!job.value) return ''
  const label = job.value.type === 'backup' ? 'Backup' : 'Restore'
  return `${label} ${{ running: 'sedang berjalan', success: 'berhasil', failed: 'gagal' }[job.value.status]}`
})

const isRunning = (type: BackupJob['type']) => isBusy.value && job.value?.type === type

function errorMessage(error: unknown, fallback: string): string {
  if (isAxiosError(error)) return error.response?.data?.message ?? fallback
  return fallback
}

function formatSize(bytes: number): string {
  const units = ['B', 'KB', 'MB', 'GB']
  let value = bytes
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit++
  }
  return `${value.toLocaleString('id-ID', { maximumFractionDigits: unit ? 1 : 0 })} ${units[unit]}`
}

const formatDate = (value: string) =>
  new Date(value).toLocaleString('id-ID', { dateStyle: 'long', timeStyle: 'short' })

const downloadableFiles = (item: BackupItem): BackupFile[] =>
  item.files.filter((entry) => entry.path !== 'SHA256SUMS')

function fileLabel(path: string): string {
  if (path === 'full.dump') return 'Database lengkap (.dump, untuk restore)'
  if (path === 'full.sql.gz') return 'Database lengkap (SQL)'
  if (path.startsWith('tables/')) return `Tabel ${path.slice('tables/'.length).replace(/\.sql\.gz$/, '')}`
  return path
}

async function loadBackups(): Promise<void> {
  try {
    const data = await getBackups()
    items.value = data.items
    job.value = data.job
    loadError.value = ''
  } catch (error: unknown) {
    loadError.value = errorMessage(error, 'Gagal memuat daftar backup.')
  } finally {
    isLoading.value = false
  }
}

function pollJob(): void {
  clearTimeout(pollTimer)
  if (isUnmounted) return
  pollTimer = setTimeout(async () => {
    try {
      job.value = await getBackupJob()
    } catch {
      // Database sempat tidak bisa diakses ketika restore menukar isinya. Coba lagi.
    }
    if (isBusy.value) pollJob()
    else await loadBackups()
  }, 1500)
}

async function startBackup(): Promise<void> {
  try {
    job.value = await createBackup()
    pollJob()
  } catch (error: unknown) {
    notifyError({ title: 'Error Message', msg: errorMessage(error, 'Gagal memulai backup.') })
  }
}

async function download(name: string, path: string): Promise<void> {
  try {
    await downloadBackupFile(name, path)
  } catch (error: unknown) {
    notifyError({ title: 'Error Message', msg: errorMessage(error, 'Gagal mengunduh file.') })
  }
}

function openFilePicker(): void {
  if (!isUploading.value) fileInput.value?.click()
}

function selectFile(selected: File | undefined): void {
  if (!selected || isUploading.value) return
  if (!/\.(dump|sql|sql\.gz)$/i.test(selected.name)) {
    notifyError({ title: 'Error', msg: 'File harus berformat .dump, .sql.gz, atau .sql.' })
    return
  }
  file.value = selected
  uploadedBytes.value = null
}

function onFileChange(event: Event): void {
  const input = event.target as HTMLInputElement
  selectFile(input.files?.[0])
  input.value = ''
}

function onDrop(event: DragEvent): void {
  isDragging.value = false
  selectFile(event.dataTransfer?.files?.[0])
}

async function startUpload(): Promise<void> {
  if (!file.value || isUploading.value) return
  const controller = new AbortController()
  uploadController.value = controller
  try {
    await uploadBackup(file.value, (bytes) => (uploadedBytes.value = bytes), controller.signal)
    notifySuccess({ title: 'Information', msg: 'Upload selesai. File siap di-restore.' })
    file.value = null
    uploadedBytes.value = null
    await loadBackups()
  } catch (error: unknown) {
    if (!controller.signal.aborted) {
      notifyError({
        title: 'Error Message',
        msg: errorMessage(error, 'Upload terputus. Tekan Lanjutkan Upload untuk meneruskan.'),
      })
    }
  } finally {
    uploadController.value = null
  }
}

function askRestore(item: BackupItem): void {
  restoreTarget.value = item
  password.value = ''
  restoreError.value = ''
}

function closeRestore(): void {
  restoreTarget.value = null
  password.value = ''
}

async function confirmRestore(): Promise<void> {
  if (!restoreTarget.value || isRestoring.value) return
  if (!password.value) {
    restoreError.value = 'Password wajib diisi.'
    return
  }
  isRestoring.value = true
  try {
    job.value = await restoreBackup(restoreTarget.value.name, password.value)
    closeRestore()
    pollJob()
  } catch (error: unknown) {
    restoreError.value = errorMessage(error, 'Gagal memulai restore.')
  } finally {
    isRestoring.value = false
  }
}

onMounted(async () => {
  await loadBackups()
  if (isBusy.value) pollJob()
})

onBeforeUnmount(() => {
  isUnmounted = true
  clearTimeout(pollTimer)
  uploadController.value?.abort()
})
</script>

<style scoped>
.backup-page {
  width: 100%;
  padding: 2rem;
}

.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 1rem;
  margin-bottom: 1.25rem;
}

.title-group h1 {
  margin: 0;
  font-size: 1.75rem;
}

.subtitle {
  margin: 0.25rem 0 0;
  color: var(--gray-500);
  font-size: 0.95rem;
}

.card {
  background: #fff;
  padding: 1.25rem;
  margin-bottom: 1.25rem;
  border-radius: 16px;
  box-shadow: var(--shadow-lg);
}

.card h2 {
  margin: 0 0 1rem;
  font-size: 1.15rem;
}

.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.job {
  border-left: 4px solid var(--primary-fallback);
}

.job.success {
  border-left-color: var(--success);
}

.job.failed {
  border-left-color: var(--error);
}

.job-heading {
  display: flex;
  gap: 0.75rem;
  align-items: flex-start;
}

.job-heading i {
  margin-top: 0.2rem;
  color: var(--primary-fallback);
}

.job.success .job-heading i {
  color: var(--success);
}

.job.failed .job-heading i {
  color: var(--error);
}

.job-heading p {
  margin: 0.25rem 0 0;
  color: var(--gray-600);
  font-size: 0.9rem;
  overflow-wrap: anywhere;
}

.job summary {
  margin-top: 0.75rem;
  color: var(--gray-600);
  font-size: 0.85rem;
  cursor: pointer;
}

.job pre {
  max-height: 240px;
  margin: 0.5rem 0 0;
  padding: 0.75rem;
  overflow: auto;
  background: var(--gray-50);
  border-radius: 8px;
  font-size: 0.8rem;
}

.dropzone {
  padding: 1.5rem 0.5rem;
  border: 2px dashed var(--gray-300);
  border-radius: 16px;
  background: var(--gray-50);
  color: var(--gray-600);
  text-align: center;
  cursor: pointer;
  transition: all 0.2s ease;
}

.dropzone.dragging {
  border-color: #818cf8;
  background: #eef2ff;
}

.dropzone.disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.dropzone i {
  font-size: 2rem;
  color: #818cf8;
}

.dropzone small {
  overflow-wrap: anywhere;
}

.hidden-input {
  display: none;
}

.progress-wrap {
  margin-top: 1rem;
  color: var(--gray-600);
}

.progress {
  height: 10px;
  margin-bottom: 0.35rem;
  overflow: hidden;
  background: var(--gray-200);
  border-radius: 999px;
}

.progress-bar {
  height: 100%;
  background: var(--primary);
  transition: width 0.2s ease;
}

.upload-actions {
  margin-top: 1rem;
}

.hint {
  margin-top: 0.75rem;
  color: var(--gray-500);
  font-size: 0.85rem;
}

.table-shell {
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
}

th,
td {
  padding: 0.75rem;
  border-bottom: 1px solid var(--gray-200);
  text-align: left;
  white-space: nowrap;
}

th {
  color: var(--gray-600);
  font-size: 0.85rem;
}

.action-column {
  text-align: right;
}

.action-column .btn + .btn {
  margin-left: 0.5rem;
}

.name-cell {
  min-width: 180px;
  white-space: normal;
  overflow-wrap: anywhere;
}

.state-cell {
  padding: 1.5rem;
  color: var(--gray-500);
  text-align: center;
  white-space: normal;
}

.badge {
  margin-right: 0.5rem;
  padding: 0.15rem 0.5rem;
  border-radius: 999px;
  background: #dcfce7;
  color: #166534;
  font-size: 0.75rem;
}

.badge.upload {
  background: #e0e7ff;
  color: #3730a3;
}

.files-cell {
  background: var(--gray-50);
}

.files-cell ul {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 0.5rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.files-cell button {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  width: 100%;
  padding: 0.5rem 0.75rem;
  border: 1px solid var(--gray-200);
  border-radius: 8px;
  background: #fff;
  color: var(--gray-700);
  text-align: left;
  cursor: pointer;
}

.files-cell button:hover {
  border-color: var(--primary-fallback);
}

.files-cell button span {
  flex: 1;
  white-space: normal;
}

.files-cell small {
  color: var(--gray-500);
}

.password-form {
  width: 100%;
}

.password-form label {
  display: block;
  margin-bottom: 0.5rem;
  font-size: 0.9rem;
}

.password-form input {
  width: 100%;
  padding: 0.6rem 0.75rem;
  border: 1px solid var(--gray-300);
  border-radius: 8px;
  font-size: 1rem;
}

.error {
  margin-top: 0.5rem;
  color: #b91c1c;
  font-size: 0.9rem;
}

@media (max-width: 768px) {
  .backup-page {
    padding: 1rem;
  }

  /* Satu backup menjadi satu blok supaya tombol Unduh dan Restore langsung terlihat */
  thead {
    display: none;
  }

  tr,
  td {
    display: block;
  }

  tr {
    padding: 0.75rem 0;
    border-bottom: 1px solid var(--gray-200);
  }

  td {
    padding: 0.2rem 0;
    border-bottom: none;
    white-space: normal;
  }

  .action-column {
    margin-top: 0.5rem;
    text-align: left;
  }

  .files-cell {
    padding: 0.5rem;
  }

  .files-cell ul {
    grid-template-columns: 1fr;
  }
}
</style>
