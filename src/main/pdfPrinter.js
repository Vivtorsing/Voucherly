import { BrowserWindow } from 'electron'

//print PDF system to get the PDF download
export async function printHtmlToPdf(html) {
  const win = new BrowserWindow({
    show: false,
    webPreferences: {
      sandbox: true,
      offscreen: false
    }
  })

  try {
    await win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html))
    const pdfBuffer = await win.webContents.printToPDF({
      printBackground: true,
      preferCSSPageSize: true,
      margins: { marginType: 'none' }
    })
    return pdfBuffer
  } finally {
    win.destroy()
  }
}
