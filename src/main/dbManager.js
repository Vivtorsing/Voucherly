import Database from 'better-sqlite3'
import { unlinkSync, existsSync } from 'fs'
import { applySchema } from './schema.js'
import { getBusinessDbPath } from './businessRegistry.js'

//cache the business data so we dont need to refetch data but when switching business we will
const openConnections = new Map()

export function openBusinessDb(businessEntry) {
  if(openConnections.has(businessEntry.id)) {
    return openConnections.get(businessEntry.id)
  }
  const dbPath = getBusinessDbPath(businessEntry)
  const db = new Database(dbPath)
  applySchema(db)
  openConnections.set(businessEntry.id, db)
  return db
}

export function closeBusinessDb(businessId) {
  const db = openConnections.get(businessId)
  if(db) {
    db.close()
    openConnections.delete(businessId)
  }
}

export function closeAllConnections() {
  for(const [id, db] of openConnections) {
    db.close()
    openConnections.delete(id)
  }
}

export function deleteBusinessDbFile(businessEntry) {
  closeBusinessDb(businessEntry.id)
  const dbPath = getBusinessDbPath(businessEntry)
  for(const suffix of ['', '-wal', '-shm']) {
    const p = dbPath + suffix
    if(existsSync(p)) unlinkSync(p)
  }
}
