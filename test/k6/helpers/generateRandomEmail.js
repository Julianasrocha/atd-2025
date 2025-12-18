export function generateRandomEmail() {
  const suffix = `${__VU || '0'}-${__ITER || 0}-${Date.now()}`;
  return `perf+${suffix}@example.com`;
}
