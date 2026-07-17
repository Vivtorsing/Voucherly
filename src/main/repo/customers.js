import { randomUUID } from 'crypto'

export function listCustomers(db, { search = '', sortBy = 'name', sortDir = 'asc' } = {}) {
  const validSort = ['name', 'created_at', 'updated_at']
  const col = validSort.includes(sortBy) ? sortBy : 'name'
  const dir = sortDir === 'desc' ? 'DESC' : 'ASC'

  let query = `SELECT * FROM customers`
  const params = []
  if(search) {
    query += ` WHERE name LIKE ? OR email LIKE ? OR phone LIKE ?`
    const term = `%${search}%`
    params.push(term, term, term)
  }
  query += ` ORDER BY ${col} ${dir}`
  return db.prepare(query).all(...params)
}

export function getCustomer(db, id) {
  return db.prepare(`SELECT * FROM customers WHERE id = ?`).get(id)
}

export function createCustomer(db, data) {
  const id = randomUUID()
  const now = new Date().toISOString()
  db.prepare(
    `INSERT INTO customers (id, name, email, phone, address, notes, created_at, updated_at)
     VALUES (@id, @name, @email, @phone, @address, @notes, @created_at, @updated_at)`
  ).run({
    id,
    name: data.name || '',
    email: data.email || '',
    phone: data.phone || '',
    address: data.address || '',
    notes: data.notes || '',
    created_at: now,
    updated_at: now
  })
  return getCustomer(db, id)
}

export function updateCustomer(db, id, data) {
  const now = new Date().toISOString()
  db.prepare(
    `UPDATE customers SET name=@name, email=@email, phone=@phone, address=@address, notes=@notes, updated_at=@updated_at
     WHERE id=@id`
  ).run({
    id,
    name: data.name || '',
    email: data.email || '',
    phone: data.phone || '',
    address: data.address || '',
    notes: data.notes || '',
    updated_at: now
  })
  return getCustomer(db, id)
}

export function deleteCustomer(db, id) {
  db.prepare(`DELETE FROM customers WHERE id = ?`).run(id)
}

export function customerInvoiceCount(db, id) {
  return db.prepare(`SELECT COUNT(*) as count FROM invoices WHERE customer_id = ?`).get(id).count
}
