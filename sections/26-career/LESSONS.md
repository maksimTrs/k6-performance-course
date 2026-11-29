# Section 26: Career and wrap-up

Run commands assume `cd sections/26-career/final` and QuickPizza on `http://localhost:3333`.

| Ref | Title | Class | File | Run command | What the viewer sees |
|---|---|---|---|---|---|
| 26.1 | Interview questions and model answers | theory (reading) | `01_interview_questions.md` | none | 40 questions in 9 groups; the instructor answers 4-5 live using numbers from earlier sections |
| 26.2 | Resume lines from this course | theory (reading) | `02_resume_lines.md` | none | Lines with `<N>` placeholders mapped to course sections, the 4-step way to talk about one, a LinkedIn sample |
| 26.3 (new 27.3) | Quick reference: the k6 APIs and JavaScript you used | reading + demo | `03_quick_reference.md` (the twelve `03_js_for_k6/*.js` scripts stay as extra examples) | `k6 x docs`; `k6 x docs http get`; `k6 x docs search abortOnFail` | the one-page reference scrolled section by section; the docs command answering in the terminal |
| 26.4 (new 27.4) | Migrating from JMeter | code | `04_jmeter_to_k6.md` (table) + `04_jmeter_equivalent.js`, `04_sample_plan.jmx`, `data/users.csv` | `jmeter -n -t 04_sample_plan.jmx -l results.jtl` (JMeter 5.6.3 on the lane 3 box), then `k6 run 04_jmeter_equivalent.js` | the .jmx scrolled; JMeter's summary (about 190 samples, ~7.7/s, 0 errors); the mapping table; the k6 script; a 25 s run with 10 VUs, 5 checks and 3 thresholds green, ~20 requests/s |
| 26.5 | Where to go next; bonus lecture | theory | none | none | Slides only |

Counts: code 2, theory 3 (two of them with a reading file), install 0, demo 0.

Assignment: `assignments/brief.md`; solution `assignments/solution/translate_fragment.js`
(`k6 run translate_fragment.js`, 20 iterations, ~8 s) and `assignments/solution/answers_example.md`.

Recording notes:
- 26.3 is twelve short files; record it as two or three lectures (1-4 language basics, 5-8 data and control, 9-12 k6-specific) or the lecture runs long.
- `04_sample_plan.jmx` runs in JMeter 5.6.3 non-GUI mode (lane 3 box); the CSV users must exist first (run the k6 script once).
