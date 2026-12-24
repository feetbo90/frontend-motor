export interface BackupFile {
  path: string
  size: number
}

export interface BackupItem {
  name: string
  kind: 'backup' | 'upload'
  created_at: string
  size: number
  files: BackupFile[]
}

export interface BackupJob {
  type: 'backup' | 'restore'
  target: string | null
  status: 'running' | 'success' | 'failed'
  log: string[]
  error: string | null
  started_at: string
  finished_at: string | null
}
