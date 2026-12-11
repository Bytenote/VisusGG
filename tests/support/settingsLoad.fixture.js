import { describe, expect, test } from 'bun:test';
import {
    emitChange,
    resetBrowser,
    setEnv,
    setGetFailure,
} from './extension.js';

const storage = await import('../../src/shared/storage.js');
const { shouldShowSponsor } = await import(
    '../../src/shared/helpers/sponsors.js'
);

const SPONSOR = {
    id: 'a',
    name: 'A',
    url: 'https://a.example/',
    logo: 'sponsors/a.svg',
    placements: ['faceitMatchroom'],
    active: true,
};

const cacheChanges = (changes) =>
    Object.entries(changes).forEach(([key, { newValue }]) =>
        storage.updateSyncStorage(key, newValue)
    );

describe('settings load', () => {
    test('a failed read keeps placements off until settings load', async () => {
        expect(storage.isStorageLoaded()).toBe(false);
        setEnv({ TARGET: 'chrome', BUILD_SPONSORS: [SPONSOR] });
        resetBrowser({ showSponsors: true, sponsorNotice: null });
        storage.onLocalStorageChanged(cacheChanges);
        setGetFailure(true);

        await storage.initStorage();

        expect(storage.getSyncStorage('showSponsors')).toBe(true);
        expect(shouldShowSponsor('faceitMatchroom')).toBe(false);

        emitChange({ sponsorNotice: { oldValue: null, newValue: 'declined' } });
        emitChange({ showSponsors: { oldValue: true, newValue: false } });
        emitChange({ sponsorNotice: { newValue: 'accepted' } }, 'sync');
        expect(shouldShowSponsor('faceitMatchroom')).toBe(false);

        setGetFailure(false);
        await storage.initStorage();

        expect(storage.isStorageLoaded()).toBe(true);
        expect(storage.getSyncStorage('sponsorNotice')).toBe('declined');
        expect(storage.getSyncStorage('showSponsors')).toBe(false);
        expect(shouldShowSponsor('faceitMatchroom')).toBe(false);

        emitChange({ showSponsors: { oldValue: false, newValue: true } });
        expect(shouldShowSponsor('faceitMatchroom')).toBe(true);
    });
});
