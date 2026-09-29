import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search } from 'lucide-react'

export default function SearchBar({
  initialKeyword = '',
  onSubmit,
  placeholder = 'काम खोजें… जैसे मिस्त्री, सफाई, पेंटिंग',
  buttonLabel = 'खोजें',
}) {
  const [keyword, setKeyword] = useState(initialKeyword)
  const navigate = useNavigate()

  function handleSubmit(e) {
    e.preventDefault()
    if (onSubmit) {
      onSubmit(keyword)
    } else {
      const params = new URLSearchParams()
      if (keyword) params.set('search', keyword)
      navigate(`/jobs?${params.toString()}`)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex w-full gap-2">
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder={placeholder}
          className="input pl-10"
          aria-label="खोजें"
        />
      </div>
      <button type="submit" className="btn-primary shrink-0">
        {buttonLabel}
      </button>
    </form>
  )
}