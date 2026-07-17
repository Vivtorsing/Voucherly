import { ipcMain, dialog, app, shell } from 'electron'
import { writeFileSync, copyFileSync, mkdirSync, existsSync, readFileSync } from 'fs'
import { join, extname } from 'path'
import { listBusinesses, createBusinessEntry, renameBusinessEntry, deleteBusinessEntry, getBusiness } from './businessRegistry.js'
import { openBusinessDb, deleteBusinessDbFile } from './dbManager.js'
import { printHtmlToPdf } from './pdfPrinter.js'
import * as customers from './repo/customers.js'
import * as items from './repo/items.js'
import * as invoices from './repo/invoices.js'
import * as analytics from './repo/analytics.js'
import * as settings from './repo/settings.js'

function dbFor(businessId) {
  const entry = getBusiness(businessId)
  if(!entry) throw new Error('Business not found')
  return openBusinessDb(entry)
}

function mimeFor(filePath) {
  const ext = extname(filePath).toLowerCase()
  if(ext === '.jpg' || ext === '.jpeg') return 'image/jpeg'
  if(ext === '.png') return 'image/png'
  return 'application/octet-stream'
}

function readAsDataUrl(filePath) {
  if(!filePath || !existsSync(filePath)) return null
  const buf = readFileSync(filePath)
  return `data:${mimeFor(filePath)};base64,${buf.toString('base64')}`
}

export function registerIpcHandlers() {
  //quickly parse through each business and get their logo and accent color
  ipcMain.handle('businesses:list', () => {
    const list = listBusinesses()
    return list.map((entry) => {
      try {
        const db = openBusinessDb(entry)
        const meta = settings.getBusinessMeta(db)
        return {
          ...entry,
          accentColor: meta?.accent_color || null,
          logoDataUrl: readAsDataUrl(meta?.logo_path)
        }
      } catch {
        //fallback just in case
        return { ...entry, accentColor: null, logoDataUrl: null }
      }
    })
  })
  ipcMain.handle('businesses:create', (_e, name) => createBusinessEntry(name))
  ipcMain.handle('businesses:rename', (_e, id, name) => renameBusinessEntry(id, name))
  ipcMain.handle('businesses:delete', (_e, id) => {
    const entry = getBusiness(id)
    if(entry) deleteBusinessDbFile(entry)
    deleteBusinessEntry(id)
    return true
  })

  //customers
  ipcMain.handle('customers:list', (_e, businessId, opts) => customers.listCustomers(dbFor(businessId), opts))
  ipcMain.handle('customers:get', (_e, businessId, id) => customers.getCustomer(dbFor(businessId), id))
  ipcMain.handle('customers:create', (_e, businessId, data) => customers.createCustomer(dbFor(businessId), data))
  ipcMain.handle('customers:update', (_e, businessId, id, data) => customers.updateCustomer(dbFor(businessId), id, data))
  ipcMain.handle('customers:delete', (_e, businessId, id) => {
    customers.deleteCustomer(dbFor(businessId), id)
    return true
  })
  ipcMain.handle('customers:invoiceCount', (_e, businessId, id) => customers.customerInvoiceCount(dbFor(businessId), id))

  //items
  ipcMain.handle('items:list', (_e, businessId, opts) => items.listItems(dbFor(businessId), opts))
  ipcMain.handle('items:get', (_e, businessId, id) => items.getItem(dbFor(businessId), id))
  ipcMain.handle('items:create', (_e, businessId, data) => items.createItem(dbFor(businessId), data))
  ipcMain.handle('items:update', (_e, businessId, id, data) => items.updateItem(dbFor(businessId), id, data))
  ipcMain.handle('items:delete', (_e, businessId, id) => {
    items.deleteItem(dbFor(businessId), id)
    return true
  })

  //invoices
  ipcMain.handle('invoices:list', (_e, businessId, opts) => invoices.listInvoices(dbFor(businessId), opts))
  ipcMain.handle('invoices:get', (_e, businessId, id) => invoices.getInvoice(dbFor(businessId), id))
  ipcMain.handle('invoices:nextNumber', (_e, businessId) => invoices.peekNextInvoiceNumber(dbFor(businessId)))
  ipcMain.handle('invoices:create', (_e, businessId, data) => invoices.createInvoice(dbFor(businessId), data))
  ipcMain.handle('invoices:update', (_e, businessId, id, data) => invoices.updateInvoice(dbFor(businessId), id, data))
  ipcMain.handle('invoices:duplicate', (_e, businessId, id) => invoices.duplicateInvoice(dbFor(businessId), id))
  ipcMain.handle('invoices:setStatus', (_e, businessId, id, status) => invoices.setInvoiceStatus(dbFor(businessId), id, status))
  ipcMain.handle('invoices:delete', (_e, businessId, id) => {
    invoices.deleteInvoice(dbFor(businessId), id)
    return true
  })
  ipcMain.handle('invoices:forCustomer', (_e, businessId, customerId) => invoices.invoicesForCustomer(dbFor(businessId), customerId))

  //analytics
  ipcMain.handle('analytics:dashboard', (_e, businessId) => analytics.getDashboardSummary(dbFor(businessId)))
  ipcMain.handle('analytics:taxReport', (_e, businessId, opts) => analytics.getTaxReport(dbFor(businessId), opts))

  //settings
  ipcMain.handle('settings:get', (_e, businessId) => settings.getBusinessMeta(dbFor(businessId)))
  ipcMain.handle('settings:update', (_e, businessId, data) => settings.updateBusinessMeta(dbFor(businessId), data))

  //logo upload
  ipcMain.handle('settings:pickLogo', async (_e, businessId) => {
    const result = await dialog.showOpenDialog({
      properties: ['openFile'],
      filters: [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg'] }]
    })
    if(result.canceled || !result.filePaths[0]) return null
    const src = result.filePaths[0]
    const dir = join(app.getPath('userData'), 'logos')
    if(!existsSync(dir)) mkdirSync(dir, { recursive: true })
    const dest = join(dir, `${businessId}${extname(src)}`)
    copyFileSync(src, dest)
    settings.updateBusinessMeta(dbFor(businessId), { logo_path: dest })
    return { path: dest, dataUrl: readAsDataUrl(dest) }
  })

  ipcMain.handle('settings:getLogoDataUrl', (_e, businessId) => {
    const meta = settings.getBusinessMeta(dbFor(businessId))
    return readAsDataUrl(meta?.logo_path)
  })

  //PDF export
  ipcMain.handle('pdf:saveHtmlAsPdf', async (_e, html, suggestedFileName) => {
    const result = await dialog.showSaveDialog({
      defaultPath: suggestedFileName || 'document.pdf',
      filters: [{ name: 'PDF', extensions: ['pdf'] }]
    })
    if(result.canceled || !result.filePath) return null

    const buffer = await printHtmlToPdf(html)
    writeFileSync(result.filePath, buffer)
    shell.showItemInFolder(result.filePath)
    return result.filePath
  })
}
