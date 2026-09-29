export function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '').trim())
}

export function isMobile(value) {
  return /^[6-9]\d{9}$/.test(String(value || '').trim())
}

export function isPassword(value) {
  return String(value || '').length >= 6
}

export function fieldError(type, value) {
  const v = String(value || '').trim()
  switch (type) {
    case 'name':
      return v.length < 2 ? 'नाम कम से कम 2 अक्षर का होना चाहिए।' : ''
    case 'email':
      return !isEmail(v) ? 'कृपया सही ईमेल पता दर्ज करें।' : ''
    case 'mobile':
      return !isMobile(v) ? 'कृपया 10 अंकों का सही मोबाइल नंबर दर्ज करें।' : ''
    case 'password':
      return !isPassword(v) ? 'पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।' : ''
    case 'required':
      return v.length === 0 ? 'यह फ़ील्ड आवश्यक है।' : ''
    default:
      return ''
  }
}