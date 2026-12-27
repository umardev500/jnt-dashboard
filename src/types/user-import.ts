import type { DirectoryUser } from './user'

/** One user created by the CSV endpoint with its generated first-login secret. */
export interface CreatedImportedUser extends Omit<DirectoryUser, 'age'> {
  age?: number | null
  temporary_password: string
}

/** A CSV row that the API declined to import. */
export interface SkippedUserImport {
  row_number: number
  username: string
  email: string
  reasons: string[]
}

/** Server summary for one CSV import request. */
export interface UserImportSummary {
  total_rows: number
  created_count: number
  skipped_count: number
}

/** Result returned by `POST /api/users/import`. */
export interface UserImportResult {
  items: CreatedImportedUser[]
  skipped: SkippedUserImport[]
  summary: UserImportSummary
}
