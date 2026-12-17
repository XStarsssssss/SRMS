# Student search and jQuery lesson

Run `npm install`, then `npm run dev`, and open **http://localhost:3000/students/search**.
The original **/students** page has a “jQuery Search” link. The full jQuery 3.7.1 build
is served locally at `/vendor/jquery.js`, so the lesson does not depend on a CDN.

## The new dashboard alternative

`src/services/student.service.ts` now also exports `getDashboardStatsWithMap()`.
The original `getDashboardStats()` and all its callers stay unchanged. Nothing calls
the new function; it is available for reading and comparison.

1. Read students once.
2. Count students by grade in one pass through the array.
3. Use `.map()` to build `[key, count]` pairs for all twelve grades.
4. Use `Object.fromEntries()` to create `grade1Students` through `grade12Students`.
5. Return the same totals and five highest-ID students as the original function.

`.map()` transforms values; it is not being used just for side effects. The counting
loop handles accumulation, and `.map()` transforms the grade numbers into output
fields. This removes the twelve copied filters. The existing sort is still used
to preserve the original definition of “recent.”

## Search API

`GET /api/students/search?search=thant&grade=Grade%205&page=1`

- `search`: optional, case-insensitive name/email substring, at most 100 characters.
- `grade`: optional, exact Grade 1 through Grade 12; empty means all grades.
- `page`: optional positive integer, defaults to 1. Results are ten students per page.
- Empty search returns all matching students. An out-of-range page is clamped.
- No matches returns `data: []`, `total: 0`, and page 1 of 1.
- Invalid query values return JSON with status 400; storage failures return JSON with status 500.

```json
{
  "data": [{ "id": 53, "name": "Thant Zin", "email": "thant53@gmail.com", "grade": "Grade 5" }],
  "pagination": { "page": 1, "totalPages": 1, "total": 1, "limit": 10 },
  "filters": { "search": "thant", "grade": "Grade 5" }
}
```

The API reuses `searchStudents()` and `getPaginatedStudents()`. It reads the JSON
file but never writes student records. This is a small teaching API; it has the
same lack of authentication as the original app and should not be published with
private student records.

## Code-reading order

1. `src/routes/student-search.routes.ts`: HTML page route and JSON endpoint.
2. `views/student-search.ejs`: the form, result containers, and jQuery guide.
3. `public/js/student-search.js`: document ready, events, AJAX, and DOM changes.
4. `src/app.ts`: load the full local jQuery build and register `/search` before `/:id`.

## jQuery patterns demonstrated

| Pattern | Where to try it |
| --- | --- |
| `$(function () {})` | Initialize handlers when the DOM is ready |
| `.on()` and `preventDefault()` | Submit a search without navigating |
| `.val()` | Read filters and reset their values |
| `$.ajax()`, `.done()`, `.fail()`, `.always()` | Load JSON and handle each request state |
| `.empty()`, `.append()`, `.text()` | Replace rows and display API values safely |
| Delegated `.on()` | Click Preview on rows inserted by later AJAX responses |
| `.data()` | Retrieve the student stored on a Preview button |
| `.find()`, `.filter()`, `.each()`, `.prop()` | Select all, clear, and count checkboxes |
| `.closest()`, `.toggleClass()` | Highlight selected rows and switch to compact rows |
| `.attr()` and `.slideToggle()` | Expand/collapse the guide and update its ARIA state |

Typing is debounced for 300 ms. An earlier request is aborted and its response is
ignored if a newer search has started. Without that guard, a slow old response
could replace newer results. Enter and grade changes search immediately.
Selections are local to the current results page and reset when results change.
Preview uses the returned object and needs no extra request. Motion effects respect
the system's reduced-motion preference.

The script uses `.text()` for names and emails instead of concatenating API values
into HTML. This avoids interpreting student data as markup. The jQuery **slim**
build must not be used here: it omits AJAX and effects.

## Student walkthrough

### Six standalone examples inside the EJS page

Open `/students/search#jquery-playground` or click **Jump to the jQuery playground**.
These six cards each include a working example and a visible code snippet:

1. **Show/hide:** use `.hide()`, `.show()`, and `.toggle()` on a message.
2. **Content:** type a live preview using `.val()` and `.text()`, then compare it
   with `.html()` using a fixed, trusted markup string. User input never goes into `.html()`.
3. **Lists:** append a reminder and remove it using a delegated click listener and `.closest()`.
4. **Forms:** enable Submit with `.prop()`, validate fields, highlight errors, and
   inspect `.serialize()` output. This demo sends no data to the server.
5. **Styling:** toggle a class, set a CSS value, and reset both.
6. **Effects:** try `.stop().fadeToggle()`; the existing guide also uses `.slideToggle()`.

The playground's actual jQuery handlers are in an inline `<script>` at the bottom
of `views/student-search.ejs`, below the local jQuery script. The AJAX search
handlers remain in `public/js/student-search.js`. This lets students read the
small examples beside their HTML while keeping the larger search logic separate.

For the form demo, `.serialize()` includes named form fields and checked checkboxes.
Disabled or unnamed fields are not included. Local validation improves feedback;
a real submission also requires server-side validation.

References: [HTML insertion](https://api.jquery.com/html/),
[form serialization](https://api.jquery.com/serialize/), and
[fade effects](https://api.jquery.com/fadeToggle/).

### Search and table interactions

1. Open DevTools → Network → Fetch/XHR. Type a name slowly, then quickly.
2. Change the grade and move between result pages.
3. Observe that the original page-loaded timestamp stays unchanged while search counts increase.
4. Search for text with no matches and inspect the empty JSON response.
5. Preview a student after several searches: delegated events still work.
6. Select individual rows, select all, and clear the selection.
7. Toggle compact rows and the learning guide.
8. Stop the server and search again to see the error and Retry button.
9. Disable JavaScript and submit the form: it falls back to the original `/students` page.

References: [jQuery AJAX](https://api.jquery.com/jQuery.ajax/),
[delegated events](https://api.jquery.com/on/), and [safe text insertion](https://api.jquery.com/text/).
