const allCollapsibleUls = document.querySelectorAll('ul ul');
let foldingStateChanged = false;

function isCollapsibleUl(elt) {
    return [].indexOf.call(allCollapsibleUls, elt) !== -1;
}

function findHashA() {
    const hash = location.hash.slice(1);
    if (hash.length === 0) {
	return null;
    }

    const nameFirefox = hash.split("/").map(decodeURIComponent).join("/");
    const nameChrome = hash;
    const eltsFF = document.getElementsByName(nameFirefox);
    const eltsChrome = document.getElementsByName(nameChrome);
    if (eltsFF.length > 0) {
	return eltsFF[0];
    } else if (eltsChrome.length > 0) {
	return eltsChrome[0];
    }
}

function toLi(elt) {
    while (elt.tagName !== 'LI') {
	elt = elt.parentElement;
    }
    return elt;
}

function aToUl(aElt) {
    return toLi(aElt).querySelector('ul');
}

function ulToA(ulElt) {
    return toLi(ulElt).querySelector('a');
}

function parentUl(ulElt) {
    let curElt = ulElt.parentElement;
    while (curElt !== document.body && !isCollapsibleUl(curElt)) {
	curElt = curElt.parentElement;
    }
    return isCollapsibleUl(curElt) && curElt;
}

function updateFolderIcon(ulElt) {
    const li = toLi(ulElt);
    if (isUlShown(ulElt)) {
	li.classList.add('li-folder-open');
    } else {
	li.classList.remove('li-folder-open');
    }
}

function hideUl(ulElt) {
    foldingStateChanged = true;
    ulElt.classList.add("hidden");
    updateFolderIcon(ulElt);
}

function showUl(ulElt) {
    foldingStateChanged = true;
    ulElt.classList.remove('hidden');
    updateFolderIcon(ulElt);
}

function toggleUl(ulElt) {
    foldingStateChanged = true;
    ulElt.classList.toggle('hidden');
    updateFolderIcon(ulElt);
}

function isUlShown(ulElt) {
    return !ulElt.classList.contains('hidden');
}

function linkClickedHandler(event) {
    toggleUl(aToUl(event.target));
}

function setupLink(ulElt) {
    const elt = ulToA(ulElt);
    if (elt.tagName === "A" && !elt.href) {
	elt.href = "javascript:void(0)";
	elt.addEventListener("click", linkClickedHandler);
    }
}

function hideAll() {
    [].forEach.call(allCollapsibleUls, hideUl);
}

function showAll() {
    [].forEach.call(allCollapsibleUls, showUl);
}

function checkCheckbox(el) {
    el.checked = true;
}

function normalizedPath() {
    const hasTrailingSlash = location.pathname.slice(-1) === '/';
    return location.pathname.slice(1 /*leading slash*/) + (hasTrailingSlash ? '' : '/');
}

function isFoldablePage() {
    // config:
    // BACKLOG it would be nice to allow a greater number of unfolded lis on the index/car selection pages, or even better, choose to fold on a per-ul basis rather than a whole-page basis
    const numCarPathParts = 1;
    const maxUnfoldedLis = 20;

    return normalizedPath().slice(0, -1).split('/').length > numCarPathParts
	&& document.getElementsByTagName('li').length > maxUnfoldedLis;
}

function saveState() {
    const foldingState = foldingStateChanged

	  ? [].map.call(allCollapsibleUls, isUlShown)
	  .map(c => c ? '1' : '0')
	  .join('')

	  : null;

    const state = {
	lastHash: location.hash,
	folding: foldingState,
	scrollY: window.scrollY,
    };
    sessionStorage.setItem(normalizedPath(), JSON.stringify(state));
}

function restoreState() {
    const stateStr = sessionStorage.getItem(normalizedPath());
    if (stateStr) {
	const state = JSON.parse(stateStr);
	if (state.folding) {
	    state.folding.split('').forEach((ch, i) => {
		if (ch === '1') {
		    showUl(allCollapsibleUls[i]);
		}  else if (ch === '0') {
		    hideUl(allCollapsibleUls[i]);
		} else {
		    console.error('Illegal state');
		    sessionStorage.removeItem(normalizedPath());
		}
	    });
	}
	state.alreadySeenHash = location.hash === state.lastHash;
	if (state.alreadySeenHash) {
	    window.scroll(window.scrollX, state.scrollY);
	}
	return state;
    }
    return false;
}

function main() {
    if (!isFoldablePage()) {
	if (document.getElementById('expand-all')) {
	    document.getElementById('expand-all').classList.add('hidden');
	    document.getElementById('collapse-all').classList.add('hidden');
	}
	[].forEach.call(allCollapsibleUls, elt => toLi(elt).classList.add('li-folder-open'));
	return;
    }

    [].forEach.call(allCollapsibleUls, setupLink);
    window.addEventListener('beforeunload', saveState);
    if (document.getElementById("expand-all")) {
	document.getElementById("expand-all").addEventListener("click", showAll);
	document.getElementById("collapse-all").addEventListener("click", hideAll);
    }

    const restoredState = restoreState();
    if (!(restoredState && restoredState.folding)) {
	hideAll();
        // lemon hack: if first link is quick lookups, open it
        if (allCollapsibleUls.length > 0) {
            const firstA = ulToA(allCollapsibleUls[0]);
            if (firstA && firstA.textContent === "Quick Lookups") {
                showUl(allCollapsibleUls[0]);
            }
        }
    }

    const hashA = findHashA();
    if (hashA) {
	const hashUl = aToUl(hashA);
	let hashUlParent = hashUl;
	while (hashUlParent) {
	    showUl(hashUlParent);
	    hashUlParent = parentUl(hashUlParent);
	}
	toLi(hashA).classList.add("selected");
	if (!restoredState.alreadySeenHash) {
	    hashA.scrollIntoView();
	    window.scrollY -= 50;
	}
    }

    foldingStateChanged = false;
}

main();

/* =====================================================================
   Docs layout (Material for MkDocs style): header, tabs, left nav,
   right table of contents, footer, page search and dark mode.
   Built from each page's existing header, so no page needs editing.
   ===================================================================== */
(function buildDocsLayout() {
    const script = document.currentScript || document.querySelector('script[src$="script.js"]');
    const base = script ? script.src.replace(/script\.js(\?.*)?$/, '') : '';
    const oldHeader = document.querySelector('body > .header');
    const oldFooter = document.querySelector('body > .footer');
    const main = document.querySelector('body > .main');
    if (!main) return;

    const ICONS = {
        logo: 'M19 2l-5 4.5v11l5-4.5V2M6.5 5C4.55 5 2.45 5.4 1 6.5v14.66c0 .25.25.5.5.5.1 0 .15-.07.25-.07 1.35-.65 3.3-1.09 4.75-1.09 1.95 0 4.05.4 5.5 1.5 1.35-.85 3.8-1.5 5.5-1.5 1.65 0 3.35.31 4.75 1.06.1.05.15.03.25.03.25 0 .5-.25.5-.5V6.5c-.6-.45-1.25-.75-2-1V19c-1.1-.35-2.3-.5-3.5-.5-1.7 0-4.15.65-5.5 1.5V6.5C10.55 5.4 8.45 5 6.5 5Z',
        menu: 'M3 6h18v2H3V6m0 5h18v2H3v-2m0 5h18v2H3v-2Z',
        search: 'M9.5 3A6.5 6.5 0 0 1 16 9.5c0 1.61-.59 3.09-1.56 4.23l.27.27h.79l5 5-1.5 1.5-5-5v-.79l-.27-.27A6.52 6.52 0 0 1 9.5 16 6.5 6.5 0 0 1 3 9.5 6.5 6.5 0 0 1 9.5 3m0 2C7 5 5 7 5 9.5S7 14 9.5 14 14 12 14 9.5 12 5 9.5 5Z',
        contrast: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20m0 2v16a8 8 0 0 1 0-16Z',
        left: 'M20 11v2H8l5.5 5.5-1.42 1.42L4.16 12l7.92-7.92L13.5 5.5 8 11h12Z',
        right: 'M4 11v2h12l-5.5 5.5 1.42 1.42L19.84 12l-7.92-7.92L10.5 5.5 16 11H4Z'
    };

    function el(tag, attrs, children) {
        const e = document.createElement(tag);
        for (const k in (attrs || {})) {
            if (k === 'text') e.textContent = attrs[k];
            else if (k === 'class') e.className = attrs[k];
            else e.setAttribute(k, attrs[k]);
        }
        (children || []).forEach(c => c && e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c));
        return e;
    }
    function icon(name) {
        const span = el('span', { class: 'md-icon', 'aria-hidden': 'true' });
        span.innerHTML = '<svg viewBox="0 0 24 24"><path d="' + ICONS[name] + '"/></svg>';
        return span;
    }
    function samePage(href) {
        const a = new URL(href, location.href), b = new URL(location.href);
        return a.pathname.replace(/\/index\.html$/, '/') === b.pathname.replace(/\/index\.html$/, '/') && !a.hash;
    }

    /* --- color scheme (remembered between pages) --- */
    const root = document.documentElement;
    let savedScheme = null;
    try { savedScheme = localStorage.getItem('md-color-scheme'); } catch (e) {}
    if (savedScheme) root.setAttribute('data-md-color-scheme', savedScheme);

    /* --- read the page's breadcrumbs: Home > Make > Year > Car > section... > page --- */
    const crumbs = oldHeader ? [].map.call(oldHeader.querySelectorAll('.breadcrumb-part'),
        a => ({ title: a.textContent.trim(), href: a.href })) : [];
    const car = crumbs[3] || { title: 'Camry L4-2.4L (2AZ-FXE) Hybrid', href: base + 'index.html' };
    const trail = crumbs.slice(4);
    const h1 = main.querySelector('h1');
    const pageTitle = h1 ? h1.textContent.trim() : document.title;
    const isHome = samePage(base + 'index.html') || samePage(base + 'pages/1.html');

    const sections = [
        { title: 'Home', href: base + 'index.html', match: () => isHome },
        { title: 'Repair and Diagnosis', href: base + 'pages/2.html', match: () => trail.some(c => /\/pages\/2\.html/.test(c.href)) },
        { title: 'Parts and Labor', href: base + 'pages/3.html', match: () => trail.some(c => /\/pages\/3\.html/.test(c.href)) },
        { title: 'PDF Documents', href: base + 'index.html#pdf-documents', match: () => false }
    ];

    /* --- header --- */
    const searchInput = el('input', { class: 'md-search__input', type: 'search', placeholder: 'Search this page', 'aria-label': 'Search this page', autocomplete: 'off' });
    const menuBtn = el('button', { class: 'md-header__button md-header__menu', 'aria-label': 'Open navigation', title: 'Navigation' }, [icon('menu')]);
    const schemeBtn = el('button', { class: 'md-header__button', 'aria-label': 'Toggle dark mode', title: 'Toggle dark mode' }, [icon('contrast')]);
    const header = el('header', { class: 'md-header' }, [
        el('div', { class: 'md-header__inner' }, [
            menuBtn,
            el('a', { class: 'md-header__button', href: base + 'index.html', 'aria-label': 'Home', title: 'Home' }, [icon('logo')]),
            el('div', { class: 'md-header__title' }, [
                el('a', { href: base + 'index.html', text: '2007 Toyota Camry Hybrid' }),
                isHome ? null : el('span', { class: 'md-header__topic-sub', text: pageTitle })
            ]),
            schemeBtn,
            el('div', { class: 'md-search', role: 'search' }, [searchInput, el('span', { class: 'md-search__icon' }, [icon('search')])]),
            el('a', { class: 'md-source', href: base + 'about.html', title: 'About LEMON Manuals' }, [
                el('div', {}, [el('div', { class: 'md-source__repo', text: 'LEMON Manuals' }), el('div', { class: 'md-source__facts', text: 'Service manual' })])
            ])
        ])
    ]);

    /* --- tabs --- */
    const tabs = el('nav', { class: 'md-tabs', 'aria-label': 'Tabs' }, [
        el('ul', { class: 'md-tabs__list' }, sections.map(s => el('li', { class: 'md-tabs__item' }, [
            el('a', { class: 'md-tabs__link' + (s.match() ? ' md-tabs__link--active' : ''), href: s.href, text: s.title })
        ])))
    ]);

    /* --- left navigation: sections, with the current page's trail nested under its section --- */
    function navLink(title, href, extra) {
        return el('a', { class: 'md-nav__link' + (extra ? ' ' + extra : ''), href: href, text: title });
    }
    let trailList = null;
    const sectionTrail = trail.slice(1); // drop the section itself
    if (sectionTrail.length) {
        let list = trailList = el('ul', { class: 'md-nav__list' });
        sectionTrail.forEach((c, i) => {
            const last = i === sectionTrail.length - 1;
            const li = el('li', { class: 'md-nav__item' }, [navLink(c.title, c.href, last ? 'md-nav__link--active' : '')]);
            list.appendChild(li);
            if (!last) { const sub = el('ul', { class: 'md-nav__list' }); li.appendChild(sub); list = sub; }
        });
    }
    const primaryNav = el('nav', { class: 'md-nav', 'aria-label': 'Navigation' }, [
        el('span', { class: 'md-nav__title', text: car.title }),
        el('ul', { class: 'md-nav__list' }, sections.map(s => {
            const active = s.match();
            const onSection = active && trail.length === 1;
            return el('li', { class: 'md-nav__item' }, [
                navLink(s.title, s.href, (active ? 'md-nav__link--section' : '') + ((onSection || (s.title === 'Home' && isHome)) ? ' md-nav__link--active' : '')),
                active && s.title !== 'Home' ? trailList : null
            ]);
        }))
    ]);
    const sidebarPrimary = el('div', { class: 'md-sidebar md-sidebar--primary' }, [primaryNav]);

    /* --- right table of contents: headings, else the top-level folders --- */
    const tocItems = [];
    const slug = t => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const headings = main.querySelectorAll('h2, h3');
    if (headings.length) {
        const used = {};
        const hasH2 = !!main.querySelector('h2');
        [].forEach.call(headings, h => {
            const t = h.textContent.trim();
            if (!h.id) {
                let id = slug(t) || 'section';
                while (used[id] || document.getElementById(id)) id += '-1';
                h.id = id;
            }
            used[h.id] = true;
            h.appendChild(el('a', { class: 'headerlink', href: '#' + h.id, title: 'Permanent link', text: '¶' }));
            tocItems.push({ title: t, target: h, level: h.tagName === 'H3' && hasH2 ? 2 : 1 });
        });
    } else {
        const topUl = main.querySelector(':scope > ul');
        if (topUl) [].forEach.call(topUl.children, li => {
            const a = li.querySelector(':scope > a');
            const folder = li.querySelector(':scope > ul');
            if (a && folder) tocItems.push({ title: a.textContent.trim(), target: li, folder: folder, level: 1 });
        });
    }
    const sidebarSecondary = el('div', { class: 'md-sidebar md-sidebar--secondary' });
    if (tocItems.length) {
        const list = el('ul', { class: 'md-nav__list' });
        let lastTop = null;
        tocItems.forEach(item => {
            const a = navLink(item.title, item.target.id ? '#' + item.target.id : 'javascript:void(0)');
            item.link = a;
            if (item.folder) a.addEventListener('click', ev => {
                ev.preventDefault();
                if (typeof showUl === 'function') showUl(item.folder);
                item.target.scrollIntoView({ behavior: 'smooth' });
            });
            const li = el('li', { class: 'md-nav__item' }, [a]);
            if (item.level === 2 && lastTop) {
                let sub = lastTop.querySelector('ul');
                if (!sub) { sub = el('ul', { class: 'md-nav__list' }); lastTop.appendChild(sub); }
                sub.appendChild(li);
            } else { list.appendChild(li); lastTop = li; }
        });
        sidebarSecondary.appendChild(el('nav', { class: 'md-nav', 'aria-label': 'Table of contents' }, [
            el('span', { class: 'md-nav__title', text: 'Table of contents' }), list
        ]));
    }

    /* --- breadcrumbs above the title --- */
    if (!isHome && trail.length) {
        const bc = el('ol', { class: 'md-breadcrumbs', 'aria-label': 'Breadcrumbs' },
            [{ title: 'Home', href: base + 'index.html' }].concat(trail.slice(0, -1))
                .map(c => el('li', {}, [el('a', { href: c.href, text: c.title })])));
        main.insertBefore(bc, main.firstChild);
    }

    /* --- footer: previous (parent) / next (first linked page below) + meta --- */
    const parent = isHome ? null : (trail.length > 1 ? trail[trail.length - 2] : { title: 'Home', href: base + 'index.html' });
    let next = null;
    if (isHome) next = sections[1];
    else {
        const firstChild = main.querySelector(':scope > ul a[href]:not([href^="javascript"])');
        if (firstChild) next = { title: firstChild.textContent.trim(), href: firstChild.href };
    }
    function footerLink(item, dir) {
        if (!item) return null;
        return el('a', { class: 'md-footer__link md-footer__link--' + dir, href: item.href, rel: dir }, [
            icon(dir === 'prev' ? 'left' : 'right'),
            el('div', {}, [el('span', { class: 'md-footer__direction', text: dir === 'prev' ? 'Previous' : 'Next' }), el('div', { class: 'md-footer__title', text: item.title })])
        ]);
    }
    const metaLinks = oldFooter ? [].slice.call(oldFooter.childNodes).map(n => n.cloneNode(true)) : [];
    const footer = el('footer', { class: 'md-footer' }, [
        (parent || next) ? el('nav', { class: 'md-footer__inner', 'aria-label': 'Footer' }, [footerLink(parent, 'prev'), footerLink(next, 'next')]) : null,
        el('div', { class: 'md-footer-meta' }, [el('div', { class: 'md-footer-meta__inner' }, [
            el('div', {}, metaLinks),
            el('div', { text: 'Docs theme inspired by Material for MkDocs' })
        ])])
    ]);

    /* --- assemble --- */
    const content = el('article', { class: 'md-content' });
    const container = el('div', { class: 'md-container' }, [
        el('div', { class: 'md-grid' }, [sidebarPrimary, content, sidebarSecondary])
    ]);
    const overlay = el('div', { class: 'md-overlay' });
    const topBtn = el('button', { class: 'md-top', type: 'button' }, [icon('left'), 'Back to top']);
    document.body.insertBefore(header, document.body.firstChild);
    header.after(tabs, container);
    content.appendChild(main);
    document.body.append(footer, overlay, topBtn);
    document.body.classList.add('md-ready');

    /* --- behaviour --- */
    schemeBtn.addEventListener('click', () => {
        const scheme = root.getAttribute('data-md-color-scheme') === 'slate' ? 'default' : 'slate';
        root.setAttribute('data-md-color-scheme', scheme);
        try { localStorage.setItem('md-color-scheme', scheme); } catch (e) {}
    });
    menuBtn.addEventListener('click', () => document.body.classList.add('md-drawer-open'));
    overlay.addEventListener('click', () => document.body.classList.remove('md-drawer-open'));
    topBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

    let lastY = window.scrollY;
    window.addEventListener('scroll', () => {
        const y = window.scrollY;
        topBtn.classList.toggle('md-top--visible', y > 400 && y < lastY);
        lastY = y;
        // highlight the section currently in view in the table of contents
        let current = null;
        tocItems.forEach(item => { if (item.target.offsetParent && item.target.getBoundingClientRect().top < 160) current = item; });
        tocItems.forEach(item => item.link.classList.toggle('md-nav__link--active', item === current));
    }, { passive: true });

    /* page search: filters the manual's tree lists; on text pages, Enter finds in page */
    const lis = main.querySelectorAll('li');
    const emptyMsg = el('p', { class: 'md-search-empty hidden', text: 'No matching entries on this page.' });
    main.appendChild(emptyMsg);
    let savedFolding = null;
    function runFilter(q) {
        q = q.trim().toLowerCase();
        if (!lis.length) return;
        if (q.length < 2) {
            [].forEach.call(lis, li => li.classList.remove('hidden', 'md-search-hit'));
            emptyMsg.classList.add('hidden');
            if (savedFolding) { savedFolding.forEach(s => s[1] ? showUl(s[0]) : hideUl(s[0])); savedFolding = null; }
            return;
        }
        if (!savedFolding && allCollapsibleUls.length) {
            savedFolding = [].map.call(allCollapsibleUls, ul => [ul, isUlShown(ul)]);
            [].forEach.call(allCollapsibleUls, showUl);
        }
        let any = false;
        [].forEach.call(lis, li => { li.classList.add('hidden'); li.classList.remove('md-search-hit'); });
        [].forEach.call(lis, li => {
            const a = li.querySelector(':scope > a');
            const own = (a ? a.textContent : li.textContent).toLowerCase();
            if (own.indexOf(q) === -1) return;
            any = true;
            li.classList.add('md-search-hit');
            for (let p = li; p && p !== main; p = p.parentElement) if (p.tagName === 'LI') p.classList.remove('hidden');
            li.querySelectorAll('li').forEach(c => c.classList.remove('hidden'));
        });
        emptyMsg.classList.toggle('hidden', any);
    }
    searchInput.addEventListener('input', () => runFilter(searchInput.value));
    searchInput.addEventListener('keydown', ev => {
        if (ev.key === 'Enter' && !lis.length && searchInput.value && window.find) window.find(searchInput.value);
        if (ev.key === 'Escape') { searchInput.value = ''; runFilter(''); searchInput.blur(); }
    });
    document.addEventListener('keydown', ev => {
        const tag = document.activeElement && document.activeElement.tagName;
        if ((ev.key === '/' || ev.key === 's') && !ev.ctrlKey && !ev.metaKey && !/INPUT|TEXTAREA|SELECT/.test(tag)) {
            ev.preventDefault();
            searchInput.focus();
        }
    });
})();
