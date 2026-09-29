import { Link } from 'react-router-dom'

export default function CategoryPills({
  categories = [],
  active,
  basePath = '/jobs',
  onSelect,
}) {
  if (!categories.length) return null

  return (
    <div className="flex flex-wrap justify-center gap-2">
      {categories.map((cat) => {
        const name = cat?.name || cat?.title || ''
        const id = cat?._id || name
        const isActive = active === (name || id)
        const content = (
          <span
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
              isActive
                ? 'border-roz-orange bg-roz-orange text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:border-roz-orange hover:text-roz-orange'
            }`}
          >
            {cat?.icon && <span aria-hidden="true">{cat.icon}</span>}
            {name}
          </span>
        )
        if (onSelect) {
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelect(name || id)}
              className="cursor-pointer"
            >
              {content}
            </button>
          )
        }
        return (
          <Link key={id} to={`${basePath}?category=${encodeURIComponent(name || '')}`}>
            {content}
          </Link>
        )
      })}
    </div>
  )
}