import { COVERS } from '../../data/covers'

interface FilmPosterImgProps {
  id: string
  title: string
}

export default function FilmPosterImg({ id, title }: FilmPosterImgProps) {
  const src = COVERS[id]

  if (src) {
    return (
      <div className="entry-poster">
        <img src={src} alt={title} loading="lazy" />
      </div>
    )
  }

  return <div className="entry-poster-placeholder">🎬</div>
}
