export function roleRedirect(user) {
  return user?.role === 'admin' ? '/admin' : '/profile'
}
