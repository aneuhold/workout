import apiResponseHandlingOrder from './WorkoutAPIService/apiResponseHandlingOrder';

/**
 * Orchestrates app-startup hydration of every workout document map service
 * from its cached local-storage snapshot so the UI can paint last-known-good
 * data before any API response arrives, and the reverse: writing every
 * service's documents to that snapshot.
 */
export default class WorkoutHydrationService {
  /**
   * Populates every workout document map service from local storage. Safe
   * to call multiple times, since each service's `hydrate()` is a no-op when
   * nothing is cached. Returns true if every service found all it's data.
   */
  static async hydrateDocumentMaps(): Promise<boolean> {
    const cachedResults = await Promise.all(
      apiResponseHandlingOrder.map((service) => service.hydrate())
    );
    return cachedResults.every((cached) => cached);
  }

  /**
   * Writes every workout document map service's current documents to local
   * storage.
   */
  static persistDocumentMapsToLocalData(): void {
    apiResponseHandlingOrder.forEach((service) => {
      service.persistToLocalData();
    });
  }

  /**
   * Empties every workout document map service. Each map's `lastSyncDate` is
   * cleared with it, so the next initial data fetch gets every document.
   */
  static clearDocumentMaps(): void {
    apiResponseHandlingOrder.forEach((service) => {
      service.setMap({});
    });
  }
}
