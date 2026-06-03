import { useState, useEffect, useRef } from 'react'

const posterCache = new Map<string, string | null>()

export function useFilmPoster(title: string, year?: number) {
  const cacheKey = `${title}__${year ?? ''}`

  const [src, setSrc] = useState<string | null | undefined>(
    posterCache.has(cacheKey) ? posterCache.get(cacheKey) : undefined
  )
  const [status, setStatus] = useState<'idle' | 'loading' | 'loaded' | 'error'>(
    posterCache.has(cacheKey) ? (posterCache.get(cacheKey) ? 'loaded' : 'error') : 'idle'
  )
  const imgRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (posterCache.has(cacheKey)) {
      const cached = posterCache.get(cacheKey)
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

        const query = year ? `${title} ${year} film` : `${title} film`
        const url =
          `https://en.wikipedia.org/w/api.php?action=query` +
          `&generator=search&gsrsearch=${encodeURIComponent(query)}&gsrlimit=1` +
          `&prop=pageimages&pithumbsize=300&format=json&origin=*`

        fetch(url)
          .then(r => r.json())
          .then(data => {
            const pages = data?.query?.pages
            if (!pages) throw new Error('no pages')
            const page = Object.values(pages)[0] as { thumbnail?: { source: string } }
            const imgUrl = page?.thumbnail?.source
            if (imgUrl) {
              posterCache.set(cacheKey, imgUrl)
              setSrc(imgUrl)
              setStatus('loaded')
            } else {
              throw new Error('no image')
            }
          })
          .catch(() => {
            posterCache.set(cacheKey, null)
            setSrc(null)
            setStatus('error')
          })
      },
      { rootMargin: '300px' }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [cacheKey, title, year])

  return { imgRef, src, status }
}
