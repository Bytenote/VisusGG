import { describe, expect, test } from 'bun:test';
import { resetBrowser, setEnv, setGetFailure } from './extension.js';

const storage = await import('../../src/shared/storage.js');
const { shouldShowSponsor } = await import(
    '../../src/shared/helpers/sponsors.js'
);
const { initStorageChangeListener, startStorageRendering } = await import(
    '../../src/contentFaceIt/helpers/storageChanges.js'
);

const SPONSOR = {
    id: 'a',
    name: 'A',
    url: 'https://a.example/',
    logo: 'sponsors/a.svg',
    placements: ['faceitProfile'],
    active: true,
};

describe('FACEIT startup', () => {
    test('a failed first read: the startup read enables saved placements', async () => {
        setEnv({ TARGET: 'firefox', BUILD_SPONSORS: [SPONSOR] });
        resetBrowser({ showSponsors: true, sponsorNotice: 'accepted' });
        initStorageChangeListener();
        setGetFailure(true);

        await storage.initStorage();
        expect(shouldShowSponsor('faceitProfile')).toBe(false);

        setGetFailure(false);
        await startStorageRendering();

        expect(storage.isStorageLoaded()).toBe(true);
        expect(shouldShowSponsor('faceitProfile')).toBe(true);
    });
});
