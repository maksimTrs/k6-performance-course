# Jenkins for the k6 course: starts fully configured, no setup wizard, no clicking.
#
#   ./up.sh        (builds this image and starts Jenkins on http://localhost:8090)

# ---
# Two helper images, used only to copy one binary out of each.
# This is the cheapest way to get an exact k6 version and a Docker CLI into Jenkins.
FROM grafana/k6:2.4.0 AS k6
FROM docker:29-cli AS dockercli

# ---
# The official Jenkins LTS image on Java 21.
# Jenkins is a Java program; this image brings its own JDK, so the machine that
# runs Docker needs no Java at all.
FROM jenkins/jenkins:lts-jdk21

# ---
# Tools the jobs call: k6 for the simple jobs, the Docker client for the
# "k6 in a Docker agent" lesson. Only the CLIENT is installed. It talks to the
# Docker daemon of the host through the socket that compose mounts.
USER root
COPY --from=k6 /usr/bin/k6 /usr/local/bin/k6
COPY --from=dockercli /usr/local/bin/docker /usr/local/bin/docker
# The lessons check out the course repo from a folder mounted at /course.
# Git refuses folders owned by another user unless they are marked safe.
RUN git config --system --add safe.directory '*'
USER jenkins

# ---
# Install the plugins at BUILD time. A Jenkins that downloads plugins at start
# is slow, and it breaks the day the update site is unreachable.
COPY plugins.txt /usr/share/jenkins/ref/plugins.txt
RUN jenkins-plugin-cli --plugin-file /usr/share/jenkins/ref/plugins.txt

# ---
# Startup scripts (see init.groovy.d/): one of them relaxes the Content Security
# Policy so the k6 HTML report, which is one big JavaScript page, can render.
COPY init.groovy.d/ /usr/share/jenkins/ref/init.groovy.d/

# ---
# Skip the setup wizard and allow `git clone` from a local folder.
# CASC_JENKINS_CONFIG points the Configuration as Code plugin at our YAML.
ENV JAVA_OPTS="-Djenkins.install.runSetupWizard=false -Dhudson.plugins.git.GitSCM.ALLOW_LOCAL_CHECKOUT=true"
ENV CASC_JENKINS_CONFIG=/casc/jenkins.yaml
