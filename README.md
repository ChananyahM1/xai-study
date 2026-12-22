# Visual Recognition Study (XAI-HUM-01): setup guide

A browser experiment comparing how people recognise photos with 95% of the pixels hidden, where the visible 5% is chosen by DINO, Grad-CAM, U2-Net, XRAI, Guided Backprop, or at random (control). Every finished run is saved automatically to your Supabase database. A researcher dashboard (`results.html`) analyses the data.

## What's in this folder

| File | What it is |
|---|---|
| `index.html`, `app.js`, `style.css` | The study participants take |
| `config.js` | **The only file you normally edit:** study details, database, Prolific code, timing |
| `results.html`, `results.js` | Researcher dashboard (open it yourself; nothing is uploaded) |
| `common.js`, `stimuli.js` | Shared code and the list of images |
| `stim95/` | 225 images: 36 test photos × 6 methods, 4 attention checks, 2 practice, 3 for the instruction example |
| `lib/jszip.min.js` | Lets the dashboard read OSF ZIP downloads |
| `results-access.sql` | Lets the dashboard load answers by itself through a private link (run once in Supabase) |
| `supabase.sql` | Creates the database table (run once in Supabase) |
| `apps-script.gs` | Only if you switch to the Google Sheet option |

## 1. Fill in the study details (config.js)

Open `config.js` in any text editor and fill in `INSTITUTION`, `RESEARCHERS`, `CONTACT_EMAIL` and, once you have it, `ETHICS_REF`. They appear on the consent page and in the footer. Leave a field empty and the page shows a neutral alternative ("pending", "the researcher who shared this link").

Have your professor read the consent text in `index.html` (search for "Purpose of the study") and adjust it to your university's requirements.

## 2. Set up the database: Supabase (free, about 5 minutes)

1. Create a free account at **supabase.com** and click **New project**. Choose a name (e.g. "xai-study"), set a database password (save it somewhere), and pick the region closest to you, e.g. Frankfurt.
2. When the project is ready, open **SQL Editor → New query**, paste the whole of `supabase.sql`, and click **Run**. This creates:
   - a `trials` table with one row per answer, 45 columns
   - a rule that lets participants **add** rows but never read, change or delete them
   - a small counter, `next_group`, used by version 1 only
3. Open **Project Settings → API Keys** and copy the **Project URL** and the **Publishable key** (starts with `sb_publishable_`; older projects call it the `anon` key). Paste them into `SUPABASE_URL` and `SUPABASE_KEY` in `config.js`.

**Never put the secret key (`sb_secret_…` or `service_role`) in config.js.** The publishable key is meant to be public; the secret one is not.

On the free plan, Supabase pauses a project after about a week without activity. If that happens, open the project and click **Restore** before sharing the link again.

**Getting your data:** run `results-access.sql` once in the SQL Editor. It prints a private results link. Open that link and the dashboard loads all answers by itself, every time, in that browser. Anyone with the link can read the answers, so don't share it publicly; run the file again to replace it.

You can also export by hand: in Supabase, open **Table Editor → trials → Export → CSV**. Drop that file onto the dashboard (`results.html`). For quick checks, the SQL Editor works too, e.g. `select run_id, count(*) from trials group by run_id;`.

## 3. Put it online: GitHub Pages (free, about 5 minutes)

1. Create a free account at **github.com**. Click **New repository**, name it e.g. `perception-study`, make it **Public**, and create it.
2. Click **uploading an existing file** and drag in **everything in this folder** (including the `stim` and `lib` folders). Click **Commit changes**.
3. Go to **Settings → Pages**. Under "Build and deployment" choose **Deploy from a branch**, branch **main**, folder **/ (root)**, then **Save**.
4. After about a minute your study is live at `https://<your-username>.github.io/perception-study/`.

The repository is public, but it only contains the study, the ImageNet sample images and the publishable key, which can only add rows. Participants' data goes to your private Supabase database, never into the repository.

## 4. Test before sharing

1. Open `https://<you>.github.io/perception-study/?test` and complete the study. `?test` marks the run as a test, so the dashboard leaves it out by default.
2. In Supabase, open **Table Editor → trials**: 42 new rows should be there.
3. Export the table as CSV and drop it onto `https://<you>.github.io/perception-study/results.html`.

If saving ever fails (no internet, project paused), the participant is shown a backup code to send you. Paste it into the dashboard under **Paste backup codes**.

## 5. Share it

- **Friends and students:** send `https://<you>.github.io/perception-study/`
- **Prolific:**
  - Study URL: `https://<you>.github.io/perception-study/?PROLIFIC_PID={{%PROLIFIC_PID%}}&STUDY_ID={{%STUDY_ID%}}&SESSION_ID={{%SESSION_ID%}}`
  - Completion: choose "I'll redirect them using a URL", and copy the completion code into `PROLIFIC_COMPLETION_CODE` in `config.js`. Participants are sent back to Prolific automatically, only after their data has been saved.
  - Devices: allow desktop only.

## Design

- **Version 2.0** (December 2026). The dashboard leaves out runs from version 1, which used other photos and answers.
- **Conditions:** DINO, Grad-CAM, U2-Net, XRAI, Guided Backprop and **Random**, all with 95% of the pixels replaced by grey. The images are unchanged copies of the `p095` pilot stimuli.
- **Test photos:** 36, 6 in each of 6 categories: bird, boat, car, dog, insect, monkey / ape. The full list is in `stimuli.js`.
- **Assignment:** every person sees all 36 photos once, in random order. Within each category the 6 methods are shuffled over the 6 photos, separately for each person. So every photo is equally likely to appear under any method, and each person gets 6 photos per method, one from each category. With 40 participants, each photo × method pair gets about 7 answers and each method 240.
- **Answers:** one of the six categories. There is no "Can't tell".
- **Attention checks (unmasked):** keeshond, white stork, capuchin, monarch butterfly. **Practice:** minivan and speedboat at 80% hidden, with feedback. The instruction example (lorikeet) was masked by hand and is not in any trial.
- **Trial:** 500 ms fixation, 2 s photo, answer with keys 1–6 or a click, at any time after the photo appears. Images are shown at 448 px (2×) on most laptops, otherwise 336 px. The size is recorded.
- **Exclusions (dashboard, adjustable in config.js):** under 75% attention checks correct; over 20% of answers under 200 ms; 10 or more identical answers in a row; test runs.

## Comparing with the model

Run the model on each image in `stim95/<photo>/<condition>.png` and save a CSV with columns `photo_id, condition, model_correct` (1 if the model's top class falls in the photo's category), and optionally `model_confidence`. Drop it onto the dashboard. It then shows model vs human accuracy per condition, agreement per stimulus (Cohen's κ), and whether people and the model rank the methods the same way (Spearman ρ). The exported CSV includes the model columns.

## Other databases

Change `STORAGE` in `config.js`:
- **OSF via DataPipe:** `'datapipe'`. Create an experiment at pipe.jspsych.org linked to an OSF project, turn on data collection, and paste its ID into `DATAPIPE_ID`. The dashboard reads the ZIP you download from OSF.
- **Google Sheet:** `'sheets'`. Follow the steps at the top of `apps-script.gs` and paste the web-app URL into `SHEETS_URL`.
