const LOCAL_HOSTS = new Set(['localhost', 'localhost.localdomain', '127.0.0.1', '::1', '0.0.0.0']);

export function assertRemoteMongoUri(value) {
  if (typeof value !== 'string' || !value.trim() || value.includes('<')) {
    throw new Error('MONGO_URI is missing or still contains a placeholder.');
  }

  const uri = value.trim();
  const match = uri.match(/^mongodb(?:\+srv)?:\/\/([^/?#]+)(?:[/?#]|$)/i);
  if (!match) {
    throw new Error('MONGO_URI must be a valid remote MongoDB connection URI.');
  }

  const authority = match[1];
  const hostList = authority.slice(authority.lastIndexOf('@') + 1);
  const hosts = hostList.split(',').map((entry) => {
    const trimmed = entry.trim();
    const bracketedHost = trimmed.match(/^\[([^\]]+)\](?::\d+)?$/);
    const host = bracketedHost?.[1] || trimmed.replace(/:\d+$/, '');
    return host.toLowerCase().replace(/\.$/, '');
  });

  if (
    hosts.length === 0 ||
    hosts.some(
      (host) =>
        !host ||
        LOCAL_HOSTS.has(host) ||
        /^127(?:\.\d{1,3}){0,3}$/.test(host) ||
        host.startsWith('::ffff:127.') ||
        host.endsWith('.localhost')
    )
  ) {
    throw new Error('Local MongoDB is disabled. Configure a remote MongoDB Atlas URI in MONGO_URI.');
  }

  return uri;
}
