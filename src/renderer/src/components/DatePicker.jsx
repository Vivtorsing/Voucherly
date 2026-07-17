import { useState, useRef, useEffect, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { useI18n } from '../context/I18nContext'
import { IconChevronLeft, IconChevronDown, IconX } from './Icons'

//here is where the locale code from the I18n json comes in as we can use that code to find translated month and weekdays names
function getMonthNames(localeCode) {
  const fmt = new Intl.DateTimeFormat(localeCode, { month: 'long' })
  return Array.from({ length: 12 }, (_, m) => fmt.format(new Date(2000, m, 1)))
}

function getWeekdayNames(localeCode) {
  const fmt = new Intl.DateTimeFormat(localeCode, { weekday: 'narrow' })
  return Array.from({ length: 7 }, (_, d) => fmt.format(new Date(2000, 0, 2 + d)))
}

function parseIso(value) {
  if(!value) return null
  const [y, m, d] = value.split('-').map(Number)
  if(!y) return null
  return new Date(y, m - 1, d)
}

function toIso(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export default function DatePicker({ value, onChange, placeholder, clearable = false }) {
  const { t, locale } = useI18n()
  const [open, setOpen] = useState(false)
  const [coords, setCoords] = useState(null)
  const [viewDate, setViewDate] = useState(() => parseIso(value) || new Date())
  const triggerRef = useRef(null)
  const menuRef = useRef(null)

  const monthNames = useMemo(() => getMonthNames(locale.code), [locale.code])
  const weekdayNames = useMemo(() => getWeekdayNames(locale.code), [locale.code])
  const displayFormatter = useMemo(
    () => new Intl.DateTimeFormat(locale.code, { month: 'short', day: 'numeric', year: 'numeric' }),
    [locale.code]
  )

  useEffect(() => {
    if(open) setViewDate(parseIso(value) || new Date())
  }, [open, value])

  const openMenu = () => {
    const rect = triggerRef.current.getBoundingClientRect()
    setCoords({ top: rect.bottom + 6, left: rect.left })
    setOpen(true)
  }

  useEffect(() => {
    if(!open) return
    const handleClick = (e) => {
      if(triggerRef.current?.contains(e.target) || menuRef.current?.contains(e.target)) return
      setOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [open])

  const year = viewDate.getFullYear()
  const month = viewDate.getMonth()
  const firstOfMonth = new Date(year, month, 1)
  const startWeekday = firstOfMonth.getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  const selected = parseIso(value)
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const cells = []
  for(let i = 0; i < startWeekday; i++) cells.push(null)
  for(let d = 1; d <= daysInMonth; d++) cells.push(d)

  const handlePick = (day) => {
    const picked = new Date(year, month, day)
    onChange(toIso(picked))
    setOpen(false)
  }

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
          textAlign: 'left',
          cursor: 'pointer',
          color: value ? 'var(--color-ink)' : 'var(--color-ink-faint)'
        }}
      >
        <span>{value ? displayFormatter.format(parseIso(value)) : placeholder || t('common.selectDate')}</span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {clearable && value && (
            <span
              role="button"
              tabIndex={-1}
              onClick={(e) => {
                e.stopPropagation()
                onChange('')
              }}
              style={{ color: 'var(--color-ink-faint)', display: 'flex' }}
            >
              <IconX size={13} />
            </span>
          )}
          <IconChevronDown size={14} />
        </span>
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
              borderRadius: 'var(--radius-md)',
              zIndex: 1000,
              padding: 14,
              width: 280
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                onClick={() => setViewDate(new Date(year, month - 1, 1))}
                aria-label={t('common.previousMonth')}
              >
                <IconChevronLeft size={15} />
              </button>
              <div style={{ fontWeight: 700, fontSize: 13.5 }}>
                {monthNames[month]} {year}
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                onClick={() => setViewDate(new Date(year, month + 1, 1))}
                aria-label={t('common.nextMonth')}
                style={{ transform: 'rotate(180deg)' }}
              >
                <IconChevronLeft size={15} />
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 2, marginBottom: 4 }}>
              {weekdayNames.map((d, i) => (
                <div
                  key={i}
                  style={{
                    textAlign: 'center',
                    fontSize: 10.5,
                    fontWeight: 700,
                    color: 'var(--color-ink-faint)',
                    padding: '4px 0'
                  }}
                >
                  {d}
                </div>
              ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 2 }}>
              {cells.map((day, i) => {
                if(!day) return <div key={i} />
                const cellDate = new Date(year, month, day)
                const isSelected =
                  selected &&
                  selected.getFullYear() === year &&
                  selected.getMonth() === month &&
                  selected.getDate() === day
                const isToday = cellDate.getTime() === today.getTime()

                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handlePick(day)}
                    style={{
                      width: '100%',
                      aspectRatio: '1',
                      borderRadius: 'var(--radius-sm)',
                      border: 'none',
                      background: isSelected ? 'var(--color-terracotta)' : 'transparent',
                      color: isSelected ? 'white' : isToday ? 'var(--color-terracotta-deep)' : 'var(--color-ink)',
                      fontWeight: isSelected || isToday ? 700 : 500,
                      fontSize: 12.5,
                      cursor: 'pointer',
                      transition: 'background var(--duration-fast) var(--ease-out)'
                    }}
                    className={isSelected ? '' : 'calendar-day'}
                  >
                    {day}
                  </button>
                )
              })}
            </div>

            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ width: '100%', marginTop: 10, justifyContent: 'center' }}
              onClick={() => {
                onChange(toIso(new Date()))
                setOpen(false)
              }}
            >
              {t('common.today')}
            </button>
          </div>,
          document.body
        )}
    </>
  )
}
