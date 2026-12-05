CMU AI Life Copilot: Build Guide and Priorities
5 Dec 2026 · @Jaane
Summary
Build one AI copilot that knows a CMU student's whole life (classes, recruiting, health, money, friends and research goals) and rebalances their week across all of it, then connects them to the right people on campus. Everything else in this guide serves that one sentence.
One-liner: A personal agent that learns how you live and work, keeps you on track across academics, health, social life, finance and recruiting, and finds you the labs, TA roles and classmates that fit you.
The hook (the moment judges remember): one brain that trades off across domains. Example: "Your 15-213 lab and a Jane Street OA both land Thursday. I moved leg day to Friday, booked your 9pm Gates block with two people from your section, planned a cheap Thai meal prep, and found a PhD student in a systems lab whose recent paper matches your interests."
How it maps to the judging criteria
Criterion
What earns it
Where it shows in the demo
01 "I've never seen something like this"
Cross-domain rebalancing plus research matching from a live faculty database
The week rebuilds itself after a screenshot upload; three labs appear with a drafted email
02 "I want to try this"
Personalization that feels like it knows you, and zero-effort input (screenshots, Canvas sync)
Onboarding chat in under 2 minutes, then the plan uses your own habits
03 "I can see why this matters"
Overload, burnout and isolation are real at CMU; research and TA access is opaque
Units-to-hours warning, burnout nudge, study group that actually meets
Scope rule for the weekend: build the foundation, the rebalancer, research matching and the screenshot tracker for real. Mock the rest with seeded data so the demo still shows the whole vision.
Priority ranking
Build in this order: three foundation pieces first, then the rebalancer, then research matching. Those six components carry the demo. Rank comes from dependencies first; within a tier, importance and novelty (each scored 1 to 5) break the tie.
The exact dependencies for each component are in the "Depends on" column below.
Rank
Component
Tier
Depends on
Importance
Novelty
Weekend scope
1
Auth, consent and integrations hub
0 Foundation
nothing
5
1
Build
2
Life graph (unified data model)
0 Foundation
1
5
2
Build
3
Personalization profile
0 Foundation
1, 2
5
4
Build
4
Scheduler and cross-domain rebalancer
1 Core engine
2, 3
5
5
Build (the hook)
5
Academics planner
1 Core engine
1, 2, 4
5
3
Build
6
Opportunities data pipeline
2 Wedge
2
4
3
Build small (seed 20 to 40 faculty)
7
Research matcher and outreach
2 Wedge
3, 6
5
5
Build
8
TA marketplace
2 Wedge
4, 6
4
5
Build thin, seeded data
9
Internship tracker
2 Wedge
1, 2, 4
4
2
Build (screenshot path)
10
Cohorts and study matching
3 Community
2, 3
4
4
Mock with fake classmates
11
Registration coordination
3 Community
10
3
4
Mock
12
Recruiting circles and shared progress
3 Community
9, 10
3
3
Mock
13
Wellbeing radar and weekly reflection
4 Life
2, 3, 4
4
3
Mock one nudge
14
Health: gym and meals
4 Life
3, 4
3
2
Seeded blocks only
15
Touch grass: events and hangouts
4 Life
4, 10
3
3
Seeded events
16
Course and professor insight
4 Life
6
2
2
Later
17
Finance
4 Life
2
2
1
Later
Why this order
• Ranks 1 to 3 have low novelty, but nothing works without them. Keep them as thin as possible.
• Rank 4 is the most important and most novel piece. Every other module either feeds it events or receives blocks from it.
• Ranks 6 to 8 are the strongest "never seen this" story and can be built mostly offline, which makes them safe for a weekend.
• Community is high in novelty but needs many users to be real. Show it with seeded classmates and save the real build for after.
• Health, finance and course insight are well served by existing apps. They matter as inputs to the rebalancer, not as standalone features.
Architecture
The system has two data stores: a private life graph per student, and one shared opportunities database. A single Claude layer reads both and proposes changes that the student approves.
Personal data flows down the left side and refreshes every 15 minutes. Public data flows down the right side on a weekly schedule. Every accept, skip or drag in the app is logged back into the life graph as a signal, which the profile learner uses to improve the next plan.
Request flow for a rebalance
1.  A trigger arrives: a new Canvas deadline, an uploaded screenshot, a skipped block or a chat message.
2.  The sync job writes it into the life graph as a task or event.
3.  The greedy placer builds a feasible week from hard constraints.
4.  The Opus 5.5 agent reviews it against the profile and goals, calls tools (move, add, drop, find partners, meal plan), and writes a reason per change.
5.  A validator re-checks hard constraints.
6.  The app shows the diff; the student accepts all or some, and approved blocks sync to their Copilot calendar.
Tech stack
Use one TypeScript app on Next.js plus Supabase, with Claude for every language and reasoning job. A team of 3 to 4 can ship it in a weekend because auth, database, storage, vectors and cron all live in one service.
Layer
Choice
Why
Web app
Next.js (App Router), TypeScript, Tailwind, shadcn/ui
Fast to build, one repo for UI and API routes
Calendar UI
FullCalendar (week view)
Drag and drop, shows the rebalance diff clearly
Auth
Supabase Auth with Google OAuth (CMU Google accounts)
Andrew ID verification comes free through the @andrew.cmu.edu domain
Database
Supabase Postgres with pgvector and row-level security
Life graph, opportunities DB and embeddings in one place
File storage
Supabase Storage
Screenshots and uploaded documents
Scheduled jobs
Supabase cron or a GitHub Actions schedule
Daily and weekly refresh of the opportunities DB
Scrapers
Python with httpx, BeautifulSoup and Playwright for JS pages
Faculty, lab and TA pages
Paper data
Semantic Scholar API, OpenAlex API, arXiv API
Free, structured, no scraping of Google Scholar needed
Embeddings
Voyage AI (Anthropic's recommended embedding provider)
Profile-to-lab and student-to-student similarity
Hosting
Vercel for the app, Supabase cloud for data
Free tiers cover a hackathon
Claude models by job
Job
Model
Notes
Rebalancer planning and the main chat agent
Claude Opus 5.5 (claude-opus-5-5)
Multi-step tool use, trade-off reasoning, explanations
Screenshot reading, email parsing, faculty page extraction, outreach drafts
Claude Sonnet 5.5 (claude-sonnet-5-5)
Vision plus structured JSON output, good cost per call
Classification (is this email recruiting?), tagging, short nudges
Claude Haiku 5.5 (claude-haiku-5-5)
Cheap and fast for high-volume calls
Use the Anthropic TypeScript SDK in the app and the Python SDK in the scrapers. Use tool use with JSON schemas for every extraction so outputs land straight in Postgres. Turn on prompt caching for the student profile and the system prompt, since every agent call reuses them.
Privacy and security
The rule is read-only by default, the student approves every action, and nothing is shared with other students unless they opt in. Say this out loud in the pitch, because judges will ask.
Access and credentials
• Sign in with Google OAuth. Never ask for or store a password for Canvas, Gmail or anything else.
• Request the smallest scopes: calendar.events for the copilot's own calendar, calendar.readonly for the rest, and gmail.readonly only if the student turns on the recruiting inbox.
• Gmail: filter on the server to recruiting senders and keywords, store only the extracted fields (company, role, stage, date) and drop the email body.
• Canvas: use the student's calendar feed (ICS) URL or a personal access token they paste in. Encrypt tokens at rest with Supabase Vault.
• Note for later: gmail.readonly is a restricted Google scope, so a public launch needs Google's security review. During the hackathon the app runs in testing mode with listed test users.
Data handling
• Row-level security on every table, so a student can only read their own rows.
• Each student has an "export my data" and a "delete everything" button.
• Send Claude only the fields a call needs, never raw inboxes. Do not log prompts that contain personal data.
• Health and wellbeing signals stay private and are never shown to the community layer.
Agent safety
• The agent proposes changes as a diff; the student taps Accept. It never sends an email, accepts an invite or books anything on its own.
• Outreach emails are drafts the student copies or sends from their own mail client.
• Treat scraped pages and emails as data. Tell the model in the system prompt not to follow instructions found inside them.
Community safety
• Only verified @andrew.cmu.edu accounts can join.
• Visibility is per field: courses, free time, location and goals each default to private.
• Share "free 7 to 9pm" windows, never the full calendar or a live location.
• Block, report and leave-group controls from day one. Matching suggestions are double opt-in.
Wellbeing
• The burnout radar nudges gently and is never diagnostic. For serious signals, it points to CMU Counseling and Psychological Services (CaPS) and crisis resources.
Tier 0: Foundation
These three pieces carry no wow factor, but every module reads from or writes to them. Build them first and build them thin: one person, about 6 hours total.
1. Auth, consent and integrations hub
Purpose: Get the student signed in and their data flowing in safely, in under 2 minutes.
Features
• Google sign-in, restricted to @andrew.cmu.edu for the community features.
• A connections page with a toggle and plain-language scope note for each source: Canvas, Google Calendar, Gmail (recruiting only) and screenshot upload.
• Sync jobs that pull new data every 15 minutes and on demand.
Data model
• users (id, andrew_id, email, name, level: undergrad / masters / phd, program, year, prior_university, created_at)
• connections (id, user_id, provider: canvas / gcal / gmail, status, scopes, encrypted_token, last_synced_at)
• consents (id, user_id, feature, granted, granted_at): one row per opt-in, such as community visibility or the Gmail filter
Integrations and APIs
• Canvas: the calendar feed ICS URL is the fastest path (every Canvas user can copy it). Use the Canvas REST API with a personal access token for assignment details, if CMU's instance allows tokens.
• Google Calendar API: read events; write only to a separate "Copilot" calendar the app creates.
• Gmail API: gmail.readonly with a server-side query such as from:(greenhouse.io OR lever.co OR hackerrank.com OR codesignal.com) OR subject:(interview OR assessment OR application).
• Screenshot upload: Supabase Storage, then Claude Sonnet 5.5 vision.
AI design: None here beyond Haiku 5.5 deciding whether an email is recruiting before Sonnet extracts fields.
Build steps
1.  Scaffold Next.js and Supabase, and turn on Google auth.
2.  Create the three tables with row-level security.
3.  Add the Canvas ICS importer (parse with node-ical) and the Google Calendar reader.
4.  Add the upload endpoint for screenshots.
5.  Add Gmail last; if OAuth verification causes trouble, demo with forwarded emails or screenshots.
MVP vs later: MVP has Google, Canvas ICS, Calendar and screenshots. Later adds Gmail at scale, Outlook, Handshake export import, and bank data through Plaid.
Novelty: 1/5. Table stakes, so spend no extra time here.
2. Life graph (unified data model)
Purpose: One schema that holds every commitment, goal and habit, whatever its source, so the rebalancer can reason across domains.
Features
• Every item becomes either a task (needs time, has a deadline) or an event (fixed time).
• Every item carries a domain tag: academics, recruiting, health, social, finance, research, wellbeing.
• A goals tree links semester goals to monthly goals to weekly goals to tasks.
Data model
• events (id, user_id, source, external_id, title, domain, start, end, location, is_fixed, flexibility: fixed / movable / optional)
• tasks (id, user_id, source, title, domain, due_at, est_minutes, remaining_minutes, priority 1-5, energy: deep / light, preferred_place, status, goal_id)
• blocks (id, user_id, task_id, start, end, place, partners, state: proposed / accepted / done / skipped)
• goals (id, user_id, horizon: semester / month / week, title, domain, metric, target, progress, parent_id)
• signals (id, user_id, kind: submit_time / skipped_block / moved_block / sleep / workout / mood, value, at): the raw behavior log the profile learns from
Integrations: Every sync job from component 1 writes into these tables through one upsertFromSource() function.
AI design: Sonnet 5.5 normalizes messy inputs (a Canvas assignment, an OA email) into a task with an effort estimate. Prompt it with the course's units and the student's past accuracy on similar tasks.
Build steps
1.  Write the tables and the upsert function.
2.  Map Canvas assignments to tasks with a default estimate (units x 1 hour per week, split across that week's assignments).
3.  Map calendar events to events with flexibility = fixed.
4.  Log every accept, skip and drag in signals.
MVP vs later: MVP has tasks, events, blocks and goals. Later adds a proper graph of people and places linked to events.
Novelty: 2/5. The cross-domain tagging is what makes rank 4 possible.
3. Personalization profile
Purpose: Know how this student actually lives, so every plan fits them instead of a generic template.
Features
• A 2-minute onboarding chat that asks about wake time, sleep time, energy peaks, favorite work spots (Gates, Hunt, Sorrells, home), work style (Pomodoro or long deep blocks), solo or with people, gym days and times, meal times, cuisine, diet, weekly food budget, social battery, and interests and career goals.
• Learned patterns: actual submission times from Canvas, which blocks get skipped or moved, and when workouts actually happen.
• A one-tap feedback loop after each block: "Good slot?" with thumbs up or down.
• A readable "How I see you" card the student can edit, so the model is never a black box.
Data model
• profiles (user_id, wake_time, sleep_time, chronotype, peak_windows jsonb, work_style, preferred_places jsonb, study_with: solo / friends / either, gym_pattern jsonb, meal_times jsonb, cuisines text[], diet, food_budget_week, social_battery 1-5, interests text[], skills text[], career_goals text, research_interests text, embedding vector)
• profile_facts (id, user_id, key, value, source: stated / learned, confidence, updated_at): every fact traceable to where it came from
AI design
• Onboarding: a Sonnet 5.5 chat with a tool save_profile_fact(key, value, confidence). It asks one question at a time and stops at about 8 questions.
• Learning: a nightly job sends the week's signals to Sonnet 5.5, which proposes profile updates such as "you actually start deep work at 10pm, not 8pm". Updates above a confidence threshold apply automatically, and the rest are shown as suggestions.
• Embed interests, skills and goals for matching in ranks 7, 8 and 10.
Build steps
1.  Build the onboarding chat with the save tool.
2.  Render the "How I see you" card from profile_facts.
3.  Write the nightly learner (for the demo, run it on a button press over seeded signals).
MVP vs later: MVP has onboarding and the editable card, with one learned insight shown from seeded data. Later adds continuous learning and sleep data from a wearable.
Novelty: 4/5. Planners ask for preferences; few learn them and show their reasoning. This is what makes the demo feel personal.
Tier 1: Core engine
The rebalancer is the product. Put your strongest engineer on it from hour 2 and protect it from scope creep.
4. Scheduler and cross-domain rebalancer
Purpose: Turn every task, event, habit and goal into a realistic week, and when something changes, rebuild the week across all domains with a short explanation.
Features
• Weekly plan generation: fills free time with task blocks at the student's peak hours and preferred places, around fixed events, gym, meals and sleep.
• Overload detection: if required hours exceed available hours, say so early and propose what to drop, defer or ask an extension for.
• Triggers for a rebalance: a new deadline (Canvas or a screenshot), an OA or interview invite, a skipped block, a sick day, or the student saying "I'm wiped today".
• Every rebalance shows a diff (moved, added, dropped), one line of reasoning per change, and Accept all / Accept some / Undo.
• Cross-domain moves: shift a workout, swap a meal-prep plan for something quicker, push a social plan, or pull in study partners.
Data model
• Reads events, tasks, goals, profiles.
• Writes blocks with state = proposed.
• rebalances (id, user_id, trigger, input_snapshot jsonb, diff jsonb, explanation text, accepted bool, created_at): powers the demo replay and later learning.
• rules (id, user_id, kind: hard / soft, text, weight): such as "never schedule before 9am" or "gym at least 3 times a week".
AI and agent design: solver for the math, Claude for the judgment
1.  A deterministic placer (TypeScript, greedy by deadline and priority) builds a feasible week from hard constraints: fixed events, sleep, deadlines and max deep-work hours per day.
2.  Claude Opus 5.5 runs as the planner agent with these tools: get_week(), get_profile(), get_tasks(domain?), move_block(id, start, end, reason), add_block(task_id, start, end, place, reason), drop_or_defer(id, reason), find_partners(course, window) and suggest_meal_plan(week_constraints).
3.  Opus reviews the placer's draft against the soft preferences and the goals tree, makes trade-offs across domains, and writes one human sentence per change.
4.  Validation re-checks hard constraints after the agent finishes, so the model can never produce an impossible plan.
5.  Keep the profile and rules in a cached system prompt so repeated rebalances are fast and cheap.
Build steps
1.  Write the greedy placer and render its output in FullCalendar.
2.  Add the Opus agent loop with the tools above (start with move, add and drop).
3.  Build the diff view with per-change reasons and Accept.
4.  Wire the triggers: new task inserted leads to a rebalance.
5.  Pre-script the demo week so the clash (deadline plus OA on the same day) is guaranteed to happen.
MVP vs later: MVP rebalances one week on a trigger with a diff and explanations. Later adds a CP-SAT solver (Google OR-Tools) for harder constraints, multi-week horizons, learning from accept and reject history, and syncing approved blocks to Google Calendar.
Novelty: 5/5. Motion and Reclaim schedule tasks, but they don't trade gym, food, friends and recruiting against coursework with reasons. This is the "never seen this" moment.
5. Academics planner
Purpose: Make coursework visible and doable: break assignments into steps, set goals, and warn before the semester becomes impossible.
Features
• Assignment breakdown: a Canvas assignment becomes 3 to 6 sub-tasks with time estimates, such as "read the writeup", "draft", "debug" and "office hours check".
• Units-to-hours reality check: CMU units roughly equal expected weekly hours. Sum the units of the planned courses plus recruiting, TA and research load, compare with the student's real free hours, and warn before add/drop closes.
• Office hours slotting: pull OH times from course pages or let the student paste them, and place a visit before the deadline, not the night before.
• Goals: semester, monthly and weekly goals with progress bars fed by completed blocks.
• Weekly reflection hook (shared with rank 13): "What slipped? What's next week's one big thing?"
Data model
• courses (id, user_id, code e.g. 15-213, title, units, section, meeting_times jsonb, oh_times jsonb, canvas_course_id)
• Assignments live in tasks with domain = academics and a course_id.
• subtasks (id, task_id, title, est_minutes, order, done)
Integrations: Canvas ICS or API for assignments and due dates. The CMU Schedule of Classes for meeting times (seed by hand for the demo). Course websites for OH times.
AI design
• Sonnet 5.5 breaks an assignment into sub-tasks, using the description, the course's units and the student's past pace.
• Sonnet 5.5 extracts OH times from a pasted course page into JSON.
• Load check is plain math; Haiku 5.5 writes the warning message.
Build steps
1.  Import courses and assignments from Canvas.
2.  Add the breakdown button on each assignment.
3.  Build the units-to-hours meter on the dashboard.
4.  Add goals and progress bars.
MVP vs later: MVP has Canvas import, breakdown, the load meter and simple goals. Later adds grade tracking, OH crowd levels and syllabus parsing for the whole semester.
Novelty: 3/5. Breakdown exists elsewhere; the units-to-hours warning tied to real free time is CMU-specific and very relatable.
Tier 2: Opportunities and recruiting (the wedge)
Research matching and the TA marketplace are the most likely reason a student downloads this, and they run on a central database refreshed on a schedule, not on live web agents per query. That makes them fast, cheap and safe to demo offline.
6. Opportunities data pipeline
Purpose: Keep one shared database of CMU faculty, PhD students, labs, papers, TA openings and courses, refreshed daily or weekly.
Features
• Scheduled crawl of department people pages, lab pages and TA postings.
• Paper enrichment from Semantic Scholar, OpenAlex and arXiv (last 24 months).
• LLM extraction into a fixed schema, with a confidence score and the source URL kept for every field.
• Change detection: only re-extract pages whose content hash changed.
• A "looking for students" signal from phrases on lab pages ("we are recruiting undergrads", "prospective students") and from posted openings.
Data model
• people (id, name, role: faculty / phd / postdoc, department, lab_id, homepage, email_public, scholar_ids jsonb, alma_maters text[], interests text[], embedding vector, last_verified_at)
• labs (id, name, department, url, pi_id, summary, recruiting_levels text[]: undergrad / masters / phd, recruiting_signal_text, paid_or_credit, source_url, last_verified_at)
• papers (id, title, abstract, year, venue, url, embedding vector)
• authorships (person_id, paper_id, position)
• ta_openings (id, course_code, term, instructor_id, source: handshake / dept / manual, hours_per_week, duties text[], attendance_required bool, meeting_times jsonb, pay, prereqs text, apply_url, notes, last_verified_at)
• ta_reviews (id, opening_or_course, author_user_id, text, created_at): crowdsourced notes from former TAs
• crawl_runs (id, source, started_at, pages, changed, errors)
Integrations and APIs
• Semantic Scholar Graph API and OpenAlex for authors and papers (free, structured, no Google Scholar scraping).
• arXiv API for preprints.
• Department and lab websites (respect robots.txt and rate limits).
• Handshake has no open API for this: start with manual entry and department TA pages, and let students paste listings.
AI design
• Sonnet 5.5 with a JSON tool schema extracts structured rows from each page. The prompt says to copy only what is on the page and leave a field null when unsure.
• Embed paper abstracts and lab summaries with Voyage for matching.
• Haiku 5.5 classifies recruiting signals.
Build steps
1.  Hand-pick 20 to 40 SCS faculty across 4 to 5 areas (ML, systems, HCI, robotics, security).
2.  Fetch their papers from Semantic Scholar or OpenAlex and store them.
3.  Run Sonnet extraction on their lab pages and store rows with source URLs.
4.  Seed 10 TA openings by hand with full detail.
5.  Add a cron job definition so you can show the refresh, even if it only runs once this weekend.
MVP vs later: MVP is a seeded SCS slice and one refresh script. Later covers all colleges, adds a "report incorrect info" button and faculty-claimed profiles, and adds daily diffs.
Novelty: 3/5. The pipeline is plumbing, but it is what makes ranks 7, 8 and 16 possible without per-query agents.
7. Research matcher and outreach
Purpose: Show each student the labs and people that fit them, whether they take students at their level, how to get a warm intro, and a ready-to-edit email.
Features
• Ranked matches from the student's profile (interests, courses, skills, goals, level) against labs, people and recent papers.
• For each match: why it fits (one or two sentences that cite a specific paper), whether it takes students at your level, paid / credit / volunteer, and the best person to contact (often a PhD student, not the PI).
• Warm-connection finder: people who share the student's previous university, a shared co-author, a past TA of theirs, or a classmate already in the lab (opt-in).
• Outreach draft: a short email that cites a real recent paper and the student's relevant experience. The student edits and sends it themselves.
• A tracker for research outreach (sent, replied, meeting), reusing the internship tracker's pipeline view.
Data model
• Reads people, labs, papers, profiles.
• matches (id, user_id, target_type: lab / person, target_id, score, reasons jsonb, level_fit, warm_paths jsonb, created_at)
• outreach (id, user_id, target_person_id, draft, status: draft / sent / replied / meeting, sent_at)
AI and agent design
1.  Retrieval: cosine similarity between the profile embedding and paper and lab embeddings returns the top 30 candidates.
2.  Filter by level fit and recruiting signal.
3.  Rerank and explain: Sonnet 5.5 picks the top 5 and writes reasons that must quote a paper title from the candidate's rows (no invented papers).
4.  Warm paths are SQL joins (alma maters, co-authors, enrollment), not LLM guesses.
5.  Outreach: Sonnet 5.5 drafts from a template of 120 words or fewer with a specific question about the paper.
Build steps
1.  Build the matching query and the results page.
2.  Add level-fit badges and warm-path chips.
3.  Add the "Draft email" button.
4.  Seed the demo student's profile so three strong matches come up.
MVP vs later: MVP matches against the seeded slice with drafted emails. Later adds alerts when a matched lab posts a new paper or opening, and a faculty side for posting RA roles (a B2B angle).
Novelty: 5/5. Students do this by hand today across dozens of pages. Level fit plus warm paths plus a paper-specific draft is the "I want to try this" moment for anyone who has cold-emailed a professor.
8. TA marketplace
Purpose: One place to find TA roles with the details Handshake leaves out, scored against the student's schedule and record.
Features
• Listings with course meeting times, in-person attendance rules, hours per week, duties (grading, OH, recitation), pay and prerequisites.
• A fit score: schedule conflicts (from the life graph), prerequisite match (grade in the course, if the student enters it), and weekly load after adding the role.
• "What it's really like" notes from former TAs.
• One-click outreach draft to the instructor.
Data model: ta_openings, ta_reviews from rank 6, plus ta_applications (id, user_id, opening_id, status, notes).
AI design: Sonnet 5.5 extracts listing fields from pasted Handshake text or department pages. Fit score is rule-based. The rebalancer (rank 4) shows the week "with this TA role added" as a preview.
Build steps
1.  Listing page with filters.
2.  Fit score using the student's calendar.
3.  "Preview my week with this role" button that calls the rebalancer in dry-run mode.
MVP vs later: MVP is 10 seeded listings, the fit score and the week preview. Later adds department partnerships and instructors posting expectations directly.
Novelty: 5/5. Nobody shows a TA role against your actual week.
9. Internship tracker
Purpose: Track every application with near-zero typing, and feed OA and interview dates into the rebalancer.
Features
• Three ways in: type company and role, drop a screenshot (a job post, an OA invite, a rejection), or let the filtered Gmail sync find it.
• A pipeline board: Saved, Applied, OA, Interview, Offer, Rejected.
• Follow-up nudges (no reply after 14 days), referral and deadline reminders.
• OA and interview prep blocks scheduled automatically around coursework.
Data model
• applications (id, user_id, company, role, location, source, stage, applied_at, next_deadline, contact, notes, evidence_url)
• application_events (id, application_id, kind: applied / oa_invite / interview / offer / reject, at, raw_ref)
AI design: Sonnet 5.5 vision reads the screenshot and returns {company, role, stage, deadline, link} through a tool schema. A new OA deadline inserts a prep task and triggers a rebalance.
Build steps
1.  Board UI with drag between stages.
2.  Screenshot upload to extraction to a card.
3.  Deadline creates a prep task, which fires the rebalancer.
MVP vs later: MVP is the screenshot path and the board. Later adds Gmail auto-updates, a browser extension and shared timelines with recruiting circles (rank 12).
Novelty: 2/5 on its own (Huntr, Simplify and Teal exist). The screenshot-to-rebalanced-week chain is what makes it new.
Tier 3: Community
Community turns a personal tool into a campus network, but it only works with many users per course. For the weekend, build the screens and the matching logic, and fill them with 30 to 50 seeded fake classmates.
10. Cohorts and study matching
Purpose: Make sure nobody goes through a course alone, by connecting students who share a course, a work style and free time, and getting them to actually meet.
Features
• Automatic course cohorts from Canvas enrollment (course and section), visible only to opted-in students.
• Study matching by course, peak hours, preferred place and work style, such as "3 people in 15-213 work at Gates around 9pm. Join them?"
• Shared study blocks: one tap adds a group block to everyone's plan, and the rebalancer respects it.
• Hangout suggestions for cohorts with overlapping free time, such as a post-exam dinner.
• Opt-in shared goals and streaks (problem sets done, gym sessions).
Data model
• community_profiles (user_id, display_name, visible_fields jsonb, bio, opted_in_at)
• cohorts (id, kind: course / section / program / recruiting, key e.g. 15-213-F26-A, term)
• cohort_members (cohort_id, user_id, role, joined_at)
• availability_windows (user_id, start, end, place_hint): coarse windows derived from the plan, never raw events
• match_suggestions (id, user_a, user_b or group_id, reason, score, state: suggested / a_accepted / both_accepted / declined)
• group_blocks (id, cohort_id, start, end, place, attendees uuid[])
AI design
• Matching is mostly scoring: course overlap, window overlap, place match and work-style match, plus embedding similarity of interests.
• Haiku 5.5 writes the friendly invite line. Opus 5.5 gets a find_partners tool inside the rebalancer.
Build steps
1.  Opt-in screen with per-field visibility.
2.  Seed fake classmates with profiles and windows.
3.  Cohort page with "study with" suggestions and a double opt-in accept.
4.  Group block that lands on each member's calendar.
MVP vs later: MVP is one course cohort with seeded peers and a working accept flow. Later adds real density, chat (or deep links to existing Discord and GroupMe), and moderation.
Novelty: 4/5. Class Discords exist, but none match by schedule, place and style and then put the session on your calendar.
11. Registration coordination
Purpose: Let friends and program peers plan next semester together.
Features
• A "planning to take" list for next term, shared with chosen friends or the whole program.
• "5 people in your program plan 10-301 next spring; 2 are friends."
• Schedule overlap view for friends' planned sections.
• Load check from rank 5 applied to the planned schedule.
Data model: planned_courses (user_id, term, course_code, section_pref, visibility).
AI design: None needed beyond counts and the load check. Haiku can summarize the cohort view.
Build steps: Add a planned-courses picker, then a cohort count view, then a friends overlap grid.
MVP vs later: Mocked screen for the demo. Real build after launch, timed before the spring registration window.
Novelty: 4/5. Coursicle and similar tools track seats, not your friends' plans.
12. Recruiting circles and shared progress
Purpose: Students applying to the same companies help each other with timelines, OA experiences and mock interviews.
Features
• Auto-suggested circles from the internship tracker (same company or role family), opt-in only.
• Shared, anonymized timelines ("OA arrived 6 days after applying").
• Mock-interview partner matching with time slots from the plan.
• Accountability groups with streaks.
Data model: cohorts with kind = recruiting, plus circle_posts (id, cohort_id, author_id, kind: timeline / tip / question, text, anonymous bool, created_at).
AI design: Haiku 5.5 strips names and identifying details from posts before sharing. Sonnet 5.5 summarizes a circle's tips per company.
Build steps: Circle page, anonymized timeline feed, mock-interview pairing reusing rank 10's matcher.
MVP vs later: One seeded circle in the demo. Later adds moderation and rules on sharing OA content, which companies often forbid.
Novelty: 3/5. Shared recruiting spreadsheets exist; tying them to your tracker and calendar is the new part.
Tier 4: Life modules
These make the product holistic. Each is mainly a source of blocks and constraints for the rebalancer, so build them as small adapters, not full apps. For the weekend, seed them.
13. Wellbeing radar and weekly reflection
Purpose: Catch overload and burnout early, and turn each week into growth instead of just a to-do list.
Features
• Radar signals: sleep under the student's baseline, workouts skipped 2 weeks running, submissions after 2am, social plans cancelled, hours over the load limit.
• Gentle nudges with a concrete fix ("I cleared Thursday night; want to keep it free?"). Serious patterns point to CaPS.
• A 2-minute Sunday reflection: wins, what slipped, energy (1 to 5), next week's one big thing. Answers update goals and profile facts.
Data model: signals from rank 2, plus reflections (id, user_id, week_start, wins, slips, energy, focus, created_at) and nudges (id, user_id, kind, text, shown_at, response).
AI design: Rules compute a strain score. Sonnet 5.5 writes the nudge and reads the reflection to update goals. Never diagnose; keep a fixed safety message for crisis words.
MVP vs later: One seeded nudge and the reflection form. Later adds wearable sleep data and trend charts.
Novelty: 3/5.
14. Health: gym and meals
Purpose: Keep workouts and food on track in a busy week, matched to the student's routine, tastes and budget.
Features
• Gym blocks from the profile's pattern (such as push/pull/legs, 4 days), moved by the rebalancer, never silently dropped.
• Meal plan for the week from cuisine, diet, budget and busy days: quick or meal-prep options on heavy days, campus dining or cooking on light days.
• A grocery list grouped by store.
Data model: workouts (id, user_id, plan_name, day, type, duration, done) and meal_plans (id, user_id, week_start, days jsonb, est_cost).
AI design: Sonnet 5.5 builds the meal plan with the week's free cooking time as input. The rebalancer calls suggest_meal_plan after a big change.
MVP vs later: Seeded gym blocks and one generated meal plan. Later adds Apple Health or Google Fit, and campus dining menus.
Novelty: 2/5. Fitbod and MyFitnessPal do each piece; linking them to the academic week is the point.
15. Touch grass: events and hangouts
Purpose: Make sure the student has a real social life, using real campus events and real friends, not generic reminders.
Features
• Campus events (clubs, talks, free food, sports) matched to interests and free slots.
• A weekly social minimum from the profile's social battery, protected by the rebalancer like any other goal.
• Cohort hangouts from rank 10.
Data model: campus_events (id, title, org, start, end, location, tags, source_url) filled by the rank 6 pipeline, plus social_goals in goals.
AI design: Embedding match between events and interests. Haiku 5.5 writes the suggestion.
MVP vs later: 15 seeded events. Later scrapes CMU's event calendar and club listings weekly.
Novelty: 3/5.
16. Course and professor insight
Purpose: Help students choose courses with real workload data, teaching style and research overlap.
Features: FCE workload hours next to units, research overlap with the student's interests (from rank 7), and who in their cohort plans to take it (from rank 11).
Data model: course_catalog (code, title, units, description, instructors, fce_hours_avg, fce_rating, term).
AI design: Sonnet 5.5 summarizes course pages; the rest is joins.
MVP vs later: Later. FCE data sits behind CMU login, so start with student-entered data or seeded numbers.
Novelty: 2/5.
17. Finance
Purpose: Keep spending on track and surface student deals.
Features: A weekly budget tied to the meal plan, upcoming costs (textbooks, interview travel), and a curated list of student discounts.
Data model: budgets (user_id, period, limit, categories jsonb) and expenses (id, user_id, amount, category, at, source).
AI design: Haiku 5.5 categorizes expenses and flags overspend.
MVP vs later: Later, with manual entry first and Plaid much later. Show only a budget line in the meal plan for the demo.
Novelty: 1/5. YNAB and Copilot Money cover it well.
Hackathon build plan
Plan for about 24 working hours with 4 people, and have a demo-able build by hour 16 so the rest is polish and rehearsal. If you have less time, scale each block down proportionally and cut from the bottom of the cut list.
Roles
• A, Platform: auth, schema, Canvas and Calendar import, seed scripts (ranks 1, 2).
• B, Engine: placer, Opus agent, diff view (rank 4).
• C, Opportunities: seed faculty DB, matching, outreach drafts, TA listings (ranks 6, 7, 8).
• D, Product: onboarding chat, profile card, internship screenshot flow, community and life mocks, pitch and demo (ranks 3, 9, mocks).
Schedule
Hours
A, Platform
B, Engine
C, Opportunities
D, Product
0 to 2
Repo, Supabase, Google auth, tables
Agree the life graph schema with A; stub week view
Pick 20 to 40 faculty; pull papers from Semantic Scholar
Wireframes for 5 screens; write the demo story
2 to 6
Canvas ICS and Calendar import into the life graph
Greedy placer; week renders in FullCalendar
Sonnet extraction of lab pages; embeddings
Onboarding chat with save_profile_fact
6 to 10
Seed the demo student (courses, gym, meals, signals)
Opus agent with move, add and drop tools
Matching query and results page
Screenshot to application card (Sonnet vision)
10 to 14
Seed fake classmates and events
Diff view with reasons and Accept; trigger on new task
Level badges, warm paths, "Draft email"
Profile card; tracker board; deadline fires the rebalancer
14 to 16
Integration and bug fixes, everyone



16 to 20
Deploy to Vercel; demo data reset button
Tune explanations; meal and partner tools
TA listings, fit score, week preview
Community and wellbeing mock screens
20 to 24
Backup video recording
Rehearse the live clash
Rehearse the research flow
Slides, pitch, 3 full rehearsals
Build for real vs mock
Component
This weekend
Auth, Canvas ICS, Calendar read
Real
Life graph, profile onboarding
Real
Rebalancer with diff and reasons
Real
Research matcher and outreach drafts
Real, on a seeded slice of faculty
Internship screenshot to card
Real
TA marketplace
Real UI, seeded listings
Gmail recruiting sync
Optional; fall back to screenshots
Cohorts, study matching, registration, recruiting circles
Mocked with seeded classmates; the accept flow works
Wellbeing nudge, gym, meals, events
Seeded data; one live Sonnet meal plan
Course insight, finance
Slide only
Cut list, in order, if you fall behind
1.  Finance and course insight (already slide only).
2.  Registration coordination screen.
3.  Recruiting circle screen.
4.  TA week preview (keep the listings).
5.  Gmail sync.
Never cut: onboarding, the rebalance diff, the screenshot trigger and the research matches. Those are the demo.
Demo safety
• A "reset demo" button that restores the seeded student and week.
• Cache the Claude responses for the exact demo inputs as a fallback if venue Wi-Fi fails.
• Record a 90-second backup video by hour 20.
Demo script
Three minutes, one student, one bad Thursday. Each beat lands one judging criterion, and the live clash in beat 3 is the climax.
Time
Beat
What the judges see
Criterion
0:00 to 0:20
The problem
"CMU students juggle Canvas, a calendar, a gym plan, a job tracker and five Discords. Nothing talks to each other, and most of us burn out or go it alone."
03
0:20 to 0:50
Meet Maya
Google sign-in, Canvas connected, a 4-question onboarding chat. The "How I see you" card: night owl, deep work at Gates 9 to 11pm, legs on Thursday, loves Thai, $60 a week on food.
02
0:50 to 1:40
The clash
Drag a screenshot of a Jane Street OA invite onto the page. A card appears in the tracker. Her week rebuilds live: leg day moves to Friday, a 15-213 block moves to her 9pm Gates slot with two classmates from her section, a 25-minute Thai meal prep replaces cooking, the Discord hangout moves to Saturday. Each change shows one line of why. She taps Accept.
01
1:40 to 2:20
Research
"Maya wants systems research." Three labs appear, each with a recent paper, an "undergrad OK" badge, and a warm path: a PhD student from her old university. Click "Draft email" and a 100-word email quotes the paper.
01, 02
2:20 to 2:40
TA and community
A TA role for 15-122 with its in-person recitation times, checked against her week: "fits, adds 8 hrs". A glimpse of her course cohort and a study group invite.
02, 03
2:40 to 3:00
Why it matters
Units-to-hours warning and a gentle burnout nudge on screen. "Read-only access, nothing sent without you, nothing shared without opt-in. One brain for your whole CMU life, and the people to share it with."
03
Lines to have ready for Q&A
• Privacy: read-only scopes, OAuth, no stored passwords, drafts not sends, per-field opt-in.
• Data: the faculty database is refreshed on a schedule from public pages and paper APIs, with a source link on every fact.
• Business: free for students; departments and career centers pay for research and TA matching, and for anonymized load and wellbeing trends.
• Why CMU first: the units system, the recruiting intensity and dense course cohorts make the pain sharp, and campus-by-campus rollout solves community cold start.
Key risks
The biggest weekend risk is building too much breadth and having nothing that works end to end. The biggest launch risks are data access and community cold start.
Risk
When it bites
Mitigation
Scope too broad; demo breaks
This weekend
Build only ranks 1 to 9 for real, follow the cut list, freeze features at hour 16
Rebalancer produces bad or impossible plans
This weekend
Hard constraints in code, Claude only for soft trade-offs, validation pass, scripted demo week
Venue Wi-Fi or API latency
Demo
Cached responses for demo inputs, reset button, backup video
Canvas access at CMU (tokens may be restricted)
This weekend and launch
ICS calendar feed first; ask CMU Computing Services about an official integration later
Gmail restricted scope needs Google verification
Launch
Testing mode for the hackathon; screenshots and forwarding as the default path
Scraping terms and robots.txt
Launch
Prefer paper APIs; respect robots.txt and rate limits; link to sources; let faculty claim and correct profiles
Wrong facts about real people (e.g. "lab is recruiting" when it isn't)
Launch
Show source and last-verified date, a "report incorrect" button, decay old recruiting signals
Community cold start
Launch
Launch one program at a time (e.g. SCS undergrads), lean on study matching first, link to existing Discords instead of replacing them
Schedule and location privacy
Launch
Coarse windows only, per-field opt-in, double opt-in matches, block and report
Wellbeing harm or overreach
Launch
No diagnosis, fixed CaPS and crisis messaging, easy off switch
Churn after onboarding
Launch
Weekly reflection, value in week one from the rebalancer, research and TA alerts as reasons to return
Copycat risk from Motion, Reclaim or general AI assistants
Later
The moat is CMU-specific data (units, FCEs, labs, TA details) and the campus network, not the planner alone
