export default function Badge({ children, className = 'bg-slate-100 text-slate-600' }) {
  return <span className={`badge ${className}`}>{children}</span>
}