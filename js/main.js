// Основной скрипт сайта Tutor-Teacher
(function () {
    'use strict';

    var KEY_LEADS = 'tutor_leads';
    var KEY_REVIEWS = 'tutor_reviews';
    var KEY_MSG = 'tutor_messages';

    function loadJson(key) {
        try {
            return JSON.parse(localStorage.getItem(key) || '[]');
        } catch (e) {
            return [];
        }
    }

    function saveJson(key, arr) {
        localStorage.setItem(key, JSON.stringify(arr));
    }

    function escapeHtml(s) {
        return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
        });
    }

    function formatDate(iso) {
        var d = new Date(iso);
        return d.toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    }

    // ---------- Виды занятий по направлениям ----------
    var TYPES = {
        'Подготовка к ОГЭ': [
            'Индивидуально — 700 ₽/занятие',
            'Мини-группа (2–3 ученика) — 450 ₽/человек',
            'Интенсив перед ОГЭ — 6000 ₽/курс'
        ],
        'Подготовка к ЕГЭ': [
            'База ЕГЭ — 800 ₽/занятие',
            'Профиль ЕГЭ — 900 ₽/занятие',
            'Профиль 80+ — 1100 ₽/занятие'
        ],
        'Занятия для 5–8 классов': [
            'Индивидуально — 600 ₽/занятие',
            'Мини-группа (2–4 ученика) — 400 ₽/человек',
            'Летний интенсив — 4400 ₽/курс'
        ],
        'Олимпиады и конкурсы': [
            'Индивидуально — 1000 ₽/занятие'
        ],
        'Другое': [
            'Бесплатное занятие-знакомство',
            'Консультация для родителей'
        ]
    };

    function fillTypes(subject, type) {
        var subj = document.getElementById('leadSubject');
        var typeSel = document.getElementById('leadType');
        if (!subj || !typeSel) { return; }
        if (subject) { subj.value = subject; }
        var key = subj.value;
        var opts = TYPES[key] || [];
        typeSel.innerHTML = '';
        if (!key || !opts.length) {
            typeSel.appendChild(new Option('Сначала выберите направление', ''));
            typeSel.disabled = true;
            return;
        }
        typeSel.disabled = false;
        opts.forEach(function (o) { typeSel.appendChild(new Option(o, o)); });
        if (type) {
            var found = opts.indexOf(type);
            typeSel.value = found >= 0 ? type : opts[0];
        } else {
            typeSel.value = opts[0];
        }
    }

    // Автоподбор направления и вида занятия по кнопке, открывшей модалку
    if (window.jQuery) {
        window.jQuery(document).on('show.bs.modal', '#bookingModal', function (e) {
            var btn = e.relatedTarget;
            var subject = btn ? btn.getAttribute('data-subject') : null;
            var type = btn ? btn.getAttribute('data-type') : null;
            fillTypes(subject, type);
        });
        window.jQuery(document).on('change', '#leadSubject', function () { fillTypes(null, null); });
    }

    // ---------- Формы: запись, отзыв, поддержка ----------
    document.addEventListener('submit', function (e) {
        var form = e.target.closest ? e.target.closest('form') : null;
        if (!form) { return; }

        if (form.id === 'bookingForm') {
            e.preventDefault();
            e.stopPropagation();
            form.classList.remove('was-validated');
            if (!form.checkValidity()) {
                form.classList.add('was-validated');
                return;
            }
            var lead = {
                date: new Date().toISOString(),
                parent: form.elements.parent.value.trim(),
                phone: form.elements.phone.value.trim(),
                email: form.elements.email.value.trim(),
                child: form.elements.child.value.trim(),
                grade: form.elements.grade.value,
                subject: form.elements.subject.value,
                type: form.elements.type.value,
                message: form.elements.message.value.trim(),
                page: document.title
            };
            saveJson(KEY_LEADS, loadJson(KEY_LEADS).concat([lead]));
            showSuccess('bookingSuccess', form, '#bookingModal', 1400);
            return;
        }

        if (form.id === 'reviewForm') {
            e.preventDefault();
            e.stopPropagation();
            form.classList.remove('was-validated');
            if (!form.checkValidity()) {
                form.classList.add('was-validated');
                return;
            }
            var review = {
                date: new Date().toISOString(),
                name: form.elements.name.value.trim(),
                subject: form.elements.subject.value,
                text: form.elements.text.value.trim()
            };
            saveJson(KEY_REVIEWS, loadJson(KEY_REVIEWS).concat([review]));
            showSuccess('reviewSuccess', form, '#reviewModal', 1400);
            renderReviews();
            return;
        }

        if (form.id === 'supportForm') {
            e.preventDefault();
            e.stopPropagation();
            form.classList.remove('was-validated');
            if (!form.checkValidity()) {
                form.classList.add('was-validated');
                return;
            }
            var msg = {
                date: new Date().toISOString(),
                name: form.elements.name.value.trim(),
                contact: form.elements.contact.value.trim(),
                message: form.elements.message.value.trim(),
                page: document.title
            };
            saveJson(KEY_MSG, loadJson(KEY_MSG).concat([msg]));
            showSuccess('supportSuccess', form, null, 2500);
            return;
        }

        if (form.id === 'adminLoginForm') {
            e.preventDefault();
            e.stopPropagation();
            var login = form.elements.login.value.trim();
            var pass = form.elements.pass.value;
            var err = document.getElementById('adminError');
            if (login === 'tutor' && pass === '111') {
                sessionStorage.setItem('tutor_admin', '1');
                if (err) { err.classList.add('d-none'); }
                showAdmin(true);
            } else if (err) {
                err.classList.remove('d-none');
            }
        }
    }, true);

    function showSuccess(id, form, modalSel, hideAfter) {
        var ok = document.getElementById(id);
        if (ok) {
            ok.classList.remove('d-none');
            setTimeout(function () { ok.classList.add('d-none'); }, 4000);
        }
        form.reset();
        form.classList.remove('was-validated');
        var subj = document.getElementById('leadSubject');
        if (subj) { fillTypes(null, null); }
        if (modalSel && window.jQuery) {
            setTimeout(function () {
                var modal = window.jQuery(modalSel);
                if (modal.length) { modal.modal('hide'); }
            }, hideAfter || 1400);
        }
    }

    // ---------- Отзывы ----------
    function renderReviews() {
        var inner = document.querySelector('#reviewCarousel .carousel-inner');
        if (!inner) { return; }
        var statics = Array.prototype.slice.call(inner.querySelectorAll('.carousel-item'));
        if (!inner.dataset.marked) {
            statics.forEach(function (el) { el.classList.add('static-review'); });
            inner.dataset.marked = '1';
        }
        inner.querySelectorAll('.carousel-item.user-review').forEach(function (el) { el.remove(); });
        loadJson(KEY_REVIEWS).slice().reverse().forEach(function (rv) {
            var item = document.createElement('div');
            item.className = 'carousel-item user-review';
            item.innerHTML = '<div class="review-slide"><p class="review-text">«' + escapeHtml(rv.text) + '»</p>' +
                '<div class="review-author">' + escapeHtml(rv.name) + (rv.subject ? ', ' + escapeHtml(rv.subject) : '') +
                '</div></div>';
            inner.insertBefore(item, inner.firstChild);
        });
        var items = inner.querySelectorAll('.carousel-item');
        var ol = document.querySelector('#reviewCarousel .carousel-indicators');
        if (ol) {
            ol.innerHTML = '';
            items.forEach(function (el, i) {
                var li = document.createElement('li');
                li.setAttribute('data-target', '#reviewCarousel');
                li.setAttribute('data-slide-to', String(i));
                if (i === 0) { li.className = 'active'; }
                ol.appendChild(li);
            });
        }
        items.forEach(function (el, i) { el.classList.toggle('active', i === 0); });
        if (window.jQuery) {
            window.jQuery('#reviewCarousel').carousel('dispose');
            window.jQuery('#reviewCarousel').carousel({ ride: 'carousel', interval: 6000 });
            window.jQuery('#reviewCarousel').carousel(0);
        }
    }
    renderReviews();

    // ---------- Виджет поддержки ----------
    var supportToggle = document.getElementById('supportToggle');
    if (supportToggle) {
        supportToggle.addEventListener('click', function () {
            var panel = document.getElementById('supportPanel');
            if (panel) { panel.classList.toggle('d-none'); }
        });
    }

    // ---------- Панель администрации ----------
    function showAdmin(on) {
        var loginBox = document.getElementById('adminLoginBox');
        var content = document.getElementById('adminContent');
        if (!loginBox || !content) { return; }
        loginBox.classList.toggle('d-none', on);
        content.classList.toggle('d-none', !on);
        if (on) { renderAdmin(); }
    }

    function renderAdmin() {
        var leads = loadJson(KEY_LEADS);
        var reviews = loadJson(KEY_REVIEWS);
        var msgs = loadJson(KEY_MSG);
        var cl = document.getElementById('cntLeads');
        var cr = document.getElementById('cntReviews');
        var cm = document.getElementById('cntMessages');
        if (cl) { cl.textContent = leads.length; }
        if (cr) { cr.textContent = reviews.length; }
        if (cm) { cm.textContent = msgs.length; }

        var lb = document.getElementById('adminLeadsBody');
        if (lb) {
            lb.innerHTML = '';
            if (!leads.length) {
                lb.innerHTML = '<tr><td colspan="9" class="text-center text-muted">Заявок пока нет.</td></tr>';
            }
            leads.slice().reverse().forEach(function (l) {
                var tr = document.createElement('tr');
                tr.innerHTML = '<td>' + formatDate(l.date) + '</td><td>' + escapeHtml(l.parent || l.name) +
                    '</td><td>' + escapeHtml(l.phone) + '</td><td>' + escapeHtml(l.email || '—') +
                    '</td><td>' + escapeHtml(l.child || '—') + '</td><td>' + escapeHtml(l.grade || '—') +
                    '</td><td>' + escapeHtml(l.subject || l.topic || '—') + '</td><td>' + escapeHtml(l.type || '—') +
                    '</td><td>' + escapeHtml(l.message || '—') + '</td>';
                lb.appendChild(tr);
            });
        }

        var rb = document.getElementById('adminReviewsBody');
        if (rb) {
            rb.innerHTML = '';
            if (!reviews.length) {
                rb.innerHTML = '<tr><td colspan="5" class="text-center text-muted">Отзывов пока нет.</td></tr>';
            }
            reviews.slice().reverse().forEach(function (rv, idx) {
                var i = reviews.length - 1 - idx;
                var tr = document.createElement('tr');
                tr.innerHTML = '<td>' + formatDate(rv.date) + '</td><td>' + escapeHtml(rv.name) +
                    '</td><td>' + escapeHtml(rv.subject || '—') + '</td><td>' + escapeHtml(rv.text) +
                    '</td><td><button type="button" class="btn btn-outline-danger btn-sm" data-del-review="' + i + '">Удалить</button></td>';
                rb.appendChild(tr);
            });
        }

        var mb = document.getElementById('adminMessagesBody');
        if (mb) {
            mb.innerHTML = '';
            if (!msgs.length) {
                mb.innerHTML = '<tr><td colspan="5" class="text-center text-muted">Сообщений пока нет.</td></tr>';
            }
            msgs.slice().reverse().forEach(function (m) {
                var tr = document.createElement('tr');
                tr.innerHTML = '<td>' + formatDate(m.date) + '</td><td>' + escapeHtml(m.name) +
                    '</td><td>' + escapeHtml(m.contact) + '</td><td>' + escapeHtml(m.message) +
                    '</td><td>' + escapeHtml(m.page || '—') + '</td>';
                mb.appendChild(tr);
            });
        }
    }

    function downloadCsv(rows, filename) {
        var csv = '\ufeff' + rows.map(function (r) {
            return r.map(function (cell) { return '"' + String(cell).replace(/"/g, '""') + '"'; }).join(';');
        }).join('\r\n');
        var blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    }

    // ---------- Кнопки панели и удаление отзывов ----------
    document.addEventListener('click', function (e) {
        if (!e.target.closest) { return; }
        var del = e.target.closest('[data-del-review]');
        if (del) {
            if (confirm('Удалить этот отзыв?')) {
                var arr = loadJson(KEY_REVIEWS);
                arr.splice(parseInt(del.getAttribute('data-del-review'), 10), 1);
                saveJson(KEY_REVIEWS, arr);
                renderReviews();
                renderAdmin();
            }
        }
        if (e.target.closest('#exportLeadsCsv')) {
            var rows = [['Дата', 'Родитель', 'Телефон', 'Email', 'Ребёнок', 'Класс', 'Направление', 'Вид занятия', 'Комментарий', 'Страница']];
            loadJson(KEY_LEADS).forEach(function (l) {
                rows.push([formatDate(l.date), l.parent || l.name || '', l.phone || '', l.email || '',
                    l.child || '', l.grade || '', l.subject || l.topic || '', l.type || '', l.message || '', l.page || '']);
            });
            downloadCsv(rows, 'tutor_leads.csv');
        }
        if (e.target.closest('#clearLeads')) {
            if (confirm('Удалить все сохранённые заявки?')) {
                saveJson(KEY_LEADS, []);
                renderAdmin();
            }
        }
        if (e.target.closest('#exportMessagesCsv')) {
            var rows2 = [['Дата', 'Имя', 'Контакт', 'Сообщение', 'Страница']];
            loadJson(KEY_MSG).forEach(function (m) {
                rows2.push([formatDate(m.date), m.name || '', m.contact || '', m.message || '', m.page || '']);
            });
            downloadCsv(rows2, 'tutor_messages.csv');
        }
        if (e.target.closest('#clearMessages')) {
            if (confirm('Удалить все сообщения поддержки?')) {
                saveJson(KEY_MSG, []);
                renderAdmin();
            }
        }
        if (e.target.closest('#adminLogout')) {
            sessionStorage.removeItem('tutor_admin');
            showAdmin(false);
        }
    });

    if (document.getElementById('adminLoginBox')) {
        showAdmin(sessionStorage.getItem('tutor_admin') === '1');
    }

    // ---------- Мелкие интерактивы ----------
    document.addEventListener('click', function (e) {
        var link = e.target.closest && e.target.closest('#mainNav .nav-link');
        if (!link) { return; }
        var collapse = document.getElementById('mainNav');
        if (collapse && collapse.classList.contains('show') && window.jQuery) {
            window.jQuery(collapse).collapse('hide');
        }
    });

    window.addEventListener('storage', function (e) {
        if (!e || e.key === KEY_REVIEWS) { renderReviews(); }
        if (!e || e.key === KEY_LEADS || e.key === KEY_MSG) { renderAdmin(); }
    });
})();
