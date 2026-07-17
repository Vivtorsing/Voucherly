import { randomUUID } from 'crypto'

export function listItems(db, { search = '', sortBy = 'name', sortDir = 'asc' } = {}) {
  const validSort = ['name', 'price', 'created_at', 'updated_at']
  const col = validSort.includes(sortBy) ? sortBy : 'name'
  const dir = sortDir === 'desc' ? 'DESC' : 'ASC'

  let query = `SELECT * FROM items`
  const params = []
  if(search) {
    query += ` WHERE name LIKE ? OR description LIKE ?`
    const term = `%${search}%`
    params.push(term, term)
  }
  query += ` ORDER BY ${col} ${dir}`
  return db.prepare(query).all(...params)
}

export function getItem(db, id) {
  return db.prepare(`SELECT * FROM items WHERE id = ?`).get(id)
}

export function createItem(db, data) {
  const id = randomUUID()
  const now = new Date().toISOString()
  db.prepare(
    `INSERT INTO items (id, name, description, price, taxable, tax_rate, created_at, updated_at)
     VALUES (@id, @name, @description, @price, @taxable, @tax_rate, @created_at, @updated_at)`
  ).run({
    id,
    name: data.name || '',
    description: data.description || '',
    price: Number(data.price) || 0,
    taxable: data.taxable === false ? 0 : 1,
    tax_rate: data.tax_rate === null || data.tax_rate === undefined ? null : Number(data.tax_rate),
    created_at: now,
    updated_at: now
  })
  return getItem(db, id)
}

export function updateItem(db, id, data) {
  const now = new Date().toISOString()
  db.prepare(
    `UPDATE items SET name=@name, description=@description, price=@price, taxable=@taxable, tax_rate=@tax_rate, updated_at=@updated_at
     WHERE id=@id`
  ).run({
    id,
    name: data.name || '',
    description: data.description || '',
    price: Number(data.price) || 0,
    taxable: data.taxable === false ? 0 : 1,
    tax_rate: data.tax_rate === null || data.tax_rate === undefined ? null : Number(data.tax_rate),
    updated_at: now
  })
  return getItem(db, id)
}

export function deleteItem(db, id) {
  db.prepare(`DELETE FROM items WHERE id = ?`).run(id)
}
