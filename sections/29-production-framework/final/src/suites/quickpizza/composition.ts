// QuickPizza's assembly line. Same framework parts, different login:
// QuickPizza wants "Token" in front of the token, and a user name, not an email.
import { loadRunConfig } from '../../framework/config/load.ts';
import { requireSecret } from '../../framework/config/validation.ts';
import { K6HttpTransport } from '../../framework/k6/K6HttpTransport.ts';
import { metrics } from '../../framework/k6/metrics.ts';
import { AuthenticatedClient } from '../../framework/http/AuthenticatedClient.ts';
import { LoginTokenProvider } from '../../framework/auth/LoginTokenProvider.ts';
import { PizzaService } from './services/PizzaService.ts';
import { RateFlow, RecommendFlow } from './flows/PizzaFlows.ts';

// ---
// Settings for the app named "quickpizza", and its two secrets.
export const config = loadRunConfig('quickpizza');
const username = requireSecret(__ENV, 'QUICKPIZZA_USER');
const password = requireSecret(__ENV, 'QUICKPIZZA_PASSWORD');

// ---
// The same phone line and badge clip as SlowShop; only the login details differ.
const transport = new K6HttpTransport(config.timeoutMs, config.runId);
const login = new LoginTokenProvider(transport, {
  url: `${config.baseUrl}/api/users/token/login`,
  body: () => JSON.stringify({ username, password }),
  tokenField: 'token',
  scheme: 'Token',
}, (failed) => { metrics.authAttempts.add(1); metrics.authFailures.add(failed ? 1 : 0); });
const pizzas = new PizzaService(new AuthenticatedClient(transport, login), config.baseUrl);
export const recommendFlow = new RecommendFlow(pizzas);
export const rateFlow = new RateFlow(pizzas);
