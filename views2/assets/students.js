// Version 2: EJS supplies the shell; jQuery requests JSON and updates its regions.
$(function () {
    const $rows = $('#student-rows');
    const $form = $('#student-form');
    let currentPage = 1;
    let totalPages = 1;
    let listRequest = null;
    let listVersion = 0;
    let debounceTimer;
    let detailId = null;
    let pendingDelete = null;
    let saving = false;
    let deleting = false;
    let lookupVersion = 0;
    let statsVersion = 0;

    // One helper makes the HTTP method, URL, and JSON payload easy to inspect.
    function api(method, url, data) {
        return $.ajax({
            method: method,
            url: url,
            dataType: 'json',
            timeout: 10000,
            contentType: method === 'GET' ? undefined : 'application/json',
            data: method === 'GET' ? data : data ? JSON.stringify(data) : undefined
        });
    }

    function errorText(xhr) {
        return (
            xhr.responseJSON?.error?.message ||
            'The request failed. Check the server and try again.'
        );
    }

    function notify(text, isError) {
        $('#app-message').text(text).toggleClass('error', Boolean(isError)).prop('hidden', false);
    }

    function updateSelection() {
        const $checks = $rows.find('.row-select');
        const selected = $checks.filter(':checked').length;
        $('#selection-count').text(selected + ' selected on this page');
        $('#clear-selection').prop('disabled', selected === 0);
        $('#select-all').prop({
            checked: $checks.length > 0 && selected === $checks.length,
            indeterminate: selected > 0 && selected < $checks.length,
            disabled: $checks.length === 0
        });
        $checks.each(function () {
            $(this).closest('tr').toggleClass('is-selected', $(this).prop('checked'));
        });
    }

    function renderRows(students) {
        $rows.empty();
        if (!students.length) {
            $rows.append(
                $('<tr>').append(
                    $('<td>', { colspan: 6, class: 'empty-state' }).text(
                        'No students found. Try changing the filters.'
                    )
                )
            );
        }
        students.forEach(function (student) {
            const $actions = $('<div>', { class: 'row-actions' });
            ['View', 'Edit', 'Delete'].forEach(function (action) {
                $actions.append(
                    $('<button>', {
                        type: 'button',
                        class: 'outline-button student-action',
                        text: action,
                        'data-action': action.toLowerCase(),
                        'aria-label': action + ' ' + student.name
                    }).data('student', student)
                );
            });
            // API text is never interpolated into an HTML string.
            $rows.append(
                $('<tr>').append(
                    $('<td>').append(
                        $('<input>', {
                            type: 'checkbox',
                            class: 'row-select',
                            'aria-label': 'Select ' + student.name
                        })
                    ),
                    $('<td>').text('#' + student.id),
                    $('<td>').text(student.name),
                    $('<td>').text(student.email),
                    $('<td>').append($('<span>', { class: 'grade-tag' }).text(student.grade)),
                    $('<td>').append($actions)
                )
            );
        });
        updateSelection();
    }

    function renderPagination(busy) {
        $('#previous-page').prop('disabled', busy || currentPage <= 1);
        $('#next-page').prop('disabled', busy || currentPage >= totalPages);
        $('#page-info').text('Page ' + currentPage + ' of ' + totalPages);
        const $numbers = $('#page-numbers').empty();
        // Keep numbered navigation small while always offering first/last pages.
        const pages = new Set([1, totalPages]);
        for (
            let page = Math.max(1, currentPage - 2);
            page <= Math.min(totalPages, currentPage + 2);
            page += 1
        )
            pages.add(page);
        Array.from(pages)
            .sort(function (a, b) {
                return a - b;
            })
            .forEach(function (page) {
                const $button = $('<button>', {
                    type: 'button',
                    class: 'outline-button',
                    text: page
                })
                    .data('page', page)
                    .prop('disabled', busy)
                    .toggleClass('current', page === currentPage);
                if (page === currentPage) $button.attr('aria-current', 'page');
                $numbers.append($button);
            });
    }

    function cancelList() {
        window.clearTimeout(debounceTimer);
        listVersion += 1;
        if (listRequest) {
            listRequest.abort();
            listRequest = null;
        }
        return listVersion;
    }

    function loadStudents(page) {
        const version = cancelList();
        $('#results-region').attr('aria-busy', 'true');
        $('#retry-list').prop('hidden', true);
        $('#list-status').text('Loading matching students…');
        renderPagination(true);
        listRequest = api('GET', '/api/students/search', {
            search: $('#search-input').val().trim(),
            grade: $('#grade-filter').val(),
            page: page
        })
            .done(function (response) {
                if (version !== listVersion) return;
                currentPage = response.pagination.page;
                totalPages = response.pagination.totalPages;
                renderRows(response.data);
                $('#result-count').text(response.pagination.total + ' results');
                $('#list-status').text(
                    'Showing ' +
                        response.data.length +
                        ' of ' +
                        response.pagination.total +
                        ' matching students.'
                );
            })
            .fail(function (xhr, status) {
                if (status === 'abort' || version !== listVersion) return;
                currentPage = 1;
                totalPages = 1;
                renderRows([]);
                $rows.find('td').text('Results could not be loaded.');
                $('#result-count').text('Unavailable');
                $('#list-status').text(errorText(xhr));
                $('#retry-list').prop('hidden', false);
            })
            .always(function () {
                if (version !== listVersion) return;
                listRequest = null;
                $('#results-region').attr('aria-busy', 'false');
                renderPagination(false);
            });
    }

    function loadDashboard() {
        const version = ++statsVersion;
        $('#dashboard-status').text('Loading statistics…');
        return api('GET', '/api/dashboard')
            .done(function (response) {
                if (version !== statsVersion) return;
                const stats = response.data;
                const cards = [{ grade: 'Total students', count: stats.totalStudents }].concat(
                    stats.grades
                );
                $('#stats-grid')
                    .empty()
                    .append(
                        cards.map(function (item) {
                            return $('<article>', { class: 'stat-card' }).append(
                                $('<p>', { class: 'stat-label' }).text(item.grade),
                                $('<p>', { class: 'stat-value' }).text(item.count)
                            )[0];
                        })
                    );
                const $recent = $('#recent-students').empty();
                stats.recentStudents.forEach(function (student) {
                    $recent.append(
                        $('<li>').append(
                            $('<button>', { type: 'button' })
                                .text(student.name + ' · ' + student.grade)
                                .data('id', student.id)
                        )
                    );
                });
                if (!stats.recentStudents.length)
                    $recent.append($('<li>').text('No students yet.'));
                $('#dashboard-status').text(
                    'Statistics cover all students, regardless of the search filter.'
                );
            })
            .fail(function (xhr) {
                if (version === statsVersion)
                    $('#dashboard-status').text(
                        errorText(xhr) + ' Use Refresh statistics to retry.'
                    );
            });
    }

    function clearFormErrors() {
        $form.find('[aria-invalid]').attr('aria-invalid', 'false');
        $form.find('.field-error').text('');
        $('#form-message').text('');
    }

    function showEditor(student) {
        if (saving || deleting) return;
        lookupVersion += 1;
        clearFormErrors();
        $('#editor-title').text(student ? 'Edit student #' + student.id : 'Add student');
        $('#student-id').val(student ? student.id : '');
        $('#student-name').val(student ? student.name : '');
        $('#student-email').val(student ? student.email : '');
        $('#student-grade').val(student ? student.grade : '');
        $('#editor-panel').prop('hidden', false);
        $('#detail-panel').prop('hidden', true);
        $('#student-name').trigger('focus');
    }

    function showDetails(student) {
        detailId = student.id;
        ['id', 'name', 'email', 'grade'].forEach(function (key) {
            $('#detail-' + key).text(student[key]);
        });
        $('#detail-panel').prop('hidden', false);
        $('#editor-panel').prop('hidden', true);
    }

    function loadStudent(id, edit) {
        if (saving || deleting) return;
        const version = ++lookupVersion;
        notify('Loading student details…');
        api('GET', '/api/students/' + encodeURIComponent(id))
            .done(function (response) {
                if (version !== lookupVersion) return;
                if (edit) {
                    showEditor(response.data);
                } else {
                    showDetails(response.data);
                }
                $('#app-message').prop('hidden', true);
            })
            .fail(function (xhr) {
                if (version === lookupVersion) notify(errorText(xhr), true);
            });
    }

    $form.on('submit', function (event) {
        event.preventDefault();
        if (saving || deleting) return;
        clearFormErrors();
        if (!this.checkValidity()) {
            this.reportValidity();
            return;
        }
        const input = Object.fromEntries(
            $form.serializeArray().map(function (field) {
                return [field.name, field.value.trim()];
            })
        );
        const id = $('#student-id').val();
        // Ignore any older lookup that completes after this write begins.
        lookupVersion += 1;
        saving = true;
        $form.find('input, select, button').prop('disabled', true);
        $('.close-editor').prop('disabled', true);
        $('#form-message').text(id ? 'Saving changes…' : 'Adding student…');
        api(id ? 'PUT' : 'POST', '/api/students' + (id ? '/' + id : ''), input)
            .done(function (response) {
                // The saved record stays visible even if the active filter hides it.
                showDetails(response.data);
                notify(response.message + ' ' + response.data.name);
                loadStudents(id ? currentPage : 1);
                loadDashboard();
            })
            .fail(function (xhr) {
                const fields = xhr.responseJSON?.error?.fields || {};
                ['name', 'email', 'grade'].forEach(function (field) {
                    if (fields[field]) {
                        $('#student-' + field).attr('aria-invalid', 'true');
                        $('#' + field + '-error').text(fields[field]);
                    }
                });
                $('#form-message').text(errorText(xhr));
            })
            .always(function () {
                saving = false;
                $form.find('input, select, button').prop('disabled', false);
                $('.close-editor').prop('disabled', false);
                if ($('#editor-panel').prop('hidden')) $('#form-message').text('');
            });
    });

    $('#add-student').on('click', function () {
        showEditor(null);
    });
    $('.close-editor').on('click', function () {
        if (saving || deleting) return;
        lookupVersion += 1;
        $('#editor-panel').prop('hidden', true);
        $('#add-student').trigger('focus');
    });
    $('#close-detail').on('click', function () {
        lookupVersion += 1;
        $('#detail-panel').prop('hidden', true);
    });
    $('#edit-detail').on('click', function () {
        if (detailId) loadStudent(detailId, true);
    });

    // One delegated handler continues working after every results refresh.
    $rows.on('click', '.student-action', function () {
        if (saving || deleting) return;
        const student = $(this).data('student');
        const action = $(this).attr('data-action');
        if (action === 'view' || action === 'edit') {
            loadStudent(student.id, action === 'edit');
            return;
        }
        pendingDelete = student;
        $('#delete-summary').text('#' + student.id + ' · ' + student.name + ' · ' + student.grade);
        $('#delete-message').text('');
        $('#delete-panel').prop('hidden', false);
        $('#confirm-delete').trigger('focus');
    });
    $('#cancel-delete').on('click', function () {
        if (!deleting) {
            pendingDelete = null;
            $('#delete-panel').prop('hidden', true);
        }
    });
    $('#confirm-delete').on('click', function () {
        if (!pendingDelete || saving || deleting) return;
        const student = pendingDelete;
        lookupVersion += 1;
        deleting = true;
        $('#delete-panel button').prop('disabled', true);
        $('#delete-message').text('Deleting…');
        api('DELETE', '/api/students/' + student.id)
            .done(function (response) {
                lookupVersion += 1;
                pendingDelete = null;
                $('#delete-panel, #detail-panel').prop('hidden', true);
                if (String($('#student-id').val()) === String(student.id))
                    $('#editor-panel').prop('hidden', true);
                notify(response.message + ' ' + response.data.name);
                loadStudents(currentPage);
                loadDashboard();
            })
            .fail(function (xhr) {
                $('#delete-message').text(errorText(xhr));
            })
            .always(function () {
                deleting = false;
                $('#delete-panel button').prop('disabled', false);
            });
    });

    $('#search-form').on('submit', function (event) {
        event.preventDefault();
        loadStudents(1);
    });
    $('#search-input').on('input', function () {
        cancelList();
        renderPagination(true);
        $('#list-status').text('Waiting for you to finish typing…');
        debounceTimer = window.setTimeout(function () {
            loadStudents(1);
        }, 300);
    });
    $('#grade-filter').on('change', function () {
        loadStudents(1);
    });
    $('#reset-search').on('click', function () {
        $('#search-input, #grade-filter').val('');
        loadStudents(1);
    });
    $('#retry-list').on('click', function () {
        loadStudents(currentPage);
    });
    $('#previous-page').on('click', function () {
        loadStudents(currentPage - 1);
    });
    $('#next-page').on('click', function () {
        loadStudents(currentPage + 1);
    });
    $('#page-numbers').on('click', 'button', function () {
        loadStudents($(this).data('page'));
    });
    $('#refresh-dashboard').on('click', loadDashboard);
    $('#recent-students').on('click', 'button', function () {
        loadStudent($(this).data('id'), false);
    });
    $rows.on('change', '.row-select', updateSelection);
    $('#select-all').on('change', function () {
        $rows.find('.row-select').prop('checked', $(this).prop('checked'));
        updateSelection();
    });
    $('#clear-selection').on('click', function () {
        $rows.find('.row-select').prop('checked', false);
        updateSelection();
    });
    $('#compact-rows').on('change', function () {
        $('#student-table').toggleClass('is-compact', $(this).prop('checked'));
    });

    loadStudents(1);
    loadDashboard();
    const view = $('#student-app').attr('data-initial-view');
    const initialId = $('#student-app').attr('data-student-id');
    if (view === 'add') showEditor(null);
    if (view === 'edit' || view === 'detail') loadStudent(initialId, view === 'edit');
});
