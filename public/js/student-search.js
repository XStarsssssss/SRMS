// The full jQuery build is loaded locally before this file.
$(function () {
    const $form = $('#search-form');
    const $search = $('#search-input');
    const $grade = $('#grade-filter');
    const $results = $('#student-results');
    const $status = $('#search-status');
    const $error = $('#search-error');
    const $previous = $('#previous-page');
    const $next = $('#next-page');
    const $selectAll = $('#select-all');

    let currentPage = 1;
    let totalPages = 1;
    let completedSearches = 0;
    let debounceTimer;
    let activeRequest = null;
    let requestVersion = 0;

    // Respect the OS preference when demonstrating jQuery animations.
    const animationMs = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 150;

    function updateSelection() {
        const $checkboxes = $results.find('.student-checkbox');
        const count = $checkboxes.filter(':checked').length;
        $('#selection-count').text(count + ' selected on this page');
        $('#clear-selection').prop('disabled', count === 0);
        $selectAll.prop({
            checked: $checkboxes.length > 0 && count === $checkboxes.length,
            indeterminate: count > 0 && count < $checkboxes.length,
            disabled: $checkboxes.length === 0
        });

        $checkboxes.each(function () {
            $(this).closest('tr').toggleClass('is-selected', $(this).prop('checked'));
        });
    }

    function setBusy(busy) {
        $('#results-region').attr('aria-busy', String(busy));
        $('#search-button').text(busy ? 'Searching…' : 'Search');
        $previous.prop('disabled', busy || currentPage <= 1);
        $next.prop('disabled', busy || currentPage >= totalPages);
    }

    function cancelPreviousSearch() {
        window.clearTimeout(debounceTimer);
        requestVersion += 1;
        if (activeRequest) {
            activeRequest.abort();
            activeRequest = null;
        }
        return requestVersion;
    }

    function renderRows(students) {
        $results.empty();
        $('#student-preview').stop(true, true).hide();

        if (students.length === 0) {
            $('<tr>').append(
                $('<td>', { colspan: 6, class: 'empty-state' })
                    .text('No students found. Try another name or grade.')
            ).appendTo($results);
        }

        students.forEach(function (student) {
            const $row = $('<tr>');
            const $checkbox = $('<input>', {
                type: 'checkbox',
                class: 'student-checkbox',
                'aria-label': 'Select ' + student.name
            });
            const $preview = $('<button>', {
                type: 'button',
                class: 'preview-button outline-button',
                text: 'Preview',
                'aria-label': 'Preview ' + student.name
            }).data('student', student);
            const $view = $('<a>', {
                href: '/students/' + encodeURIComponent(student.id),
                class: 'text-action',
                text: 'Full page'
            });

            // Use .text() for API values, never concatenate them into HTML.
            $row.append(
                $('<td>').append($checkbox),
                $('<td>', { class: 'id-cell' }).text('#' + student.id),
                $('<td>', { class: 'student-name' }).text(student.name),
                $('<td>').text(student.email),
                $('<td>').append($('<span>', { class: 'grade-tag' }).text(student.grade)),
                $('<td>').append($('<div>', { class: 'row-actions' }).append($preview, $view))
            );
            $results.append($row);
        });

        // Selections apply to the current result page and reset when it changes.
        updateSelection();
    }

    function loadStudents(page) {
        const version = cancelPreviousSearch();
        setBusy(true);
        $error.prop('hidden', true).text('');
        $('#retry-search').prop('hidden', true);
        $status.text('Loading matching students…');

        // jQuery encodes the query values and parses the JSON response for us.
        activeRequest = $.ajax({
            url: '/api/students/search',
            method: 'GET',
            dataType: 'json',
            timeout: 8000,
            data: { search: $search.val().trim(), grade: $grade.val(), page: page }
        })
            .done(function (response) {
                if (version !== requestVersion) return;
                currentPage = response.pagination.page;
                totalPages = response.pagination.totalPages;
                renderRows(response.data);
                $('#result-count').text(response.pagination.total + ' results');
                $('#page-info').text('Page ' + currentPage + ' of ' + totalPages);
                completedSearches += 1;
                $('#request-count').text(completedSearches + ' searches completed');
                $status.text('Loaded ' + response.data.length + ' of ' + response.pagination.total + ' matching students. The page did not reload.');
            })
            .fail(function (xhr, textStatus) {
                if (textStatus === 'abort' || version !== requestVersion) return;
                currentPage = 1;
                totalPages = 1;
                renderRows([]);
                $results.find('td').text('Results are unavailable. Please retry the search.');
                $('#result-count').text('Search failed');
                $('#page-info').text('Results unavailable');
                $status.text('Search did not complete.');
                $error.text(xhr.responseJSON?.error?.message || 'Could not reach the search API. Check the server and try again.').prop('hidden', false);
                $('#retry-search').prop('hidden', false);
            })
            .always(function () {
                if (version !== requestVersion) return;
                activeRequest = null;
                setBusy(false);
            });
    }

    $form.on('submit', function (event) {
        event.preventDefault(); // Keep this HTML document; update the results via AJAX.
        loadStudents(1);
    });

    $search.on('input', function () {
        // Invalidate an older request as soon as input changes, not 300 ms later.
        cancelPreviousSearch();
        setBusy(true);
        $status.text('Waiting for you to finish typing…');
        debounceTimer = window.setTimeout(function () { loadStudents(1); }, 300);
    });

    $grade.on('change', function () { loadStudents(1); });
    $('#reset-search').on('click', function () {
        $search.val('');
        $grade.val('');
        loadStudents(1);
        $search.trigger('focus');
    });
    $('#retry-search').on('click', function () { loadStudents(1); });
    $previous.on('click', function () { loadStudents(currentPage - 1); });
    $next.on('click', function () { loadStudents(currentPage + 1); });

    // Delegation attaches ONE listener to a stable parent for future result rows.
    $results.on('click', '.preview-button', function () {
        const student = $(this).data('student');
        $('#preview-name').text(student.name);
        $('#preview-email').text(student.email);
        $('#preview-grade').text(student.grade);
        $('#student-preview').stop(true, true).slideDown(animationMs);
    });
    $('#close-preview').on('click', function () {
        $('#student-preview').stop(true, true).slideUp(animationMs);
    });

    $results.on('change', '.student-checkbox', updateSelection);
    $selectAll.on('change', function () {
        $results.find('.student-checkbox').prop('checked', $(this).prop('checked'));
        updateSelection();
    });
    $('#clear-selection').on('click', function () {
        $results.find('.student-checkbox').prop('checked', false);
        updateSelection();
    });
    $('#compact-toggle').on('change', function () {
        $('#results-table').toggleClass('is-compact', $(this).prop('checked'));
    });

    $('#toggle-guide').on('click', function () {
        const willExpand = $(this).attr('aria-expanded') !== 'true';
        $(this).attr('aria-expanded', String(willExpand)).text(willExpand ? 'Hide guide' : 'Show guide');
        $('#jquery-guide').stop(true, true).slideToggle(animationMs);
    });

    loadStudents(1);
});
