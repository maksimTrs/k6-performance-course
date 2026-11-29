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


// ---
// The same phone line and badge clip as SlowShop; only the login details differ.
