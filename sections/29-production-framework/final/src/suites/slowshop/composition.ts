// The assembly line: builds the objects once, in the init stage, and plugs them
// together. This is the only file that knows which phone line, which login and
// which services this suite uses. Building them sends no request.
import { loadRunConfig } from '../../framework/config/load.ts';
import { requireSecret } from '../../framework/config/validation.ts';
import { K6HttpTransport } from '../../framework/k6/K6HttpTransport.ts';
import { metrics } from '../../framework/k6/metrics.ts';
import { AuthenticatedClient } from '../../framework/http/AuthenticatedClient.ts';
import { LoginTokenProvider } from '../../framework/auth/LoginTokenProvider.ts';
import { CatalogService } from './services/CatalogService.ts';
import { CartService } from './services/CartService.ts';
import { OrderService } from './services/OrderService.ts';
import { BrowseFlow } from './flows/BrowseFlow.ts';
import { CheckoutFlow } from './flows/CheckoutFlow.ts';

// ---
// Settings and the one secret. The password comes from the environment only.
export const config = loadRunConfig('slowshop');
const password = requireSecret(__ENV, 'SLOWSHOP_PASSWORD');

// ---
// The phone line, and the login for this VU. Which user logs in is decided later,
// per VU, by the scenario (it calls useAccount once the VU knows its number).
const transport = new K6HttpTransport(config.timeoutMs, config.runId);
let email = '';
export function useAccount(userEmail: string): void { email = userEmail; }
const login = new LoginTokenProvider(transport, {
  url: `${config.baseUrl}/api/auth/login`,
  body: () => JSON.stringify({ email, password }),
  tokenField: 'token',
  scheme: 'Bearer',
}, (failed) => { metrics.authAttempts.add(1); metrics.authFailures.add(failed ? 1 : 0); });

// ---
// Browsing needs no login: the catalog talks to the bare phone line.
// Buying goes through the badge clip.
const shopper = new AuthenticatedClient(transport, login);
export const browseFlow = new BrowseFlow(new CatalogService(transport, config.baseUrl));
export const checkoutFlow = new CheckoutFlow(new CartService(shopper, config.baseUrl), new OrderService(shopper, config.baseUrl));
