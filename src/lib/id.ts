let counter = 0

/** Unique id for things created in the browser (replaced by database ids in phase C). */
export function newId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${(counter++).toString(36)}`
}
