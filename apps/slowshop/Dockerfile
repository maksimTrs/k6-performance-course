# One Dockerfile, two images: `--target app` (SlowShop) and `--target supplier` (the downstream stub).

# ---- build ----
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /src
COPY pom.xml .
RUN --mount=type=cache,target=/root/.m2 mvn -q -B dependency:go-offline
COPY src ./src
RUN --mount=type=cache,target=/root/.m2 mvn -q -B package -DskipTests
COPY supplier/SupplierStub.java /supplier/SupplierStub.java
RUN mkdir /supplier/classes && javac -d /supplier/classes /supplier/SupplierStub.java

# ---- agents: downloaded once, shared by both images ----
FROM eclipse-temurin:21-jre AS base
ARG OTEL_AGENT_VERSION=2.33.1
ARG PYROSCOPE_AGENT_VERSION=2.9.2
ADD https://github.com/open-telemetry/opentelemetry-java-instrumentation/releases/download/v${OTEL_AGENT_VERSION}/opentelemetry-javaagent.jar /opt/agents/opentelemetry-javaagent.jar
ADD https://github.com/grafana/pyroscope-java/releases/download/v${PYROSCOPE_AGENT_VERSION}/pyroscope.jar /opt/agents/pyroscope.jar
RUN chmod 644 /opt/agents/*.jar
COPY docker/entrypoint.sh /entrypoint.sh
ENTRYPOINT ["/entrypoint.sh"]

# ---- supplier stub ----
FROM base AS supplier
COPY --from=build /supplier/classes /app/classes
EXPOSE 8082
CMD ["-cp", "/app/classes", "SupplierStub"]

# ---- SlowShop ----
FROM base AS app
COPY --from=build /src/target/slowshop.jar /app/slowshop.jar
EXPOSE 8081
CMD ["-jar", "/app/slowshop.jar"]
