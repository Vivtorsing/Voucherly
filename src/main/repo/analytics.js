//get all the summary data for the dashboard
export function getDashboardSummary(db) {
  const totals = db
    .prepare(
      `SELECT
        COALESCE(SUM(CASE WHEN status = 'paid' THEN total ELSE 0 END), 0) as paidTotal,
        COALESCE(SUM(CASE WHEN status = 'pending' THEN total ELSE 0 END), 0) as pendingTotal,
        COALESCE(SUM(CASE WHEN status = 'draft' THEN total ELSE 0 END), 0) as draftTotal,
        COALESCE(SUM(CASE WHEN status = 'loss' THEN total ELSE 0 END), 0) as lossTotal,
        COALESCE(SUM(tax_total), 0) as taxTotal,
        COALESCE(SUM(CASE WHEN status = 'paid' THEN tax_total ELSE 0 END), 0) as taxCollectedPaid,
        COUNT(CASE WHEN status = 'paid' THEN 1 END) as paidCount,
        COUNT(CASE WHEN status = 'pending' THEN 1 END) as pendingCount,
        COUNT(CASE WHEN status = 'draft' THEN 1 END) as draftCount,
        COUNT(CASE WHEN status = 'loss' THEN 1 END) as lossCount,
        COUNT(*) as totalCount
      FROM invoices`
    )
    .get()

  const recentInvoices = db
    .prepare(
      `SELECT invoices.*, customers.name as customer_name FROM invoices
       LEFT JOIN customers ON customers.id = invoices.customer_id
       ORDER BY invoices.created_at DESC LIMIT 8`
    )
    .all()

  const monthly = db
    .prepare(
      `SELECT strftime('%Y-%m', issue_date) as month,
        COALESCE(SUM(CASE WHEN status = 'paid' THEN total ELSE 0 END), 0) as paid,
        COALESCE(SUM(CASE WHEN status = 'pending' THEN total ELSE 0 END), 0) as pending
       FROM invoices
       WHERE issue_date >= date('now', '-11 months', 'start of month')
       GROUP BY month ORDER BY month ASC`
    )
    .all()

  const customerCount = db.prepare(`SELECT COUNT(*) as c FROM customers`).get().c
  const itemCount = db.prepare(`SELECT COUNT(*) as c FROM items`).get().c

  return { totals, recentInvoices, monthly, customerCount, itemCount }
}

//tax and earning report
export function getTaxReport(db, { dateFrom, dateTo, customerId = null } = {}) {
  let query = `
    SELECT invoices.*, customers.name as customer_name FROM invoices
    LEFT JOIN customers ON customers.id = invoices.customer_id
    WHERE invoices.issue_date >= ? AND invoices.issue_date <= ?
  `
  const params = [dateFrom, dateTo]
  if(customerId) {
    query += ` AND invoices.customer_id = ?`
    params.push(customerId)
  }
  query += ` ORDER BY invoices.issue_date ASC`
  const invoices = db.prepare(query).all(...params)

  const summary = invoices.reduce(
    (acc, inv) => {
      acc.totalInvoiced += inv.total
      acc.subtotalInvoiced += inv.subtotal
      acc.taxTotal += inv.tax_total
      if(inv.status === 'paid') {
        acc.paidTotal += inv.total
        acc.taxCollectedPaid += inv.tax_total
      }
      if(inv.status === 'pending') acc.pendingTotal += inv.total
      if(inv.status === 'loss') acc.lossTotal += inv.total
      return acc
    },
    { totalInvoiced: 0, subtotalInvoiced: 0, taxTotal: 0, taxCollectedPaid: 0, paidTotal: 0, pendingTotal: 0, lossTotal: 0 }
  )

  return { invoices, summary }
}
