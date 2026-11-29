# Java 21 and Python 3

Sources: Ubuntu 24.04 package archive; Homebrew cask `temurin@21` 21.0.13; winget
`EclipseAdoptium.Temurin.21.JDK`, `Python.Python.3.13`; https://adoptium.net/installation/.

## intro
Two more tools, each for one job later in the course. Java 21 runs SlowShop, the shop application with the planted performance bugs, and Jenkins. Python 3 runs the small scripts that analyse test results in the AI sections. k6 itself needs neither.

## cmd: brew install --cask temurin@21
On macOS, this installs the Eclipse Temurin build of Java 21.
<!-- macOS. NOT RUN. Cask temurin@21 21.0.13 exists. -->

## cmd: winget install -e --id EclipseAdoptium.Temurin.21.JDK
On Windows, the same Temurin build through winget.
<!-- Windows. NOT RUN. Package id exists. -->

## cmd: sudo apt-get install -y openjdk-21-jdk
On Ubuntu, Java 21 is in the standard repository.
<!-- Linux. RUN in ubuntu:24.04, exit 0. -->

## cmd: java -version && javac -version
Check the runtime and the compiler; both must say 21.
<!-- RUN. Output: openjdk version "21.0.13.0.3" 2026-10-24 / javac 21.0.13.0.3 -->

## cmd: brew install python
On macOS, Homebrew installs the current Python 3.
<!-- macOS. NOT RUN. -->

## cmd: winget install -e --id Python.Python.3.13
On Windows, install Python 3.13; in a new terminal the command is python, not python3.
<!-- Windows. NOT RUN. Package id exists. -->

## cmd: sudo apt-get install -y python3 python3-venv python3-pip
Ubuntu desktop already has Python 3; this adds the two pieces it leaves out, virtual environments and pip.
<!-- Linux. RUN, exit 0. -->

## cmd: python3 --version
Check it; any version from 3.10 up is fine for this course.
<!-- RUN. Output: Python 3.12.3 -->

## cmd: python3 -m venv .venv
Create a virtual environment in the project folder, so the packages we install later stay inside this project.
<!-- RUN in the container, exit 0. -->

## cmd: .venv/bin/pip --version
Check that pip inside the environment works.
<!-- RUN. Output: pip 24.0 ... (python 3.12). On Windows the path is .venv\Scripts\pip (NOT RUN). -->

## outro
Nothing to do with these two today. When we reach SlowShop and the analysis scripts, they are already there.
