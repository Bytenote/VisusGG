import browser from 'webextension-polyfill';
import { DEFAULT_STORAGE, getStorageDefault } from '../constants';
import { BUILD_SPONSORS, IS_DEV_BUILD, TARGET } from '../env';
import {
    getSyncStorage,
    isStorageLoaded,
    setSyncStorageValues,
} from '../storage';

const NOTICE_CHOICES = ['accepted', 'declined'];
const RESET_KEEPS = ['showSponsors', 'sponsorNotice', 'userId'];

export const SPONSOR_SETTING_KEYS = ['showSponsors', 'sponsorNotice'];

export const getActiveSponsors = (placement) =>
    BUILD_SPONSORS.filter(
        (sponsor) => isActive(sponsor) && sponsor.placements.includes(placement)
    );

export const getActiveSponsor = (placement) =>
    getActiveSponsors(placement)[0] ?? null;

export const shouldShowSponsor = (placement) =>
    isStorageLoaded() &&
    getSyncStorage('showSponsors') === true &&
    (TARGET !== 'firefox' || getSyncStorage('sponsorNotice') != null) &&
    !!getActiveSponsor(placement);

export const needsSponsorNotice = () =>
    getSyncStorage('sponsorNotice') == null && BUILD_SPONSORS.some(isActive);

export const answerSponsorNotice = async (choice) => {
    if (!NOTICE_CHOICES.includes(choice)) {
        return false;
    }

    const values = { sponsorNotice: choice };
    if (choice === 'declined') {
        values.showSponsors = false;
    } else if (TARGET === 'firefox') {
        values.showSponsors = true;
    }

    return setSyncStorageValues(values);
};

export const setShowSponsors = async (value) => {
    const showSponsors = value === true;
    const values = { showSponsors };
    if (getSyncStorage('sponsorNotice') == null) {
        values.sponsorNotice = showSponsors ? 'accepted' : 'declined';
    }

    return setSyncStorageValues(values);
};

export const getResetDefaults = () =>
    Object.fromEntries(
        DEFAULT_STORAGE.filter(
            ({ key, reset }) => reset !== false && !RESET_KEEPS.includes(key)
        ).map(
            // structuredClone needs Firefox 94
            ({ key, value }) => [key, JSON.parse(JSON.stringify(value))]
        )
    );

export const resetSponsorNotice = async () => {
    if (!IS_DEV_BUILD) {
        return false;
    }

    return setSyncStorageValues({
        showSponsors: getStorageDefault('showSponsors'),
        sponsorNotice: getStorageDefault('sponsorNotice'),
    });
};

export const getNextSponsorExpiry = () => {
    const now = Date.now();
    const expiries = BUILD_SPONSORS.filter(
        (sponsor) => isActive(sponsor) && sponsor.activeUntil
    )
        .map(({ activeUntil }) => {
            const [year, month, day] = activeUntil.split('-').map(Number);

            return new Date(year, month - 1, day + 1).getTime();
        })
        .filter((time) => time > now);

    return expiries.length > 0 ? Math.min(...expiries) : null;
};

export const getAdLabel = () => 'Ad · via VisusGG';

export const getSponsorCopy = (sponsor, placement) => {
    const override = sponsor?.copy?.[placement] ?? {};
    const pick = (key) => override[key] ?? sponsor?.[key];

    return {
        name: sponsor?.name,
        headline: pick('headline'),
        subline: pick('subline'),
        cta: pick('cta'),
        showName: override.showName !== false,
    };
};

export const getSteamLineParts = (sponsor) => {
    if (!sponsor) {
        return null;
    }

    return {
        prefix: 'VisusGG · sponsored by ',
        name: sponsor.name,
        url: sponsor.url,
    };
};

export const getSponsorLogoUrl = (sponsor) =>
    sponsor?.logo ? browser.runtime.getURL(sponsor.logo) : null;

const isActive = (sponsor) =>
    sponsor.active === true &&
    (!sponsor.activeUntil || getLocalDate() <= sponsor.activeUntil);

const getLocalDate = () => {
    const date = new Date();
    const month = `${date.getMonth() + 1}`.padStart(2, '0');
    const day = `${date.getDate()}`.padStart(2, '0');

    return `${date.getFullYear()}-${month}-${day}`;
};
