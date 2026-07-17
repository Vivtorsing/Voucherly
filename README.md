# Voucherly

## An Invoice App Made For Small Businesses By Small Businesses

<p align="center">
    <img src="resources/icon.png" alt="App Icon" width="128" align="center"/>
</p>

Many small businesses I have talked to are using outdated Quickbooks from the 2010s as they are not willing to pay a Subscription just to create an invoice. So Voucherly is built from the ground up with this in mind to help small businesses easily create invoices! A local-first desktop invoicing app for small business owners, built with Electron, Vite, React, and SQLite.

## Features

- **Multiple businesses**: create, rename, and delete as many businesses as you run. Each business gets its own isolated SQLite database file, so deleting a business is instant and there's zero risk of data mixing between businesses.
- **Dashboard**: paid/pending/draft/loss totals, tax collected, a 12-month revenue chart, and recent invoices.
- **Create Invoice**: search-and-select customers and items with autofill, per-line tax overrides, live PDF preview as you type, duplicate-and-modify, and save as draft or send.
- **Customers & Items**: full CRUD with fast search, built on indexed SQL queries so it stays fast even with thousands of records.
- **Invoices**: sortable/filterable/searchable list, status changes (draft / pending / paid / loss), duplicate, edit, delete.
- **Tax Report**: date-range + customer-filtered earnings/tax summary, useful for quarterly/annual filing or pulling a customer's full invoice history.
- **Settings**: logo upload, business info, currency symbol, default tax rate, invoice number prefix, language.
- **i18n-ready**: language strings live in `src/renderer/src/locales/*.json`. English and test file included; community translations just need a new JSON file dropped in and registered in `locales/index.js`.

## Preview

### Business Page
![Business Page](images/BusinessPage.png)

### Dashboard
![Dashboard](images/Dashboard.png)

### Create Invoice
![Create Invoice](images/CreateInvoice.png)

### Customers
![Customers](images/Customers.png)

### Items
![Items](images/Items.png)

### Tax Report
![Tax Report](images/TaxReport.png)

### Invoice PDF
![Invoice PDF](images/Invoice.png)

## What is New?

- **better-sqlite3** for storage — synchronous, very fast, and way better than using a JSON...
- **better user interface** for everything and I think it is much better than before!
- **language support** so anyone can use it!
- **other feedback** like tax reports, better looking invoices, etc

## V0?

- If you want to use the old Voucherly, you can use the files in the V0 folder!

## Setup

```bash
npm install
npm run rebuild #rebuilds better-sqlite3's native binary
npm run dev
```

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start the app in development with hot reload |
| `npm run build` | Production build (renderer + main + preload) |
| `npm run build:win` / `:mac` / `:linux` | Build + package an installer for that platform |
| `npm run rebuild` | Rebuild native modules (better-sqlite3) for Electron |

## Adding a new language

1. Copy `src/renderer/src/locales/en.json` to e.g. `es.json`.
2. Translate the `strings` values (keep the keys identical).
3. Update `code` and `nativeName` at the top of the file. Please ensure that the code is valid as we use the code to get the months and weekdays!
4. Add the import + entry to `src/renderer/src/locales/index.js`:
   ```js
   import es from './es.json'
   export const availableLocales = [en, es]
   ```
5. It'll automatically show up in Settings → Language.

## Data location

Each business's database lives at:

- **Windows**: `%APPDATA%\invoice-app\businesses\<business-id>.db`
- **macOS**: `~/Library/Application Support/invoice-app/businesses/<business-id>.db`
- **Linux**: `~/.config/invoice-app/businesses/<business-id>.db`

The list of businesses (name → db file mapping) is in `businesses.json` in that same parent folder.
