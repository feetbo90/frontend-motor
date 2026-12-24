import { isAxiosError, useAxios } from '@/composables/useAxios'
import type { BackupItem, BackupJob } from '@/types/backup.type'

const MB = 1024 * 1024
const MAX_CHUNK = 5 * MB
const MIN_CHUNK = MB / 4
const MAX_FAILURES = 10

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export async function getBackups(): Promise<{ job: BackupJob | null; items: BackupItem[] }> {
  const { data } = await useAxios().get('backups')
  return data
}

export async function getBackupJob(): Promise<BackupJob | null> {
  const { data } = await useAxios().get('backups/job')
  return data.job
}

export async function createBackup(): Promise<BackupJob> {
  const { data } = await useAxios().post('backups')
  return data.job
}

export async function restoreBackup(name: string, password: string): Promise<BackupJob> {
  const { data } = await useAxios().post(`backups/${encodeURIComponent(name)}/restore`, { password })
  return data.job
}

// Browser mengunduh langsung ke disk, jadi file besar tidak memenuhi memori.
export async function downloadBackupFile(name: string, file: string): Promise<void> {
  const { data } = await useAxios().post(`backups/${encodeURIComponent(name)}/download-link`, { file })
  const link = document.createElement('a')
  link.href = `${String(import.meta.env.VITE_API_URL).replace(/\/$/, '')}/${data.path}`
  link.click()
}

/**
 * Upload file besar sedikit demi sedikit.
 * - Server mencatat posisi terakhir, jadi file yang sama selalu dilanjutkan, bukan diulang.
 * - Kalau satu bagian gagal (koneksi putus, atau ditolak proxy karena terlalu besar),
 *   ukuran bagian diperkecil lalu dicoba lagi.
 */
export async function uploadBackup(
  file: File,
  onProgress: (uploadedBytes: number) => void,
  signal: AbortSignal,
): Promise<void> {
  const axios = useAxios()
  const { data: upload } = await axios.post(
    'backups/uploads',
    { filename: file.name, size: file.size, lastModified: file.lastModified },
    { signal },
  )

  let offset: number = upload.offset
  let chunkSize = MAX_CHUNK
  let failures = 0
  onProgress(offset)

  while (offset < file.size) {
    try {
      const start = offset
      const { data } = await axios.put(
        `backups/uploads/${upload.id}`,
        file.slice(start, start + chunkSize),
        {
          params: { offset: start },
          headers: { 'Content-Type': 'application/octet-stream' },
          timeout: 120000,
          signal,
          onUploadProgress: (event) => onProgress(Math.min(start + event.loaded, file.size)),
        },
      )
      offset = data.offset
      failures = 0
    } catch (error: unknown) {
      if (signal.aborted) throw error
      const status = isAxiosError(error) ? error.response?.status : undefined
      const retryable = !status || status >= 500 || [408, 409, 413, 429].includes(status)
      if (!retryable || ++failures > MAX_FAILURES) throw error

      if (status !== 409) chunkSize = Math.max(MIN_CHUNK, Math.floor(chunkSize / 2))
      if (status !== 413) await wait(Math.min(1000 * 2 ** (failures - 1), 15000))
      try {
        offset = (await axios.get(`backups/uploads/${upload.id}`, { signal })).data.offset
      } catch {
        if (signal.aborted) throw error
        // Server belum bisa dihubungi: putaran berikutnya mencoba lagi.
      }
    }
    onProgress(offset)
  }

  await axios.post(`backups/uploads/${upload.id}/complete`, undefined, { signal })
}
