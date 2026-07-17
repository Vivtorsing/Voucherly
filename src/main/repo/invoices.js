import { randomUUID } from 'crypto'
import { getCustomer } from './customers.js'

function computeTotals(lineItems) {
  let subtotal = 0
  let taxTotal = 0
  for(const li of lineItems) {
    const lineSubtotal = Number(li.price) * Number(li.quantity)
    subtotal += lineSubtotal
    if(li.taxable) {
      taxTotal += lineSubtotal * (Number(li.tax_rate) / 100)
    }
  }
  return {
    subtotal: round2(subtotal),
    taxTotal: round2(taxTotal),
    total: round2(subtotal + taxTotal)
  }
}

function round2(n) {
  return Math.round((n + Number.EPSILON) * 100) / 100
}

export function peekNextInvoiceNumber(db) {
  const meta = db.prepare(`SELECT invoice_prefix, next_invoice_seq FROM business_meta WHERE id = 1`).get()
  return `${meta.invoice_prefix}${String(meta.next_invoice_seq).padStart(4, '0')}`
}

function reserveNextInvoiceNumber(db) {
  const meta = db.prepare(`SELECT invoice_prefix, next_invoice_seq FROM business_meta WHERE id = 1`).get()
  let seq = meta.next_invoice_seq
  let number = `${meta.invoice_prefix}${String(seq).padStart(4, '0')}`

  const exists = db.prepare(`SELECT 1 FROM invoices WHERE invoice_number = ?`)
  while(exists.get(number)) {
    seq += 1
    number = `${meta.invoice_prefix}${String(seq).padStart(4, '0')}`
  }

  db.prepare(`UPDATE business_meta SET next_invoice_seq = ? WHERE id = 1`).run(seq + 1)
  return number
}

function attachLineItems(db, invoice) {
  invoice.lineItems = db
    .prepare(`SELECT * FROM invoice_line_items WHERE invoice_id = ? ORDER BY sort_order ASC`)
    .all(invoice.id)
  invoice.customerSnapshot = JSON.parse(invoice.customer_snapshot || '{}')
  return invoice
}

export function getInvoice(db, id) {
  const invoice = db.prepare(`SELECT * FROM invoices WHERE id = ?`).get(id)
  if(!invoice) return null
  return attachLineItems(db, invoice)
}

export function listInvoices(
  db,
  { search = '', sortBy = 'issue_date', sortDir = 'desc', status = null, customerId = null, dateFrom = null, dateTo = null } = {}
) {
  const validSort = ['invoice_number', 'issue_date', 'due_date', 'total', 'status', 'created_at']
  const col = validSort.includes(sortBy) ? sortBy : 'issue_date'
  const dir = sortDir === 'desc' ? 'DESC' : 'ASC'

  let query = `SELECT invoices.*, customers.name as customer_name FROM invoices
               LEFT JOIN customers ON customers.id = invoices.customer_id WHERE 1=1`
  const params = []

  if(search) {
    query += ` AND (invoice_number LIKE ? OR customers.name LIKE ? OR invoices.customer_snapshot LIKE ?)`
    const term = `%${search}%`
    params.push(term, term, term)
  }
  if(status) {
    query += ` AND invoices.status = ?`
    params.push(status)
  }
  if(customerId) {
    query += ` AND invoices.customer_id = ?`
    params.push(customerId)
  }
  if(dateFrom) {
    query += ` AND invoices.issue_date >= ?`
    params.push(dateFrom)
  }
  if(dateTo) {
    query += ` AND invoices.issue_date <= ?`
    params.push(dateTo)
  }
  query += ` ORDER BY ${col === 'invoice_number' ? 'invoices.invoice_number' : 'invoices.' + col} ${dir}`

  return db.prepare(query).all(...params)
}

function persistLineItems(db, invoiceId, lineItems) {
  db.prepare(`DELETE FROM invoice_line_items WHERE invoice_id = ?`).run(invoiceId)
  const insert = db.prepare(
    `INSERT INTO invoice_line_items (id, invoice_id, item_id, name, description, price, quantity, taxable, tax_rate, line_total, sort_order)
     VALUES (@id, @invoice_id, @item_id, @name, @description, @price, @quantity, @taxable, @tax_rate, @line_total, @sort_order)`
  )
  lineItems.forEach((li, idx) => {
    const lineTotal = round2(Number(li.price) * Number(li.quantity))
    insert.run({
      id: li.id || randomUUID(),
      invoice_id: invoiceId,
      item_id: li.item_id || null,
      name: li.name || '',
      description: li.description || '',
      price: Number(li.price) || 0,
      quantity: Number(li.quantity) || 1,
      taxable: li.taxable === false ? 0 : 1,
      tax_rate: Number(li.tax_rate) || 0,
      line_total: lineTotal,
      sort_order: idx
    })
  })
}

export const createInvoice = (db, data) =>
  db.transaction(() => {
    const id = randomUUID()
    const now = new Date().toISOString()
    const invoiceNumber = reserveNextInvoiceNumber(db)
    const lineItems = data.lineItems || []
    const { subtotal, taxTotal, total } = computeTotals(lineItems)

    let customerSnapshot = data.customerSnapshot || {}
    if(data.customer_id) {
      const customer = getCustomer(db, data.customer_id)
      if(customer) customerSnapshot = customer
    }

    db.prepare(
      `INSERT INTO invoices (id, invoice_number, customer_id, customer_snapshot, status, issue_date, due_date, notes, subtotal, tax_total, total, created_at, updated_at)
       VALUES (@id, @invoice_number, @customer_id, @customer_snapshot, @status, @issue_date, @due_date, @notes, @subtotal, @tax_total, @total, @created_at, @updated_at)`
    ).run({
      id,
      invoice_number: invoiceNumber,
      customer_id: data.customer_id || null,
      customer_snapshot: JSON.stringify(customerSnapshot),
      status: data.status || 'draft',
      issue_date: data.issue_date || now.slice(0, 10),
      due_date: data.due_date || null,
      notes: data.notes || '',
      subtotal,
      tax_total: taxTotal,
      total,
      created_at: now,
      updated_at: now
    })

    persistLineItems(db, id, lineItems)
    return getInvoice(db, id)
  })()

export const updateInvoice = (db, id, data) =>
  db.transaction(() => {
    const now = new Date().toISOString()
    const lineItems = data.lineItems || []
    const { subtotal, taxTotal, total } = computeTotals(lineItems)

    let customerSnapshot = data.customerSnapshot
    if(!customerSnapshot && data.customer_id) {
      const customer = getCustomer(db, data.customer_id)
      if(customer) customerSnapshot = customer
    }

    db.prepare(
      `UPDATE invoices SET customer_id=@customer_id, customer_snapshot=@customer_snapshot, status=@status,
       issue_date=@issue_date, due_date=@due_date, notes=@notes, subtotal=@subtotal, tax_total=@tax_total,
       total=@total, updated_at=@updated_at WHERE id=@id`
    ).run({
      id,
      customer_id: data.customer_id || null,
      customer_snapshot: JSON.stringify(customerSnapshot || {}),
      status: data.status || 'draft',
      issue_date: data.issue_date,
      due_date: data.due_date || null,
      notes: data.notes || '',
      subtotal,
      tax_total: taxTotal,
      total,
      updated_at: now
    })

    persistLineItems(db, id, lineItems)
    return getInvoice(db, id)
  })()

export function duplicateInvoice(db, id) {
  const original = getInvoice(db, id)
  if(!original) return null
  return createInvoice(db, {
    customer_id: original.customer_id,
    customerSnapshot: original.customerSnapshot,
    status: 'draft',
    issue_date: new Date().toISOString().slice(0, 10),
    due_date: null,
    notes: original.notes,
    lineItems: original.lineItems.map((li) => ({
      item_id: li.item_id,
      name: li.name,
      description: li.description,
      price: li.price,
      quantity: li.quantity,
      taxable: !!li.taxable,
      tax_rate: li.tax_rate
    }))
  })
}

export function setInvoiceStatus(db, id, status) {
  const now = new Date().toISOString()
  const paidAt = status === 'paid' ? now : null
  db.prepare(`UPDATE invoices SET status=?, paid_at=?, updated_at=? WHERE id=?`).run(status, paidAt, now, id)
  return getInvoice(db, id)
}

export function deleteInvoice(db, id) {
  db.prepare(`DELETE FROM invoices WHERE id = ?`).run(id)
}

export function invoicesForCustomer(db, customerId) {
  return db
    .prepare(`SELECT * FROM invoices WHERE customer_id = ? ORDER BY issue_date DESC`)
    .all(customerId)
}
