import { createContext, useContext, useState, useCallback, useEffect } from 'react'

const BusinessContext = createContext(null)

export function BusinessProvider({ children }) {
  const [activeBusiness, setActiveBusinessState] = useState(null)
  const [settings, setSettings] = useState(null)
  const [toasts, setToasts] = useState([])

  const pushToast = useCallback((message, type = 'default') => {
    const id = crypto.randomUUID()
    setToasts((prev) => [...prev, { id, message, type }])
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 3200)
  }, [])

  const refreshSettings = useCallback(async (businessId) => {
    if(!businessId) return
    const s = await window.api.settings.get(businessId)
    setSettings(s)
  }, [])

  const setActiveBusiness = useCallback(
    async (business) => {
      setActiveBusiness_internal(business)
      if(business) await refreshSettings(business.id)
      else setSettings(null)
    },
    [refreshSettings]
  )

  const setActiveBusiness_internal = setActiveBusinessState

  useEffect(() => {
    if(activeBusiness) refreshSettings(activeBusiness.id)
  }, [activeBusiness?.id, refreshSettings])

  return (
    <BusinessContext.Provider
      value={{
        activeBusiness,
        setActiveBusiness,
        settings,
        refreshSettings: () => refreshSettings(activeBusiness?.id),
        pushToast,
        toasts
      }}
    >
      {children}
    </BusinessContext.Provider>
  )
}

export function useBusiness() {
  const ctx = useContext(BusinessContext)
  if(!ctx) throw new Error('useBusiness must be used within BusinessProvider')
  return ctx
}
