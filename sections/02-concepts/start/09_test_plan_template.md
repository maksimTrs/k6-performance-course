# Performance test plan: <system>, <date>, <owner>

One or two pages. Its job is to make people agree BEFORE the test.

## 1. Why now
The change or event that triggers the test, and the decision the result will support.

## 2. Scope
- Journeys in:
- Journeys out:
- Stubbed dependencies (third parties, anything that bills per request):

## 3. Environment
URL, size compared with production, data volume, how it is reset.

## 4. Workload
Per journey: share of traffic, request rate at the busiest hour, think time, where these numbers come from.

## 5. Tests
| Type | Load shape | Duration | Question it answers |
|---|---|---|---|
| smoke | | | does the script work? |
| load | | | |

## 6. Pass criteria
The thresholds, written exactly as they will be in the script.

## 7. Monitoring
Dashboards, and who watches them during the run.

## 8. Data
Accounts and test data: how they are created and removed.

## 9. Risks
Shared environment, third-party limits, cost, data that cannot be undone.

## 10. People
Who approved, who must be told, who can stop the test.

## 11. Schedule
Date, time window, order of the tests.

## 12. Report
Audience, format, date, and the decision it supports.
