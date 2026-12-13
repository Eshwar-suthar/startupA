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
        const chipClass = `inline-flex h-10 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors duration-150 ${
          isActive
            ? 'border-roz-orange bg-roz-orange text-white shadow-sm'
            : 'border-slate-200 bg-white text-slate-700 shadow-sm hover:border-roz-orange hover:bg-orange-50 hover:text-roz-orange dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-roz-orange dark:hover:bg-slate-800'
        }`
        const interactive = `cursor-pointer rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-roz-orange focus-visible:ring-offset-2 ${
          isActive ? 'focus-visible:ring-offset-white dark:focus-visible:ring-offset-slate-950' : ''
        }`
        const content = (
          <span className={chipClass}>
            {cat?.icon ? (
              <span aria-hidden="true" className="text-base leading-none">
                {cat.icon}
              </span>
            ) : null}
            <span className="whitespace-nowrap">{name}</span>
          </span>
        )
        if (onSelect) {
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelect(name || id)}
              className={interactive}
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
            className={interactive}
            aria-current={isActive ? 'page' : undefined}
          >
            {content}
          </Link>
        )
      })}
    </div>
  )
}
