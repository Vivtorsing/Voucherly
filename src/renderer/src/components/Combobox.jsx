import { useState, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { useI18n } from '../context/I18nContext'
import { IconSearch, IconChevronDown } from './Icons'

export default function Combobox({ items, value, onSelect, getLabel, getSubLabel, placeholder, renderEmpty }) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [coords, setCoords] = useState(null)
  const triggerRef = useRef(null)
  const menuRef = useRef(null)

  const openMenu = () => {
    const rect = triggerRef.current.getBoundingClientRect()
    setCoords({ top: rect.bottom + 6, left: rect.left, width: rect.width })
    setOpen(true)
  }

  useEffect(() => {
    if(!open) return
    const handleClick = (e) => {
      if(triggerRef.current?.contains(e.target) || menuRef.current?.contains(e.target)) return
      setOpen(false)
    }
    const handleScroll = (e) => {
      //check if scroll is inside else close
      if(menuRef.current?.contains(e.target)) return
      setOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    window.addEventListener('scroll', handleScroll, true)
    window.addEventListener('resize', handleScroll)
    return () => {
      document.removeEventListener('mousedown', handleClick)
      window.removeEventListener('scroll', handleScroll, true)
      window.removeEventListener('resize', handleScroll)
    }
  }, [open])

  const filtered = items.filter((i) => getLabel(i).toLowerCase().includes(query.toLowerCase()))

  return (
    <>
      <button
        type="button"
        ref={triggerRef}
        onClick={() => (open ? setOpen(false) : openMenu())}
        className="input"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          cursor: 'pointer',
          textAlign: 'left',
          width: '100%',
          color: value ? 'var(--color-ink)' : 'var(--color-ink-faint)'
        }}
      >
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {value ? getLabel(value) : placeholder}
        </span>
        <IconChevronDown size={15} />
      </button>

      {open &&
        coords &&
        createPortal(
          <div
            ref={menuRef}
            className="popover-panel"
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              width: coords.width,
              borderRadius: 'var(--radius-md)',
              zIndex: 1000,
              maxHeight: 280,
              overflowY: 'auto'
            }}
          >
            <div style={{ padding: 8, borderBottom: '1px solid var(--color-border-soft)' }}>
              <div className="search-box">
                <IconSearch size={14} />
                <input
                  autoFocus
                  className="input"
                  style={{ padding: '7px 10px 7px 32px', fontSize: 13 }}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t('invoice.typeToSearch')}
                />
              </div>
            </div>
            {filtered.length === 0 ? (
              <div style={{ padding: 16, fontSize: 13, color: 'var(--color-ink-faint)', textAlign: 'center' }}>
                {renderEmpty ? renderEmpty() : t('invoice.noMatches')}
              </div>
            ) : (
              <div style={{ padding: 6 }}>
                {filtered.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="menu-item"
                    onClick={() => {
                      onSelect(item)
                      setOpen(false)
                      setQuery('')
                    }}
                    style={{
                      display: 'block',
                      width: '100%',
                      padding: '9px 12px',
                      textAlign: 'left',
                      background: 'transparent',
                      border: 'none',
                      borderRadius: 'var(--radius-sm)',
                      color: 'var(--color-ink)'
                    }}
                  >
                    <div style={{ fontWeight: 600, fontSize: 13.5 }}>{getLabel(item)}</div>
                    {getSubLabel && (
                      <div style={{ fontSize: 11.5, color: 'var(--color-ink-faint)', marginTop: 1 }}>{getSubLabel(item)}</div>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>,
          document.body
        )}
    </>
  )
}