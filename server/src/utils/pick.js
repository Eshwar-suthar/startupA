const pick = (obj, keys) => {
  const result = {};
  if (!obj) return result;
  for (const key of keys) {
    if (obj[key] !== undefined && obj[key] !== null) {
      result[key] = obj[key];
    }
  }
  return result;
};

export default pick;