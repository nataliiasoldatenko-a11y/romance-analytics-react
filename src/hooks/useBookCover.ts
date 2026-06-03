import { useState, useEffect, useRef } from 'react'

const coverCache = new Map<string, string | null>()

export function useBookCover(title: string) {
  const [src, setSrc] = useState<string | null | undefined>(
    coverCache.has(title) ? coverCache.get(title) : undefined
  )
  const [status, setStatus] = useState<'idle' | 'loading' | 'loaded' | 'error'>(
    coverCache.has(title) ? (coverCache.get(title) ? 'loaded' : 'error') : 'idle'
  )
  const imgRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (coverCache.has(title)) {
      const cached = coverCache.get(title)
      setSrc(cached ?? null)
      setStatus(cached ? 'loaded' : 'error')
      return
    }

    const el = imgRef.current
    if (!el) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0].isIntersecting) return
        observer.disconnect()
        setStatus('loading')
        fetch(`https://openlibrary.org/search.json?title=${encodeURIComponent(title)}&limit=1&fields=cover_i`)
          .then(r => r.json())
          .then(data => {
            if (data.docs && data.docs[0] && data.docs[0].cover_i) {
              const url = `https://covers.openlibrary.org/b/id/${data.docs[0].cover_i}-M.jpg`
              coverCache.set(title, url)
              setSrc(url)
              setStatus('loaded')
            } else {
              coverCache.set(title, null)
              setSrc(null)
              setStatus('error')
            }
          })
          .catch(() => {
            coverCache.set(title, null)
            setSrc(null)
            setStatus('error')
          })
      },
      { rootMargin: '300px' }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [title])

  return { imgRef, src, status }
}
