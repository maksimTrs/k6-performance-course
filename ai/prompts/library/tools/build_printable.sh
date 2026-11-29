#!/usr/bin/env bash
# Builds the printable copy of the prompt library for the Udemy resources:
#   course-materials/prompt-library/k6-ai-prompt-library.md   (one file, all chapters)
#   course-materials/prompt-library/k6-ai-prompt-library.pdf  (pandoc -> HTML, Chrome headless -> PDF)
# Run from anywhere:  bash ai/prompts/library/tools/build_printable.sh
set -euo pipefail
LIB="$(cd "$(dirname "$0")/.." && pwd)"
OUT="${OUT:-$(cd "$LIB/../../../../.." && pwd)/course-materials/prompt-library}"
mkdir -p "$OUT"
MD="$OUT/k6-ai-prompt-library.md"; HTML="$OUT/.k6-ai-prompt-library.html"; PDF="$OUT/k6-ai-prompt-library.pdf"
{
  echo "---"; echo "title: \"The AI prompt library for k6 performance testing\""
  echo "subtitle: \"Bonus section of the k6 Performance Testing Masterclass. 81 prompts for k6 v2.4.\""; echo "---"; echo
  sed -e '1d' -e 's#\](\(0[0-9]_[a-z_]*\.md\))#](\#\1)#g' "$LIB/README.md" | sed '/^Printable copy:/d'
  for f in "$LIB"/0[0-9]_*.md; do echo; echo '<div class="pb"></div>'; echo; cat "$f"; done
} > "$MD"
pandoc "$MD" -f markdown -t html5 -s --toc --toc-depth=2 --metadata lang=en -o "$HTML" --css /dev/null \
  -V header-includes='<style>
body{font-family:-apple-system,"Segoe UI",Helvetica,Arial,sans-serif;font-size:10.5pt;line-height:1.45;max-width:none;margin:0 1.2cm;color:#1b1f24}
h1{font-size:19pt;border-bottom:2px solid #7c3aed;padding-bottom:4px;margin-top:0}
h2{font-size:14pt;color:#4c1d95} h3{font-size:12pt;color:#0f766e;margin-top:1.3em;page-break-after:avoid}
pre{background:#f6f8fa;border:1px solid #d0d7de;border-left:4px solid #7c3aed;padding:8px 10px;white-space:pre-wrap;word-break:break-word;font-size:8.6pt;page-break-inside:avoid}
code{font-family:"JetBrains Mono",Menlo,Consolas,monospace;font-size:9pt;background:#f2f2f2;padding:0 2px}
pre code{background:none} table{border-collapse:collapse;font-size:9pt} td,th{border:1px solid #d0d7de;padding:3px 6px}
.pb{page-break-before:always} nav#TOC{font-size:9.5pt} header .subtitle{color:#555}
</style>'
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
"$CHROME" --headless=new --disable-gpu --no-pdf-header-footer --print-to-pdf="$PDF" "file://$HTML" 2>/dev/null
rm -f "$HTML"
ls -la "$MD" "$PDF"
