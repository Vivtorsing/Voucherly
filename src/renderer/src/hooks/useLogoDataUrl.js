import { useEffect, useState } from 'react'

export function useLogoDataUrl(businessId, logoPath) {
  const [logoDataUrl, setLogoDataUrl] = useState(null)

  useEffect(() => {
    if(!businessId || !logoPath) {
      setLogoDataUrl(null)
      return
    }
    let cancelled = false
    window.api.settings.getLogoDataUrl(businessId).then((url) => {
      if(!cancelled) setLogoDataUrl(url)
    })
    return () => {
      cancelled = true
    }
  }, [businessId, logoPath])

  return logoDataUrl
}
