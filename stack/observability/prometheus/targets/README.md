# Extra SlowShop instances to scrape

Prometheus reads every `slowshop-*.json` file in this folder (no restart needed) and scrapes
`/actuator/prometheus` on the targets listed. The course needs none: SlowShop on port 8081 is already
in `prometheus.yaml`. Use this when you run a second copy, for example on another port:

```json
[{ "targets": ["host.docker.internal:18081"], "labels": { "instance": "slowshop-2", "service_name": "slowshop" } }]
```

The "SlowShop service" dashboard has an **Instance** variable that picks which copy the JVM, pool and
Tomcat panels show.
