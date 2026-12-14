export function formatPermission(slug: string) {
  const [module, action] = slug.split(":")
  const actionLabel = action
    ? action
        .replaceAll("_", " ")
        .replace(/\b\w/g, (char) => char.toUpperCase())
    : "Access"
  return `${module ? module.charAt(0).toUpperCase() + module.slice(1) : ""} — ${actionLabel}`
}
