/* ============================================================
   Portfolio behaviour layer.
   Progressive enhancement only — every page is readable without JS.
   ============================================================ */
(function () {
    'use strict';

    var $  = function (s, r) { return (r || document).querySelector(s); };
    var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

    /* ---------- current year ---------- */
    var yr = $('#year');
    if (yr) yr.textContent = String(new Date().getFullYear());

    /* ---------- home: card contacts mirror the project tiles ---------- */
    (function () {
        var fingers = $$('#fingers a');
        var tiles = $$('#tiles .tile[data-n]');
        var read = $('#biz-read');
        if (!fingers.length || !read) return;

        var rest = $('span', read);
        var name = document.createElement('span');
        name.hidden = true;
        read.appendChild(name);

        function light(n) {
            fingers.forEach(function (f, i) { f.classList.toggle('is-on', i === n); });
            tiles.forEach(function (t, i) { t.classList.toggle('is-lit', i === n); });
            name.textContent = n < 0 ? '' : $('h3', tiles[n]).textContent;
            name.hidden = n < 0;
            rest.hidden = n >= 0;
        }
        fingers.concat(tiles).forEach(function (el) {
            var n = Number(el.getAttribute('data-n'));
            el.addEventListener('pointerenter', function () { light(n); });
            el.addEventListener('pointerleave', function () { light(-1); });
            el.addEventListener('focusin', function () { light(n); });
            el.addEventListener('focusout', function () { light(-1); });
        });

        /* filter by kind; contacts of hidden projects go dark */
        var list = $('#tiles');
        var buttons = $$('[data-filter]');
        buttons.forEach(function (b) {
            b.addEventListener('click', function () {
                var kind = b.getAttribute('data-filter');
                buttons.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
                list.classList.toggle('is-filtered', kind !== 'all');
                tiles.forEach(function (t, i) {
                    var off = kind !== 'all' && t.getAttribute('data-cat') !== kind;
                    t.hidden = off;
                    fingers[i].classList.toggle('is-off', off);
                });
            });
        });
    })();

    /* ---------- home: flip the card to its QR side ---------- */
    (function () {
        var btn = $('#flip'), card = $('#biz');
        if (!btn || !card) return;
        btn.addEventListener('click', function () {
            var on = card.classList.toggle('is-flipped');
            btn.setAttribute('aria-pressed', String(on));
            $('#biz-front').inert = on;
            $('#biz-back').inert = !on;
        });
    })();

    /* ---------- in-page subnav scrollspy ---------- */
    (function () {
        var links = $$('.subnav a[href^="#"]');
        if (!links.length || !('IntersectionObserver' in window)) return;

        var map = {};
        var targets = links.map(function (a) {
            var el = document.getElementById(a.getAttribute('href').slice(1));
            if (el) map[el.id] = a;
            return el;
        }).filter(Boolean);

        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (e) {
                if (!e.isIntersecting) {
                    if (map[e.target.id]) map[e.target.id].classList.remove('is-active');
                    return;
                }
                links.forEach(function (a) { a.classList.remove('is-active'); });
                if (map[e.target.id]) map[e.target.id].classList.add('is-active');
            });
        }, { rootMargin: '-30% 0px -60% 0px' });

        targets.forEach(function (t) { io.observe(t); });
    })();

    /* ---------- gallery lightbox ---------- */
    (function () {
        var figs = $$('.gal figure');
        if (!figs.length) return;

        var lb = document.createElement('div');
        lb.className = 'lb';
        lb.setAttribute('role', 'dialog');
        lb.setAttribute('aria-modal', 'true');
        lb.innerHTML =
            '<button class="lb-close" type="button" aria-label="Close"><svg><use href="#i-close"></use></svg></button>' +
            '<button class="lb-nav" data-dir="prev" type="button" aria-label="Previous"><svg><use href="#i-chev-l"></use></svg></button>' +
            '<button class="lb-nav" data-dir="next" type="button" aria-label="Next"><svg><use href="#i-chev-r"></use></svg></button>' +
            '<div><img alt=""><div class="lb-cap"></div></div>';
        document.body.appendChild(lb);

        var img = $('img', lb), cap = $('.lb-cap', lb);
        var idx = 0, lastFocus = null;

        var shots = figs.map(function (f) {
            var im = $('img', f);
            return { src: im.getAttribute('src'), alt: im.getAttribute('alt') || '' };
        });

        function show(n) {
            idx = (n + shots.length) % shots.length;
            img.src = shots[idx].src;
            img.alt = shots[idx].alt;
            var fc = $('figcaption', figs[idx]);
            cap.textContent = (fc ? fc.textContent : '') + ' (' + (idx + 1) + ' / ' + shots.length + ')';
        }
        function open(n) {
            lastFocus = document.activeElement;
            show(n);
            lb.classList.add('is-open');
            document.body.style.overflow = 'hidden';
            $('.lb-close', lb).focus();
        }
        function close() {
            lb.classList.remove('is-open');
            document.body.style.overflow = '';
            if (lastFocus) lastFocus.focus();
        }

        figs.forEach(function (f, n) {
            f.setAttribute('tabindex', '0');
            f.setAttribute('role', 'button');
            f.addEventListener('click', function () { open(n); });
            f.addEventListener('keydown', function (e) {
                if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(n); }
            });
        });

        lb.addEventListener('click', function (e) {
            var nav = e.target.closest('.lb-nav');
            if (nav) { show(idx + (nav.dataset.dir === 'next' ? 1 : -1)); return; }
            if (e.target.closest('.lb-close') || e.target === lb) close();
        });
        document.addEventListener('keydown', function (e) {
            if (!lb.classList.contains('is-open')) return;
            if (e.key === 'Escape') close();
            if (e.key === 'ArrowRight') show(idx + 1);
            if (e.key === 'ArrowLeft') show(idx - 1);
        });
        document.addEventListener('i18n:change', function () {
            if (lb.classList.contains('is-open')) show(idx);
        });
    })();

    /* ---------- command palette ---------- */
    (function () {
        var box = $('#cmdk');
        if (!box) return;

        var input = $('#cmdk-input');
        var list  = $('#cmdk-list');
        var base  = location.pathname.replace(/[^/]*$/, '');

        var ITEMS = [
            { uk: "Головна", en: "Home", kind: "сторінка", kindEn: "page", href: "index.html" },
            { uk: "Чумацький Шлях", en: "Chumatskyi Shliakh", kind: "Космічна стратегія", kindEn: "Space strategy", href: "space.html" },
            { uk: "ОСББ «Успіх-25»", en: "Uspih-25 HOA", kind: "Застосунок для ОСББ", kindEn: "App for housing associations", href: "uspih25.html" },
            { uk: "PENTAPOLIS", en: "PENTAPOLIS", kind: "Містобудівний симулятор", kindEn: "City-building simulator", href: "pentapolis.html" },
            { uk: "Umbra", en: "Umbra", kind: "Медіатека", kindEn: "Media library", href: "umbra.html" },
            { uk: "Монітор розрахунків", en: "Payments Monitor", kind: "Робоче місце аналітика", kindEn: "Analyst workspace", href: "spendings.html" },
            { uk: "UABankSim", en: "UABankSim", kind: "Банківський симулятор", kindEn: "Banking simulator", href: "uabank.html" },
            { uk: "CodeQuest", en: "CodeQuest", kind: "Гра, що вчить JavaScript", kindEn: "A game that teaches JavaScript", href: "codequest.html" },
            { uk: "UABiz", en: "UABiz", kind: "Економічний симулятор", kindEn: "Economic simulator", href: "uabiz.html" },
            { uk: "Grand Strategy", en: "Grand Strategy", kind: "Політичний симулятор", kindEn: "Political simulator", href: "politics.html" },
            { uk: "Stormhawk", en: "Stormhawk", kind: "Вертолітний бойовик", kindEn: "Helicopter action game", href: "stormhawk.html" },
            { uk: "Журнал протоколів", en: "Minutes Journal", kind: "MCP-сервер для Claude", kindEn: "MCP server for Claude", href: "protocols.html" },
            { uk: "Kaboom Sandbox", en: "Kaboom Sandbox", kind: "Фізична пісочниця", kindEn: "Physics sandbox", href: "kaboom.html" },
            { uk: "Minecraft-сервер", en: "Minecraft server", kind: "Ігровий сервер", kindEn: "Game server", href: "minecraft.html" },
            { uk: "LightOff", en: "LightOff", kind: "Telegram-бот", kindEn: "Telegram bot", href: "lightoff.html" },
            { uk: "Одеса: Контур", en: "Odesa: Kontur", kind: "Сюжетна стратегія", kindEn: "Story strategy", href: "odesa.html" },
            { uk: "TikTakToe", en: "TikTakToe", kind: "Мережева гра", kindEn: "Online game", href: "tiktaktoe.html" },
            { uk: "Аудит закупівель ЄІБ", en: "EIB Procurement Audit", kind: "Юридичний аудит", kindEn: "Legal audit", href: "eib.html" },
            { uk: "Хроніки влади", en: "Chronicles of Power", kind: "Сюжетна гра на мовній моделі", kindEn: "Story game on a language model", href: "chronicles.html" },
            { uk: "PsyKovalenko", en: "PsyKovalenko", kind: "Сайт психологині", kindEn: "Psychologist’s website", href: "psy.html" },
            { uk: "Про мене", en: "About", kind: "розділ", kindEn: "section", href: "index.html#about" },
            { uk: "GitHub", en: "GitHub", kind: "зовнішнє", kindEn: "external", href: "https://github.com/kovalenkoserhii2107-maker", ext: true },
            { uk: "LinkedIn", en: "LinkedIn", kind: "зовнішнє", kindEn: "external", href: "https://www.linkedin.com/in/serhii-kovalenko-1145b8141/", ext: true }
        ];

        var view = [], sel = 0;

        function lang() { return document.documentElement.lang === 'en' ? 'en' : 'uk'; }

        function render(q) {
            var L = lang();
            var needle = (q || '').trim().toLowerCase();
            view = ITEMS.filter(function (it) {
                if (!needle) return true;
                return (it.uk + ' ' + it.en + ' ' + it.kind + ' ' + it.kindEn).toLowerCase().indexOf(needle) > -1;
            });
            sel = 0;

            if (!view.length) {
                list.innerHTML = '<li class="cmdk-empty">' + (L === 'en' ? 'Nothing found' : 'Нічого не знайдено') + '</li>';
                return;
            }
            list.innerHTML = view.map(function (it, i) {
                var kind = L === 'en' ? (it.kindEn || it.kind) : it.kind;
                var href = it.ext ? it.href : base + it.href;
                return '<li role="option" aria-selected="' + (i === 0) + '">' +
                       '<a href="' + href + '"' + (it.ext ? ' target="_blank" rel="noopener"' : '') + '>' +
                       '<span>' + it[L] + '</span><span class="k">' + kind + '</span></a></li>';
            }).join('');
        }

        function move(step) {
            var opts = $$('li[role="option"]', list);
            if (!opts.length) return;
            opts[sel].setAttribute('aria-selected', 'false');
            sel = (sel + step + opts.length) % opts.length;
            opts[sel].setAttribute('aria-selected', 'true');
            opts[sel].scrollIntoView({ block: 'nearest' });
        }

        function open() {
            render('');
            input.value = '';
            box.classList.add('is-open');
            document.body.style.overflow = 'hidden';
            input.focus();
        }
        function close() {
            box.classList.remove('is-open');
            document.body.style.overflow = '';
        }

        $$('[data-cmdk-open]').forEach(function (b) { b.addEventListener('click', open); });
        input.addEventListener('input', function () { render(input.value); });

        box.addEventListener('click', function (e) { if (e.target === box) close(); });

        document.addEventListener('keydown', function (e) {
            var openCombo = (e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey);
            if (openCombo) { e.preventDefault(); box.classList.contains('is-open') ? close() : open(); return; }
            if (!box.classList.contains('is-open')) return;
            if (e.key === 'Escape') { e.preventDefault(); close(); }
            else if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
            else if (e.key === 'Enter') {
                var a = $('li[aria-selected="true"] a', list);
                if (a) { e.preventDefault(); a.click(); }
            }
        });

        document.addEventListener('i18n:change', function () {
            if (box.classList.contains('is-open')) render(input.value);
        });
    })();

})();
