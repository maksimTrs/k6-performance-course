// A customer's visit to look around: open a category, then open one product
// from that page. The flow only decides the ORDER of steps; the services do the work.
import type { CatalogService } from '../services/CatalogService.ts';

export class BrowseFlow {
  constructor(private readonly catalog: CatalogService) {}

  // --- keep
  // pick chooses which product of the page to open (a number from the scenario,
  // so the flow itself has no randomness and is easy to test).
  run(category: string, page: number, pick: number): void {
    const products = this.catalog.list(category, page);
    const product = products[pick % products.length]!;
    this.catalog.get(product.id);
  }
}
