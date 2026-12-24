/** The five jobs behind the five start lights. Each light comes on when its job is really finished. */
export const jobs = [
  { id: 'fonts', label: 'fonts.load()' },
  { id: 'portrait', label: 'portrait.decode()' },
  { id: 'three', label: "import('three')" },
  { id: 'car', label: 'buildCar()' },
  { id: 'circuit', label: 'buildCircuit()' },
] as const
export type Job = (typeof jobs)[number]['id']

const finished = new Set<Job>()
const listeners = new Set<() => void>()

export const boot = {
  done(...ids: Job[]) {
    ids.forEach(id => finished.add(id))
    listeners.forEach(f => f())
  },
  has: (id: Job) => finished.has(id),
  listen(f: () => void) {
    listeners.add(f)
    return () => { listeners.delete(f) }
  },
}
