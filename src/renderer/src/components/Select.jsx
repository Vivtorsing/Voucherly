import { useState, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { IconChevronDown, IconCheck } from './Icons'

export default function Select({ value, onChange, options, placeholder = 'Select...', width }) {
  const [open, setOpen] = useState(false)
  const [coords, setCoords] = useState(null)
  const triggerRef = useRef(null)
  const menuRef = useRef(null)

  const selected = options.find((o) => o.value === value)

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
      //check if user is scrolling inside else close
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

  return (
    <>
      <button
        type="button"
        ref={triggerRef}
        onClick={() => (open ? setOpen(false) : openMenu())}
        className="select"
        style={{
          width: width || '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          textAlign: 'left',
          color: selected ? 'var(--color-ink)' : 'var(--color-ink-faint)',
          backgroundImage: 'none'
        }}
      >
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {selected ? selected.label : placeholder}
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
              overflowY: 'auto',
              padding: 6
            }}
          >
            {options.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(opt.value)
                  setOpen(false)
                }}
                className="select-option"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  width: '100%',
                  padding: '9px 12px',
                  fontSize: 13.5,
                  borderRadius: 'var(--radius-sm)',
                  borderColor: 'transparent',
                  background: opt.value === value ? 'var(--color-terracotta-soft)' : 'transparent',
                  color: opt.value === value ? 'var(--color-terracotta-deep)' : 'var(--color-ink)',
                  fontWeight: opt.value === value ? 600 : 500,
                  textAlign: 'left',
                  textTransform: opt.capitalize ? 'capitalize' : 'none',
                  transition: 'background var(--duration-fast) var(--ease-out)'
                }}
              >
                {opt.label}
                {opt.value === value && <IconCheck size={14} />}
              </button>
            ))}
          </div>,
          document.body
        )}
    </>
  )
}