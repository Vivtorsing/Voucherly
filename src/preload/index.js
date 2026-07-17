import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'

const api = {
  businesses: {
    list: () => ipcRenderer.invoke('businesses:list'),
    create: (name) => ipcRenderer.invoke('businesses:create', name),
    rename: (id, name) => ipcRenderer.invoke('businesses:rename', id, name),
    delete: (id) => ipcRenderer.invoke('businesses:delete', id)
  },
  customers: {
    list: (businessId, opts) => ipcRenderer.invoke('customers:list', businessId, opts),
    get: (businessId, id) => ipcRenderer.invoke('customers:get', businessId, id),
    create: (businessId, data) => ipcRenderer.invoke('customers:create', businessId, data),
    update: (businessId, id, data) => ipcRenderer.invoke('customers:update', businessId, id, data),
    delete: (businessId, id) => ipcRenderer.invoke('customers:delete', businessId, id),
    invoiceCount: (businessId, id) => ipcRenderer.invoke('customers:invoiceCount', businessId, id)
  },
  items: {
    list: (businessId, opts) => ipcRenderer.invoke('items:list', businessId, opts),
    get: (businessId, id) => ipcRenderer.invoke('items:get', businessId, id),
    create: (businessId, data) => ipcRenderer.invoke('items:create', businessId, data),
    update: (businessId, id, data) => ipcRenderer.invoke('items:update', businessId, id, data),
    delete: (businessId, id) => ipcRenderer.invoke('items:delete', businessId, id)
  },
  invoices: {
    list: (businessId, opts) => ipcRenderer.invoke('invoices:list', businessId, opts),
    get: (businessId, id) => ipcRenderer.invoke('invoices:get', businessId, id),
    nextNumber: (businessId) => ipcRenderer.invoke('invoices:nextNumber', businessId),
    create: (businessId, data) => ipcRenderer.invoke('invoices:create', businessId, data),
    update: (businessId, id, data) => ipcRenderer.invoke('invoices:update', businessId, id, data),
    duplicate: (businessId, id) => ipcRenderer.invoke('invoices:duplicate', businessId, id),
    setStatus: (businessId, id, status) => ipcRenderer.invoke('invoices:setStatus', businessId, id, status),
    delete: (businessId, id) => ipcRenderer.invoke('invoices:delete', businessId, id),
    forCustomer: (businessId, customerId) => ipcRenderer.invoke('invoices:forCustomer', businessId, customerId)
  },
  analytics: {
    dashboard: (businessId) => ipcRenderer.invoke('analytics:dashboard', businessId),
    taxReport: (businessId, opts) => ipcRenderer.invoke('analytics:taxReport', businessId, opts)
  },
  settings: {
    get: (businessId) => ipcRenderer.invoke('settings:get', businessId),
    update: (businessId, data) => ipcRenderer.invoke('settings:update', businessId, data),
    pickLogo: (businessId) => ipcRenderer.invoke('settings:pickLogo', businessId),
    getLogoDataUrl: (businessId) => ipcRenderer.invoke('settings:getLogoDataUrl', businessId)
  },
  pdf: {
    saveHtmlAsPdf: (html, suggestedFileName) => ipcRenderer.invoke('pdf:saveHtmlAsPdf', html, suggestedFileName)
  }
}

if(process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  window.electron = electronAPI
  window.api = api
}
