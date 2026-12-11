import { EXTENSION_NAME } from '../constants';
import {
    getAdLabel,
    getSponsorCopy,
    getSponsorLogoUrl,
} from '../helpers/sponsors';

const P = `${EXTENSION_NAME}-sponsor`;
const STYLE_ID = `${P}-styling`;
const VARIANTS = { matchroom: 'faceitMatchroom', profile: 'faceitProfile' };

const SPONSOR_CSS = `
a.${P} {
    box-sizing: border-box;
    container-type: inline-size;
    display: grid;
    grid-template-columns: 42px minmax(0, 1fr) auto;
    grid-template-rows: 18px 4px 13px 16px 13px;
    column-gap: 10px;
    width: 100%;
    max-width: 100%;
    height: 78px;
    margin: 0;
    padding: 6px 10px;
    overflow: hidden;
    color: inherit;
    font-family: inherit;
    font-style: normal;
    letter-spacing: normal;
    text-align: start;
    text-decoration: none;
    text-transform: none;
    background: #141519;
    border: 1px solid #2b2d35;
    border-radius: 6px;
    cursor: pointer;
}
a.${P}:hover {
    background: #191a1f;
}
a.${P}:focus-visible {
    outline: 2px solid #c6c9d2;
    outline-offset: 1px;
}
a.${P}--matchroom {
    margin: 32px 0 0;
}
a.${P}--profile {
    margin: 0 0 16px;
}
.${P}-label {
    grid-area: 1 / 1 / 2 / 3;
    align-self: center;
    min-width: 0;
    overflow: hidden;
    color: #c6c9d2;
    font-size: 11px;
    font-weight: 600;
    line-height: 14px;
    letter-spacing: 0.02em;
    text-overflow: ellipsis;
    white-space: nowrap;
}
.${P}-logo {
    box-sizing: border-box;
    grid-area: 3 / 1 / 6 / 2;
    display: grid;
    place-items: center;
    width: 42px;
    height: 42px;
    overflow: hidden;
    background: #2a2c34;
    border-radius: 6px;
}
.${P}-logo > img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: contain;
}
.${P}-logo-fallback {
    color: #eceef2;
    font-size: 18px;
    font-weight: 700;
    text-transform: uppercase;
}
.${P}-name,
.${P}-headline,
.${P}-subline {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}
.${P}-name {
    grid-area: 3 / 2 / 4 / 3;
    color: #eceef2;
    font-size: 11px;
    font-weight: 700;
    line-height: 13px;
}
.${P}-headline {
    grid-area: 4 / 2 / 5 / 3;
    color: #ffffff;
    font-size: 13px;
    font-weight: 600;
    line-height: 16px;
}
.${P}-subline {
    grid-area: 5 / 2 / 6 / 4;
    color: #a9acb8;
    font-size: 11px;
    line-height: 13px;
}
.${P}-cta {
    box-sizing: border-box;
    grid-area: 1 / 3 / 6 / 4;
    align-self: center;
    display: inline-flex;
    align-items: center;
    height: 28px;
    padding: 0 14px;
    color: #15161a;
    font-size: 12px;
    font-weight: 700;
    line-height: 1;
    white-space: nowrap;
    background: #eceef2;
    border-radius: 3px;
}
a.${P}:hover .${P}-cta {
    background: #ffffff;
}
a.${P}--compact {
    grid-template-columns: 36px minmax(0, 1fr) auto;
    grid-template-rows: 14px 4px 20px 2px 14px;
    height: 68px;
}
a.${P}--compact .${P}-logo {
    width: 36px;
    height: 36px;
}
a.${P}--compact .${P}-headline {
    grid-area: 3 / 2 / 4 / 3;
    align-self: center;
}
a.${P}--compact .${P}-subline {
    line-height: 14px;
}
a.${P}--compact .${P}-cta {
    height: 20px;
    padding: 0 10px;
    font-size: 11px;
}
@container (max-width: 320px) {
    .${P}-cta {
        height: 20px;
        padding: 0 10px;
        font-size: 11px;
    }
}
`;

export const injectSponsorStyles = (doc = document) => {
    if (doc.getElementById(STYLE_ID)) {
        return;
    }

    const style = doc.createElement('style');
    style.id = STYLE_ID;
    style.textContent = SPONSOR_CSS;
    (doc.head ?? doc.documentElement).appendChild(style);
};

export const createSponsorSlot = (sponsor, { variant = 'matchroom' } = {}) => {
    const name = toVariant(variant);
    const copy = getSponsorCopy(sponsor, VARIANTS[name]);
    const slot = createElem(
        'a',
        `${P} ${P}--${name}${copy.showName ? '' : ` ${P}--compact`}`
    );
    slot.href = sponsor.url;
    slot.target = '_blank';
    slot.rel = 'noopener noreferrer';
    slot.dataset.sponsor = sponsor.id;

    slot.append(
        createElem('span', `${P}-label`, getAdLabel()),
        createLogo(sponsor)
    );
    if (copy.showName) {
        slot.append(createElem('span', `${P}-name`, copy.name));
    }
    slot.append(
        createElem('span', `${P}-headline`, copy.headline),
        createElem('span', `${P}-subline`, copy.subline),
        createElem('span', `${P}-cta`, copy.cta)
    );

    return slot;
};

export const getSponsorBlockId = (idSuffix) =>
    `${EXTENSION_NAME}${idSuffix}-sponsor`;

const toVariant = (variant) =>
    Object.keys(VARIANTS).includes(variant) ? variant : 'matchroom';

const createElem = (tag, className, text) => {
    const elem = document.createElement(tag);
    if (className) {
        elem.className = className;
    }
    if (text != null) {
        elem.textContent = text;
    }

    return elem;
};

const createLogo = (sponsor) => {
    const tile = createElem('span', `${P}-logo`);
    const showInitial = () =>
        tile.replaceChildren(
            createElem(
                'span',
                `${P}-logo-fallback`,
                [...(sponsor.name ?? '').trim()][0] ?? ''
            )
        );

    const logoUrl = getSponsorLogoUrl(sponsor);
    if (!logoUrl) {
        showInitial();

        return tile;
    }

    const img = createElem('img');
    img.alt = '';
    img.decoding = 'async';
    img.draggable = false;
    img.addEventListener('error', showInitial, { once: true });
    img.src = logoUrl;
    tile.append(img);

    return tile;
};
