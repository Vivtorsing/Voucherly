import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'

export default function AppShell() {
  return (
    <div style={{ display: 'flex', height: '100vh', width: '100vw' }}>
      <Sidebar />
      <main
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '32px 40px 60px',
          background: 'var(--color-paper)'
        }}
      >
        <div className="page-enter" style={{ maxWidth: 1180, margin: '0 auto' }}>
          <Outlet />
        </div>
      </main>
    </div>
  )
}
