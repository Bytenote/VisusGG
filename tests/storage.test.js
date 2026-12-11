import { describe, expect, test } from 'bun:test';
import {
    duringNextGet,
    getStored,
    resetBrowser,
    setEnv,
} from './support/extension.js';

const { default: browser } = await import('webextension-polyfill');
const { getSyncStorage, initStorage, updateSyncStorage } = await import(
    '../src/shared/storage.js'
);

const LEGACY = {
    userId: null,
    timeFrame: 604800000,
    toggles: [],
    usesCompareMode: false,
    usesFaceIt: false,
    usesSteam: false,
    colors: { cVal1: '1, 2, 3', cVal2: '4, 5, 6' },
};
const READ_DEFAULT_KEYS = [
    'showSponsors',
    'sponsorNotice',
    'debugMode',
    'devMode',
    'screenshotMode',
    'popupPage',
];

describe('initStorage', () => {
    for (const target of ['chrome', 'firefox']) {
        test(`fresh install on ${target} stores only the original defaults`, async () => {
            setEnv({ TARGET: target });
            resetBrowser();

            await initStorage();

            expect(getStored()).toMatchObject({
                usesFaceIt: true,
                usesSteam: true,
            });
            for (const key of READ_DEFAULT_KEYS) {
                expect(getStored()).not.toHaveProperty(key);
            }
        });

        test(`upgrade on ${target} keeps saved false values`, async () => {
            setEnv({ TARGET: target });
            resetBrowser(LEGACY);

            await initStorage();

            expect(getStored()).toEqual(LEGACY);
        });
    }

    test('upgrade keeps an opt-out saved during the first read', async () => {
        setEnv({ TARGET: 'chrome' });
        resetBrowser(LEGACY);
        duringNextGet(() =>
            browser.storage.local.set({
                showSponsors: false,
                sponsorNotice: 'declined',
            })
        );

        await initStorage();

        expect(getStored()).toMatchObject({
            showSponsors: false,
            sponsorNotice: 'declined',
        });
    });

    test('a removed key reads as its default', async () => {
        setEnv({ TARGET: 'chrome' });
        resetBrowser({ ...LEGACY, showSponsors: false });
        await initStorage();

        updateSyncStorage('showSponsors', undefined);

        expect(getSyncStorage('showSponsors')).toBe(true);
    });

    test('upgrade keeps earlier answers to new keys', async () => {
        setEnv({ TARGET: 'chrome' });
        const saved = {
            ...LEGACY,
            showSponsors: false,
            sponsorNotice: 'declined',
            debugMode: true,
            popupPage: 'settings',
        };
        resetBrowser(saved);

        await initStorage();

        expect(getStored()).toEqual(saved);
    });
});
