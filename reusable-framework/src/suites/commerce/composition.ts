import { config } from '../../framework/config/load.ts';
import { K6HttpTransport } from '../../framework/adapters/k6/K6HttpTransport.ts';
import { OAuthClientCredentials } from '../../framework/core/auth/OAuthClientCredentials.ts';
import { NoAuthProvider, StaticTokenProvider } from '../../framework/core/auth/TokenProvider.ts';
import { AuthenticatedClient } from '../../framework/core/http/AuthenticatedClient.ts';
import { metrics } from '../../framework/adapters/k6/metrics.ts';
import { OrderService } from './services/OrderService.ts';
import { CatalogService } from './services/CatalogService.ts';
import { CheckoutFlow } from './flows/CheckoutFlow.ts';
import { BrowseFlow } from './flows/BrowseFlow.ts';
// Composition root runs in init. Constructors perform no network requests.
const transport = new K6HttpTransport(config.timeoutMs,config.runId);
const auth = config.authMode === 'oauth2'
  ? new OAuthClientCredentials(transport,config,failed => { metrics.authAttempts.add(1); metrics.authFailures.add(failed ? 1 : 0); })
  : config.authMode === 'static' ? new StaticTokenProvider(config.staticToken) : new NoAuthProvider();
const client = new AuthenticatedClient(transport,auth);
export const checkoutFlow = new CheckoutFlow(new OrderService(client,config.baseUrl));
export const browseFlow = new BrowseFlow(new CatalogService(client,config.baseUrl));
