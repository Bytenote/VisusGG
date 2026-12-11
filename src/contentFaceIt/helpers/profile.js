import { CREATORS, EXTENSION_NAME } from '../../shared/constants';
import {
    findElementRecursively,
    getDirectChildTextContent,
    getOptimizedElement,
    getSameParentElement,
} from './utils';

export const isCreatorProfile = () => {
    const urlName = getPlayerUrlName();

    return CREATORS.includes(urlName) ? urlName : null;
};

export const getBannerRoot = () =>
    document.querySelector('.modal-content parasite-player-profile') ||
    document.getElementById('parasite-container');

export const getBannerPlayerCard = (parent) => {
    const bannerOptimized = getOptimizedElement('profile-banner', () => {
        const avatarElem = getAvatar(parent);
        if (avatarElem) {
            const playerNameElem = findPlayerNameElement(parent);
            const parentElem = getSameParentElement(avatarElem, playerNameElem);

            return parentElem;
        }

        return null;
    });

    return bannerOptimized;
};

export const hasCreatorElement = (bannerElem) =>
    !!bannerElem.querySelector(`#${EXTENSION_NAME}-badge`);

const getAvatar = (parent) =>
    parent?.querySelector('i[data-testid="avatar"]') ||
    parent?.querySelector('img[aria-label="avatar"]');

const findPlayerNameElement = (parent) => {
    const urlName = getPlayerUrlName();
    const playerName = findElementRecursively([parent], (elem) => {
        const textContent = getDirectChildTextContent(elem);

        return textContent === urlName;
    });

    return playerName;
};

export const PLAYER_CARD = 'aside [data-playercard="true"]';

export const getProfileDialog = () =>
    [...document.querySelectorAll('[role="dialog"]')]
        .reverse()
        .find(
            (dialog) =>
                dialog.getAttribute('data-state') !== 'closed' &&
                dialog.querySelector(PLAYER_CARD)
        ) ?? null;

export const getProfileNickname = (parent) => {
    const card = parent.querySelector(PLAYER_CARD);

    return (card && getCardNickname(card)) || null;
};

export const getProfileAdAnchor = (nickname, parent = document) => {
    const cards = [...parent.querySelectorAll(PLAYER_CARD)];
    const name = nickname.toLowerCase();
    const card =
        cards.find((elem) => getCardNickname(elem) === name) ??
        cards[cards.length - 1];
    const container = card && getOtherContent(card);
    if (!container) {
        return null;
    }

    return { container, before: getProfileDivider(container) };
};

export const getProfileOtherContents = (parent) =>
    [...parent.querySelectorAll(PLAYER_CARD)]
        .map(getOtherContent)
        .filter(Boolean);

export const getProfileDivider = (container) =>
    [...container.children].find((child) =>
        /(^|\s)Divider-/.test(child.getAttribute('class') ?? '')
    ) ?? null;

const getOtherContent = (card) =>
    card.parentElement?.nextElementSibling ?? null;

const getCardNickname = (card) =>
    card.querySelector('h1')?.textContent.trim().toLowerCase();

export const getPlayerUrlName = () => {
    const [_, profile] =
        /players(?:-modal)?\/([^/]+)/.exec(location.pathname) ?? [];

    try {
        return profile && decodeURIComponent(profile);
    } catch (error) {
        return profile;
    }
};
