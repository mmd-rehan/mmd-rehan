import { startBooking } from './booking'
import { startContact } from './contact'
import { startFleet } from './fleet'
import { startKitchen } from './kitchen'
import { startPort } from './port'
import { startPrescription } from './prescription'

/** Each demo stands alone: if one fails, the rest of the page still works. */
export function startHome() {
  for (const start of [startFleet, startBooking, startPrescription, startKitchen, startPort, startContact]) {
    try { start() } catch (err) { console.error(err) }
  }
}
