import { getSyncStorage, setSyncStorage } from '../../shared/storage';

const PAGES = ['faceit', 'steam', 'sponsors', 'settings'];

export const initPages = () => {
    let page = getSyncStorage('popupPage');
    if (process.env.NODE_ENV === 'development') {
        const shotPage = new URLSearchParams(location.search).get('screenshot');
        if (PAGES.includes(shotPage)) {
            page = shotPage;
            document.getElementById('build-tag').hidden = true;
        }
    }
    showPage(PAGES.includes(page) ? page : PAGES[0]);

    document.querySelectorAll('.nav-btn').forEach((btn) => {
        btn.addEventListener('click', onNavClick);
    });
};

const onNavClick = (e) => {
    const page = e.currentTarget.dataset.page;
    if (!PAGES.includes(page)) {
        return;
    }

    showPage(page);
    setSyncStorage('popupPage', page);
};

const showPage = (page) => {
    document.querySelectorAll('.page').forEach((elem) => {
        elem.classList.toggle('page-active', elem.dataset.page === page);
    });
    document.querySelectorAll('.nav-btn').forEach((btn) => {
        const isActive = btn.dataset.page === page;

        btn.classList.toggle('nav-btn-active', isActive);
        if (isActive) {
            btn.setAttribute('aria-current', 'page');
        } else {
            btn.removeAttribute('aria-current');
        }
    });
};
