/**
 * Abstract base class for all application services.
 *
 * All specific service implementations should extend this class to ensure
 * consistent behavior and reduce code duplication.
 *
 * @category none
 */
export abstract class BaseService {
  /**
   * Creates a new service instance.
   *
   * @param serviceName - The name of the service.
   */
  constructor(protected readonly serviceName: string) {}
}
