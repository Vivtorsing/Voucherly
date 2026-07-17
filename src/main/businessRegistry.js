import { app } from 'electron'
import { join } from 'path'
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs'
import { randomUUID } from 'crypto'

//this creates the business json which points to the db for each business
function getRegistryPath() {
  const dir = app.getPath('userData')
  if(!existsSync(dir)) mkdirSync(dir, { recursive: true })
  return join(dir, 'businesses.json')
}

export function getBusinessesDir() {
  const dir = join(app.getPath('userData'), 'businesses')
  if(!existsSync(dir)) mkdirSync(dir, { recursive: true })
  return dir
}

function readRegistry() {
  const path = getRegistryPath()
  if(!existsSync(path)) return { businesses: [] }
  try {
    return JSON.parse(readFileSync(path, 'utf-8'))
  } catch {
    return { businesses: [] }
  }
}

function writeRegistry(data) {
  writeFileSync(getRegistryPath(), JSON.stringify(data, null, 2), 'utf-8')
}

export function listBusinesses() {
  return readRegistry().businesses.sort((a, b) => a.name.localeCompare(b.name))
}

export function getBusiness(id) {
  return readRegistry().businesses.find((b) => b.id === id) || null
}

export function createBusinessEntry(name) {
  const registry = readRegistry()
  const id = randomUUID()
  const dbFileName = `${id}.db`
  const entry = {
    id,
    name: name.trim() || 'Untitled Business',
    dbFileName,
    createdAt: new Date().toISOString()
  }
  registry.businesses.push(entry)
  writeRegistry(registry)
  return entry
}

export function renameBusinessEntry(id, name) {
  const registry = readRegistry()
  const entry = registry.businesses.find((b) => b.id === id)
  if(!entry) return null
  entry.name = name.trim() || entry.name
  writeRegistry(registry)
  return entry
}

export function deleteBusinessEntry(id) {
  const registry = readRegistry()
  registry.businesses = registry.businesses.filter((b) => b.id !== id)
  writeRegistry(registry)
}

export function getBusinessDbPath(entry) {
  return join(getBusinessesDir(), entry.dbFileName)
}
