# SRMS, version 2: jQuery + JSON

This is a complete parallel implementation of SRMS. The original `src/` and
`views/` stay available. Version 2 uses `src2/` for Express and `views2/` for
EJS page shells, browser JavaScript, CSS, and the examples page.

## Run

From the SRMS project root:

```bash
npm install
npm run dev2
```

- Dashboard and student records: **http://localhost:3001/students**
- Interactive jQuery examples: **http://localhost:3001/jquery**
- Run without watching: `npm run start2`
- Check both versions: `npm run typecheck`
- Original version: `npm run dev`, normally on port 3000

Version 2 reads `PORT2` from the root `.env` and defaults to 3001. It does not
reuse `PORT`, so the two servers can use different ports.

Both versions read and write **data/students.json**. A change in one is visible
to the other after refreshing its data. Run only one version when modifying
records: their separate processes do not share a file lock. Version 2 serializes
writes within its own process, but the JSON file is still a teaching store, not a
transactional database. The application does not create or reset your records at startup.

## All existing features, with AJAX

| Feature | Version 2 behavior |
| --- | --- |
| Total students and Grade 1–12 counts | jQuery GETs the dashboard API and creates statistic cards |
| Five recent students | Highest IDs, with buttons that load details through AJAX |
| Student list | JSON results rendered as table rows |
| Name/email search | Case-insensitive search with a 300 ms debounce |
| Grade filter | Searches immediately when changed |
| Reset filters | Clears both fields and reloads page 1 of results |
| Pagination | Previous, next, and numbered buttons; ten records per page |
| Add student | JSON POST; show the saved details and refresh records/statistics |
| Edit student | GET the record, PUT editable fields, and show the saved details |
| Student details | JSON GET into a details panel |
| Delete student | Confirm in a panel, then send an actual DELETE |
| Validation | Browser checks and authoritative server checks with field messages |
| Selection and compact rows | Local jQuery state; no changes to stored records |
| jQuery demonstrations | A separate page with working controls and visible sample code |

Direct links such as `/students/add`, `/students/2`, and
`/students/2/edit` also work. They load the same shell and open the appropriate
panel through jQuery. An invalid or missing student is reported by the API.

## The main lesson

```text
GET /students
  -> EJS sends the page shell once
  -> jQuery GETs records and dashboard statistics
  -> jQuery builds the table, cards, and recent-student buttons

Submit an edit
  -> preventDefault() stops form navigation
  -> jQuery sends PUT /api/students/:id with JSON
  -> Express validates and updates the JSON file
  -> Express returns the updated student as JSON
  -> jQuery shows feedback and refreshes the table and statistics
```

Watch the page-loaded timestamp: it remains unchanged after successful CRUD and
search operations. Saved details are displayed even when the current list filter
or page excludes that student. Requests for older details are ignored once a save
or delete begins, and overlapping write actions are blocked.

Watch requests in
DevTools -> Network -> Fetch/XHR.
Navigating to another page still loads a new document; AJAX updates inside the
student dashboard do not.

## HTTP API

| Method | URL | Success |
| --- | --- | --- |
| GET | /api/dashboard | 200: total, grade counts, recent students |
| GET | /api/students | 200: paginated and filtered records |
| GET | /api/students/search?search=thant&grade=Grade%205&page=1 | 200: same list/search contract |
| GET | /api/students/:id | 200: one student |
| POST | /api/students | 201: created student |
| PUT | /api/students/:id | 200: updated student |
| DELETE | /api/students/:id | 200: removed student |

Write requests use `Content-Type: application/json`:

```json
{ "name": "Example Student", "email": "student@example.com", "grade": "Grade 1" }
```

Responses use `{ data, message? }`. List responses also include
`pagination: { page, totalPages, total, limit }` and `filters`.
Errors use `{ error: { message, fields? } }`.

The server rejects invalid input with 400 and missing students with 404.
Empty search results use an empty data array and page 1 of 1. Requests beyond the
last page are clamped, including after deleting the final item on a page.

## Code-reading order

1. `src2/app.ts`: view paths, page shells, static assets, and API wiring.
2. `src2/routes/student.routes.ts`: the four HTTP methods and JSON responses.
3. `src2/validation.ts`: ID, query, and student-body validation.
4. `src2/services/student.service.ts`: file-backed CRUD, searching, paging, statistics.
5. `views2/students.ejs`: forms and empty regions populated by AJAX.
6. `views2/assets/students.js`: request helper, events, rendering, feedback.
7. `views2/jquery-examples.ejs`: live demos with small inline handlers and code.

Browser assets are under `views2/assets/` and served at `/assets2/`.
Only that asset directory is exposed; EJS source files are not static downloads.
jQuery is served locally from the existing npm dependency.

## Useful jQuery patterns in the application

- `$(function () {})`: wait for the DOM.
- `.on('submit')` and `preventDefault()`: keep forms in the current document.
- `$.ajax()`: real GET, POST, PUT, and DELETE requests.
- `.done() / .fail() / .always()`: success, errors, and control cleanup.
- `.serializeArray()`: read named form fields before disabling controls.
- `.val() / .prop() / .attr()`: form values, disabled state, and ARIA state.
- `.empty() / .append() / .text()`: render API data safely.
- Delegated `.on()`: handle buttons in rows created after a search.
- `.data()`: associate a student or page number with a button.
- `.find() / .filter() / .each() / .closest()`: manage selection and row state.
- `.toggleClass()`: compact rows and selected-row styling.

The examples page includes a live JSON request, show/hide, text versus trusted
HTML, a character counter, dynamic reminders, form validation/serialization,
CSS/class changes, fade/slide effects, and CRUD request snippets.
Student data and form input use `.text()`, never untrusted HTML insertion.

## Exercises for students

1. Create a student, then search by the new email. View, edit, and delete the record.
2. Check that total and grade counts update after each mutation.
3. Try empty results, a final pagination page, and invalid fields.
4. Use browser network throttling, then type quickly. Explain why the previous
   search is canceled and stale responses are ignored.
5. Stop the server and observe error/retry behavior.
6. Compare the original HTML form responses with the new JSON responses.
7. Read an example on /jquery, change its handler, and explain the result.

## Limits to discuss

This version requires browser JavaScript; the original illustrates server-only forms.
Search still scans a JSON file; jQuery changes presentation, not storage performance.
There is no authentication, authorization, durable transaction, or multi-process
write lock. A production student system needs those protections before holding
private records. Keep this as a local teaching application.

No test files are added. Verification is done against a temporary copy of student
data so the real records do not change.

References: [jQuery AJAX](https://api.jquery.com/jQuery.ajax/),
[delegated events](https://api.jquery.com/on/),
[form fields](https://api.jquery.com/serializeArray/).
