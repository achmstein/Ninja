/** Close enough to tell one door from the next: the watch stops here */
const DOOR_ACCURACY_METERS = 25

/** How long the phone is given to find a close fix before the best one so far is sent */
const WATCH_MS = 12_000

type Fix = { latitude: number; longitude: number; accuracy: number }

/**
 * Where the phone is, as close as it gets within a few seconds. The first fix
 * a phone gives is often a Wi-Fi or cell guess hundreds of metres out, so the
 * position is watched and the closest fix kept, until one is door-close or
 * the time is up.
 */
export function locate(): Promise<Fix> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) return reject(new Error('unavailable'))
    let best: Fix | null = null
    const finish = () => {
      navigator.geolocation.clearWatch(watch)
      clearTimeout(timer)
      if (best) resolve(best)
      else reject(new Error('unavailable'))
    }
    const watch = navigator.geolocation.watchPosition(
      (position) => {
        const fix = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
        }
        if (!best || fix.accuracy < best.accuracy) best = fix
        if (fix.accuracy <= DOOR_ACCURACY_METERS) finish()
      },
      (error) => {
        if (error.code === error.PERMISSION_DENIED) {
          navigator.geolocation.clearWatch(watch)
          clearTimeout(timer)
          reject(new Error('denied'))
        }
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: WATCH_MS }
    )
    const timer = setTimeout(finish, WATCH_MS)
  })
}
