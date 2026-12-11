import {
    getSponsorCopy,
    getSponsorLogoUrl,
} from '../../shared/helpers/sponsors';

// sponsor data is set as text and attributes only, never as markup
export const createSponsorCard = (sponsor) => {
    const card = createElem('div', 'sponsor-card');

    const logoUrl = getSponsorLogoUrl(sponsor);
    if (logoUrl) {
        const logo = createElem('img', 'sponsor-logo');
        logo.src = logoUrl;
        logo.alt = '';
        card.append(logo);
    }

    const copy = getSponsorCopy(sponsor, 'sponsorsPage');
    const text = createElem('div', 'sponsor-text');
    text.append(
        createElem('div', 'sponsor-name', copy.name),
        createElem('div', 'sponsor-line', copy.subline)
    );

    const link = createElem('a', 'sponsor-link', getDomain(sponsor));
    link.append(createExternalIcon());
    link.href = sponsor.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';

    card.append(text, link);

    return card;
};

const createExternalIcon = () => {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'sponsor-link-icon');
    svg.setAttribute('viewBox', '0 0 10 10');
    svg.setAttribute('aria-hidden', 'true');

    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', 'M3 1h6v6M9 1 1 9');
    svg.append(path);

    return svg;
};

const createElem = (tag, className, text = null) => {
    const elem = document.createElement(tag);
    elem.className = className;
    if (text != null) {
        elem.textContent = text;
    }

    return elem;
};

const getDomain = (sponsor) => {
    if (sponsor.domain) {
        return sponsor.domain;
    }

    try {
        return new URL(sponsor.url).hostname;
    } catch {
        return sponsor.name;
    }
};
