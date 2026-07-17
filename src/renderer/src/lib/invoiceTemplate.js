//the invoice template which is the preview and the actual pdf invoice as well

const DEFAULT_ACCENT = '#fc6600'

const EN_FALLBACK = {
  'pdf.billTo': 'Bill To',
  'pdf.issueDate': 'Issue Date',
  'pdf.dueDate': 'Due Date',
  'pdf.item': 'Item',
  'pdf.description': 'Description',
  'pdf.qty': 'Qty',
  'pdf.price': 'Price',
  'pdf.tax': 'Tax',
  'pdf.amount': 'Amount',
  'pdf.subtotal': 'Subtotal',
  'pdf.total': 'Total',
  'pdf.notes': 'Notes',
  'pdf.noLineItems': 'No line items',
  'pdf.noCustomer': 'No customer',
  'pdf.yourBusiness': 'Your Business',
  'pdf.invoiceTitle': 'INVOICE',
  'status.paid': 'Paid',
  'status.pending': 'Pending',
  'status.draft': 'Draft',
  'status.loss': 'Loss'
}

function esc(value) {
  if(value === null || value === undefined) return ''
  return String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
}

function fmtMoney(symbol, n) {
  const num = Number(n) || 0
  return `${esc(symbol)}${num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function fmtDate(dateStr) {
  if(!dateStr) return ''
  const [y, m, d] = dateStr.split('-')
  if(!y) return esc(dateStr)
  return `${m}/${d}/${y}`
}

export function buildInvoiceHtml({ invoice, business, logoDataUrl, locale }) {
  const strings = { ...EN_FALLBACK, ...(locale || {}) }
  const tr = (key) => strings[key] || EN_FALLBACK[key] || key

  const symbol = business?.currency_symbol || '$'
  const accent = business?.accent_color || DEFAULT_ACCENT
  const customer = invoice.customerSnapshot || {}
  const lines = invoice.lineItems || []

  const rowsHtml = lines
    .map(
      (li) => `
      <tr>
        <td class="cell name">${esc(li.name)}</td>
        <td class="cell desc">${esc(li.description || '')}</td>
        <td class="cell qty">${esc(li.quantity)}</td>
        <td class="cell price">${fmtMoney(symbol, li.price)}</td>
        <td class="cell tax">${li.taxable ? esc(li.tax_rate) + '%' : '—'}</td>
        <td class="cell amount">${fmtMoney(symbol, li.line_total ?? Number(li.price) * Number(li.quantity))}</td>
      </tr>`
    )
    .join('')

  const statusClass = `status-${invoice.status || 'draft'}`
  const statusLabel = tr(`status.${invoice.status || 'draft'}`)

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  @page { size: letter; margin: 0; }
  * { box-sizing: border-box; }
  body {
    font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, Arial, sans-serif;
    color: #2b2630;
    font-size: 13px;
    line-height: 1.4;
    margin: 0;
    padding: 0.5in 0.6in;
    background: #ffffff;
  }

  /*header*/
  .header { display: flex; justify-content: space-between; align-items: flex-start; gap: 24px; margin-bottom: 24px; }
  .header-left { display: flex; flex-direction: column; align-items: flex-start; }
  .logo { max-width: 130px; max-height: 64px; object-fit: contain; margin-bottom: 10px; }
  .business-name { font-size: 17px; font-weight: 700; color: #1f1d2b; margin: 0 0 4px; }
  .business-detail { font-size: 11px; color: #6f6a7d; margin: 1px 0; line-height: 1.5; }
  .header-right { text-align: right; flex-shrink: 0; }
  .invoice-title { font-size: 26px; font-weight: 800; color: ${accent}; letter-spacing: 1px; margin: 0; }
  .invoice-number { font-size: 12.5px; color: #6f6a7d; margin: 5px 0 10px; font-family: 'JetBrains Mono', ui-monospace, monospace; }
  .dates-line { font-size: 11.5px; color: #6f6a7d; margin-bottom: 3px; }
  .dates-line strong { color: #2b2630; font-weight: 600; }
  .status-pill {
    display: inline-block; font-size: 10px; font-weight: 700; text-transform: uppercase;
    letter-spacing: 0.4px; padding: 3px 11px; border-radius: 999px; margin-top: 8px;
  }
  .status-paid { background: #e2ecde; color: #5d8266; }
  .status-pending { background: #f3e9d2; color: #c89b3c; }
  .status-draft { background: #ece9f0; color: #6f6a7d; }
  .status-loss { background: #f5dfdf; color: #b54552; }

  .divider { border: none; border-top: 1px solid #e8e2d6; margin: 0 0 24px; }

  /*bill to section*/
  .meta-row { margin-bottom: 26px; }
  .section-label { font-size: 9.5px; font-weight: 700; color: #9b96a8; letter-spacing: 0.5px; text-transform: uppercase; margin-bottom: 6px; }
  .customer-name { font-size: 14.5px; font-weight: 700; color: #1f1d2b; margin: 0 0 3px; }

  table { width: 100%; border-collapse: collapse; margin-bottom: 22px; }
  thead th {
    text-align: left; font-size: 10px; font-weight: 700; color: #9b96a8;
    text-transform: uppercase; letter-spacing: 0.3px; padding-bottom: 8px; border-bottom: 1.5px solid #e8e2d6;
  }
  thead th.qty, thead th.tax { text-align: center; }
  thead th.price, thead th.amount { text-align: right; }
  .cell { padding: 9px 4px; border-bottom: 1px solid #f0ebe1; font-size: 12.5px; vertical-align: top; }
  .cell.name { font-weight: 600; }
  .cell.desc { color: #6f6a7d; font-size: 11.5px; }
  .cell.qty, .cell.tax { text-align: center; }
  .cell.price, .cell.amount { text-align: right; font-variant-numeric: tabular-nums; }
  .cell.amount { font-weight: 700; }

  .totals { display: flex; justify-content: flex-end; margin-bottom: 28px; }
  .totals-box { width: 230px; }
  .totals-line { display: flex; justify-content: space-between; font-size: 12.5px; color: #6f6a7d; padding: 4px 0; }
  .totals-line.grand {
    font-size: 16px; font-weight: 800; color: ${accent}; padding-top: 10px;
    margin-top: 6px; border-top: 1.5px solid #e8e2d6;
  }
  .totals-line.grand span:first-child { color: #1f1d2b; }

  .notes-label { font-size: 10px; font-weight: 700; color: #9b96a8; letter-spacing: 0.4px; text-transform: uppercase; margin-bottom: 5px; }
  .notes-text { font-size: 11.5px; color: #6f6a7d; font-style: italic; line-height: 1.6; white-space: pre-wrap; }
</style>
</head>
<body>
  <div class="header">
    <div class="header-left">
      ${logoDataUrl ? `<img class="logo" src="${logoDataUrl}" />` : ''}
      <p class="business-name">${esc(business?.name || tr('pdf.yourBusiness'))}</p>
      ${business?.address ? `<p class="business-detail">${esc(business.address).replace(/\n/g, '<br/>')}</p>` : ''}
      ${business?.email ? `<p class="business-detail">${esc(business.email)}</p>` : ''}
      ${business?.phone ? `<p class="business-detail">${esc(business.phone)}</p>` : ''}
    </div>
    <div class="header-right">
      <p class="invoice-title">${esc(tr('pdf.invoiceTitle'))}</p>
      <p class="invoice-number">${esc(invoice.invoice_number)}</p>
      <div class="dates-line">${esc(tr('pdf.issueDate'))}: <strong>${fmtDate(invoice.issue_date)}</strong></div>
      ${invoice.due_date ? `<div class="dates-line">${esc(tr('pdf.dueDate'))}: <strong>${fmtDate(invoice.due_date)}</strong></div>` : ''}
      <span class="status-pill ${statusClass}">${esc(statusLabel)}</span>
    </div>
  </div>

  <hr class="divider" />

  <div class="meta-row">
    <p class="section-label">${esc(tr('pdf.billTo'))}</p>
    <p class="customer-name">${esc(customer.name || tr('pdf.noCustomer'))}</p>
    ${customer.address ? `<p class="business-detail">${esc(customer.address).replace(/\n/g, '<br/>')}</p>` : ''}
    ${customer.email ? `<p class="business-detail">${esc(customer.email)}</p>` : ''}
    ${customer.phone ? `<p class="business-detail">${esc(customer.phone)}</p>` : ''}
  </div>

  <table>
    <thead>
      <tr>
        <th>${esc(tr('pdf.item'))}</th>
        <th>${esc(tr('pdf.description'))}</th>
        <th class="qty">${esc(tr('pdf.qty'))}</th>
        <th class="price">${esc(tr('pdf.price'))}</th>
        <th class="tax">${esc(tr('pdf.tax'))}</th>
        <th class="amount">${esc(tr('pdf.amount'))}</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml || `<tr><td class="cell" colspan="6" style="text-align:center;color:#a8a3b3;">${esc(tr('pdf.noLineItems'))}</td></tr>`}
    </tbody>
  </table>

  <div class="totals">
    <div class="totals-box">
      <div class="totals-line"><span>${esc(tr('pdf.subtotal'))}</span><span>${fmtMoney(symbol, invoice.subtotal)}</span></div>
      <div class="totals-line"><span>${esc(tr('pdf.tax'))}</span><span>${fmtMoney(symbol, invoice.tax_total)}</span></div>
      <div class="totals-line grand"><span>${esc(tr('pdf.total'))}</span><span>${fmtMoney(symbol, invoice.total)}</span></div>
    </div>
  </div>

  ${invoice.notes
      ? `<div><p class="notes-label">${esc(tr('pdf.notes'))}</p><p class="notes-text">${esc(invoice.notes)}</p></div>`
      : ''
    }
</body>
</html>`
}