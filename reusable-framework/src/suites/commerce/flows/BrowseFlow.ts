import type { CatalogService } from '../services/CatalogService.ts';
export class BrowseFlow {
  constructor(private readonly catalog: CatalogService) {}
  run(term: string): void { this.catalog.search(term); }
}
