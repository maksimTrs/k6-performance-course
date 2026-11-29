# VS Code setup: k6 types, autocomplete, snippets

Sources: https://grafana.com/docs/k6/latest/set-up/configure-your-code-editor/ (fetched 2026-11-18),
https://code.visualstudio.com/docs/setup/linux. Extension id checked in the VS Code Marketplace on 2026-11-18:
`k6.k6` "k6 for Visual Studio Code" 0.6.0.

Support files in this folder: `02_k6.code-snippets` (four snippets), `03_tsconfig.json`.

## intro
k6 scripts are JavaScript, so any editor works. We use VS Code and teach it the k6 functions, so it completes names, shows the documentation when you hover, and underlines mistakes before you run anything.

## cmd: brew install --cask visual-studio-code
On macOS, Homebrew installs VS Code.
<!-- macOS. NOT RUN. Cask visual-studio-code 1.147.0 exists. -->

## cmd: winget install -e --id Microsoft.VisualStudioCode
On Windows, winget installs VS Code.
<!-- Windows. NOT RUN. Package id exists in winget-pkgs. -->

## cmd: sudo apt-get install -y wget gpg apt-transport-https
On Ubuntu, VS Code comes from Microsoft's own package repository; these three tools are needed to add it.
<!-- Linux. RUN in ubuntu:24.04, exit 0. -->

## cmd: wget -qO- https://packages.microsoft.com/keys/microsoft.asc | gpg --dearmor > /tmp/microsoft.gpg
Download Microsoft's signing key.
<!-- Linux. RUN, exit 0. -->

## cmd: sudo install -D -o root -g root -m 644 /tmp/microsoft.gpg /usr/share/keyrings/microsoft.gpg
Put the key where apt looks for keys.
<!-- Linux. RUN, exit 0. -->

## cmd: echo "deb [arch=amd64,arm64,armhf signed-by=/usr/share/keyrings/microsoft.gpg] https://packages.microsoft.com/repos/code stable main" | sudo tee /etc/apt/sources.list.d/vscode.list
Add the repository.
<!-- Linux. RUN, exit 0. -->

## cmd: sudo apt-get update
Refresh the package list.
<!-- Linux. RUN, exit 0. -->

## cmd: sudo apt-get install -y code
Install VS Code; the package is simply called code.
<!-- Linux. RUN, exit 0, 53 s. Shorter alternative on Ubuntu desktop: sudo snap install --classic code (NOT RUN, snap does not work inside a container). -->

## cmd: code --version
Check it starts.
<!-- RUN in the container as: code --version --no-sandbox --user-data-dir /tmp/vsc (root in a container needs those two flags; a normal desktop user does not). Output: 1.147.0 -->

## cmd: code --install-extension k6.k6
Install the k6 extension from the command line; it adds a command to run the open script with k6.
<!-- RUN in the container (with the two root flags). Output: Extension 'k6.k6' v0.6.0 was successfully installed. -->

## cmd: npm install --save-dev @types/k6
This is the important one: inside your project folder, install the k6 type definitions, and VS Code starts completing every k6 function.
<!-- RUN in the container, exit 0, @types/k6 2.3.1. Already done in the Node lesson (which now comes first); repeat it only in a project that does not have the types yet. -->

## cmd: mkdir -p .vscode && cp sections/03-installing/final/02_k6.code-snippets .vscode/k6.code-snippets
Copy the course snippets into the project; type k6script in a new file and press Tab to get a full script skeleton.
<!-- RUN on the box (file copy; JSON validated). The four prefixes: k6script, k6check, k6thresholds, k6stages. Snippets were not exercised in the VS Code UI by the build agent. -->

## outro
Open any lesson file, type `http.` and VS Code lists get, post, batch and the rest, with the documentation next to them. If the list does not appear, the types are not installed in the folder you opened: open the project root, not a single file.
