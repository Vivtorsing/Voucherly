export function getBusinessMeta(db) {
  return db.prepare(`SELECT * FROM business_meta WHERE id = 1`).get()
}

const EDITABLE_FIELDS = [
  'name',
  'email',
  'phone',
  'address',
  'logo_path',
  'currency_symbol',
  'currency_code',
  'default_tax_rate',
  'language',
  'invoice_prefix',
  'invoice_notes_default',
  'date_format',
  'accent_color'
]

export function updateBusinessMeta(db, data) {
  const current = getBusinessMeta(db)
  const merged = { ...current }
  for(const field of EDITABLE_FIELDS) {
    if(data[field] !== undefined) merged[field] = data[field]
  }
  db.prepare(
    `UPDATE business_meta SET
      name=@name, email=@email, phone=@phone, address=@address, logo_path=@logo_path,
      currency_symbol=@currency_symbol, currency_code=@currency_code, default_tax_rate=@default_tax_rate,
      language=@language, invoice_prefix=@invoice_prefix, invoice_notes_default=@invoice_notes_default,
      date_format=@date_format, accent_color=@accent_color
     WHERE id = 1`
  ).run(merged)
  return getBusinessMeta(db)
}
