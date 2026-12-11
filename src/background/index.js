import browser from 'webextension-polyfill';
import { TARGET } from '../shared/env';
import { isEqual } from '../shared/helpers';
import {
    getNextSponsorExpiry,
    needsSponsorNotice,
} from '../shared/helpers/sponsors';
import { logger } from '../shared/logger';
import { initStorage, updateSyncStorage } from '../shared/storage';
import { initScreenshotRunner } from './devScreenshots';
import { faceitAPI } from './helpers/api';

// not IS_DEV_BUILD: Bun drops dead code only behind literal conditions
if (process.env.NODE_ENV === 'development') {
    initScreenshotRunner();

    browser.commands.onCommand.addListener((command) => {
        if (command === 'reload_extension') {
            browser.runtime.reload();
        }
    });
}

browser.runtime.onMessage.addListener((message, _, sendResponse) => {
    if (typeof message?.path !== 'string') return;
    const { path, token } = message;

    faceitAPI(path, token)
        .then((res) => sendResponse(res))
        .catch((err) => {
            logger.error(err);
            return false;
        });

    return true;
});

// setTimeout's maximum delay (~24.8 days)
const MAX_TIMEOUT = 2 ** 31 - 1;
let badgeTimer = null;

const updateBadge = () => {
    const action = TARGET === 'chrome' ? browser.action : browser.browserAction;

    action
        ?.setBadgeText({ text: needsSponsorNotice() ? '1' : '' })
        .catch((err) => logger.error(err));
};

const refreshBadge = () => {
    updateBadge();

    clearTimeout(badgeTimer);
    const expiry = getNextSponsorExpiry();
    if (expiry) {
        badgeTimer = setTimeout(
            refreshBadge,
            Math.min(expiry - Date.now(), MAX_TIMEOUT)
        );
    }
};

browser.storage.onChanged.addListener((changes, areaName) => {
    const change = changes.sponsorNotice;

    if (
        areaName === 'local' &&
        change &&
        !isEqual(change.oldValue, change.newValue)
    ) {
        updateSyncStorage('sponsorNotice', change.newValue);
        updateBadge();
    }
});

const storageReady = initStorage();

browser.runtime.onStartup.addListener(async () => {
    await storageReady;
    refreshBadge();
});

(async () => {
    await storageReady;
    refreshBadge();
})();
