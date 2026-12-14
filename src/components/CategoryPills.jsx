import { Link } from 'react-router-dom'

export default function CategoryPills({
  categories = [],
  active,
  basePath = '/jobs',
  onSelect,
}) {
  if (!categories.length) return null

  return (
    <div className="flex flex-wrap justify-center gap-2 sm:gap-2.5">
      {categories.map((cat) => {
        const name = cat?.name || cat?.title || ''
        const id = cat?._id || name
        const isActive = active === (name || id)
        const chipClass = `chip ${isActive ? 'chip-active' : ''}`
        const content = (
          <>
            {cat?.icon ? (
              <span aria-hidden="true" className="text-base leading-none">
                {cat.icon}
              </span>
            ) : null}
            <span className="whitespace-nowrap">{name}</span>
          </>
        )
        if (onSelect) {
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelect(name || id)}
              className={chipClass}
              aria-pressed={isActive}
            >
              {content}
            </button>
          )
        }
        return (
          <Link
            key={id}
            to={`${basePath}?category=${encodeURIComponent(name || '')}`}
            className={chipClass}
            aria-current={isActive ? 'page' : undefined}
          >
            {content}
          </Link>
        )
      })}
    </div>
  )
}
