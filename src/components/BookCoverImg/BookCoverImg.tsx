import { COVERS } from '../../data/covers'

interface BookCoverImgProps {
  id: string
  title: string
}

export default function BookCoverImg({ id, title }: BookCoverImgProps) {
  const src = COVERS[id]

  if (src) {
    return (
      <div className="entry-poster">
        <img src={src} alt={title} loading="lazy" />
      </div>
    )
  }

  return <div className="entry-poster-placeholder">📖</div>
}
