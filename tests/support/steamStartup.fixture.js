import { describe, expect, test } from 'bun:test';
import { duringNextGet, resetBrowser, setEnv } from './extension.js';

const { default: browser } = await import('webextension-polyfill');
const storage = await import('../../src/shared/storage.js');
const { shouldShowSponsor } = await import(
    '../../src/shared/helpers/sponsors.js'
);
const { initStorageChangeListener } = await import(
    '../../src/contentSteam/helpers/storageChanges.js'
);

const SPONSOR = {
    id: 'a',
    name: 'A',
    url: 'https://a.example/',
    logo: 'sponsors/a.svg',
    placements: ['steamProfile'],
    active: true,
};

describe('Steam startup', () => {
    test('an opt-out during the first read is kept', async () => {
        setEnv({ TARGET: 'chrome', BUILD_SPONSORS: [SPONSOR] });
        resetBrowser({ showSponsors: true, sponsorNotice: 'accepted' });
        initStorageChangeListener();
        duringNextGet(() => browser.storage.local.set({ showSponsors: false }));

        await storage.initStorage();

        expect(storage.isStorageLoaded()).toBe(true);
        expect(storage.getSyncStorage('showSponsors')).toBe(false);
        expect(shouldShowSponsor('steamProfile')).toBe(false);
    });
});
