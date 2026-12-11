import {
    afterEach,
    beforeAll,
    beforeEach,
    describe,
    expect,
    setSystemTime,
    test,
} from 'bun:test';
import {
    getStored,
    resetBrowser,
    setEnv,
    sets,
    setSetFailure,
} from './support/extension.js';

const { DEFAULT_STORAGE } = await import('../src/shared/constants.js');
const { getSyncStorage, initStorage, updateSyncStorage } = await import(
    '../src/shared/storage.js'
);
const sponsors = await import('../src/shared/helpers/sponsors.js');

const sponsor = (values) => ({
    id: 'a',
    name: 'A',
    url: 'https://a.example/ref/visusgg',
    logo: 'sponsors/a.svg',
    placements: ['faceitMatchroom', 'sponsorsPage'],
    active: true,
    ...values,
});

const cache = (values) =>
    Object.entries(values).forEach(([key, value]) =>
        updateSyncStorage(key, value)
    );

beforeAll(async () => {
    resetBrowser();
    await initStorage();
});

beforeEach(() => {
    setSystemTime(new Date(2026, 11, 5, 12));
    resetBrowser();
    setEnv({ TARGET: 'chrome', IS_MOCK: false, BUILD_SPONSORS: [] });
    cache({ showSponsors: true, sponsorNotice: null });
});

afterEach(() => setSystemTime());

describe('active sponsors', () => {
    test('active, placement and activeUntil decide', () => {
        setEnv({
            BUILD_SPONSORS: [
                sponsor({ id: 'off', active: false }),
                sponsor({ id: 'ended', activeUntil: '2026-12-04' }),
                sponsor({ id: 'today', activeUntil: '2026-12-05' }),
                sponsor({ id: 'steam', placements: ['steamProfile'] }),
            ],
        });

        expect(
            sponsors.getActiveSponsors('faceitMatchroom').map((s) => s.id)
        ).toEqual(['today']);
        expect(sponsors.getActiveSponsor('steamProfile').id).toBe('steam');
        expect(sponsors.getActiveSponsor('faceitProfile')).toBeNull();
    });

    test('shouldShowSponsor needs the setting and an active sponsor', () => {
        setEnv({ BUILD_SPONSORS: [sponsor()] });

        expect(sponsors.shouldShowSponsor('faceitMatchroom')).toBe(true);
        expect(sponsors.shouldShowSponsor('faceitProfile')).toBe(false);
        cache({ showSponsors: false });
        expect(sponsors.shouldShowSponsor('faceitMatchroom')).toBe(false);
    });

    test('next expiry is the local midnight after activeUntil', () => {
        setEnv({
            BUILD_SPONSORS: [
                sponsor({ activeUntil: '2026-12-20' }),
                sponsor({ id: 'b', activeUntil: '2026-12-05' }),
                sponsor({ id: 'c', activeUntil: '2026-12-04' }),
            ],
        });

        expect(sponsors.getNextSponsorExpiry()).toBe(
            new Date(2026, 11, 6).getTime()
        );
        setEnv({ BUILD_SPONSORS: [sponsor()] });
        expect(sponsors.getNextSponsorExpiry()).toBeNull();
    });

    test('labels are English only', () => {
        expect(sponsors.getAdLabel()).toBe('Ad · via VisusGG');
        expect(sponsors.getSteamLineParts(sponsor())).toEqual({
            prefix: 'VisusGG · sponsored by ',
            name: 'A',
            url: 'https://a.example/ref/visusgg',
        });
        expect(sponsors.getSteamLineParts(null)).toBeNull();
        expect(sponsors.getSponsorLogoUrl(sponsor())).toBe(
            'ext://visusgg/sponsors/a.svg'
        );
    });
});

describe('sponsor notice', () => {
    test('shown only while unanswered and a sponsor is active', () => {
        expect(sponsors.needsSponsorNotice()).toBe(false);
        setEnv({ BUILD_SPONSORS: [sponsor()] });
        expect(sponsors.needsSponsorNotice()).toBe(true);
        setEnv({ BUILD_SPONSORS: [sponsor({ activeUntil: '2026-12-04' })] });
        expect(sponsors.needsSponsorNotice()).toBe(false);
    });

    const answers = [
        ['chrome', 'accepted', true, true],
        ['chrome', 'accepted', false, false],
        ['chrome', 'declined', true, false],
        ['firefox', 'accepted', false, true],
        ['firefox', 'declined', true, false],
    ];
    for (const [target, choice, before, after] of answers) {
        test(`${target} ${choice} with showSponsors ${before}`, async () => {
            setEnv({ TARGET: target, BUILD_SPONSORS: [sponsor()] });
            cache({ showSponsors: before });

            await sponsors.answerSponsorNotice(choice);

            const keepsSetting = target === 'chrome' && choice === 'accepted';
            expect(sets).toEqual([
                keepsSetting
                    ? ['sponsorNotice']
                    : ['showSponsors', 'sponsorNotice'],
            ]);
            expect(getStored().sponsorNotice).toBe(choice);
            expect(sponsors.shouldShowSponsor('faceitMatchroom')).toBe(after);
            expect(sponsors.needsSponsorNotice()).toBe(false);
        });
    }

    const states = [
        ['chrome', true, null, true],
        ['firefox', true, null, false],
        ['firefox', true, 'accepted', true],
        ['firefox', true, 'declined', true],
        ['firefox', false, 'accepted', false],
    ];
    for (const [target, showSponsors, sponsorNotice, shown] of states) {
        test(`${target} with showSponsors ${showSponsors} and notice ${sponsorNotice}`, () => {
            setEnv({ TARGET: target, BUILD_SPONSORS: [sponsor()] });
            cache({ showSponsors, sponsorNotice });

            expect(sponsors.shouldShowSponsor('faceitMatchroom')).toBe(shown);
        });
    }

    test('Firefox opt-in via the toggle shows sponsor content', async () => {
        setEnv({ TARGET: 'firefox', BUILD_SPONSORS: [sponsor()] });
        cache({ showSponsors: false, sponsorNotice: null });

        await sponsors.setShowSponsors(true);

        expect(sponsors.shouldShowSponsor('faceitMatchroom')).toBe(true);
    });

    test('Firefox shows nothing before Enable', () => {
        setEnv({ TARGET: 'firefox', BUILD_SPONSORS: [sponsor()] });
        cache({
            showSponsors: DEFAULT_STORAGE.find((e) => e.key === 'showSponsors')
                .value,
        });

        expect(sponsors.shouldShowSponsor('faceitMatchroom')).toBe(false);
    });

    test('unknown answers are ignored', async () => {
        await sponsors.answerSponsorNotice('maybe');

        expect(sets).toEqual([]);
    });

    test('reset restores the unanswered notice in dev builds only', async () => {
        setEnv({ TARGET: 'firefox', BUILD_SPONSORS: [sponsor()] });
        cache({ showSponsors: true, sponsorNotice: 'accepted' });

        await sponsors.resetSponsorNotice();
        expect(sets).toEqual([]);

        setEnv({ IS_DEV_BUILD: true });
        await sponsors.resetSponsorNotice();
        expect(getStored()).toEqual({
            showSponsors: false,
            sponsorNotice: null,
        });
        expect(sponsors.needsSponsorNotice()).toBe(true);
    });
});

describe('setShowSponsors', () => {
    test('answers an unanswered notice in the same set', async () => {
        await sponsors.setShowSponsors(false);

        expect(sets).toEqual([['showSponsors', 'sponsorNotice']]);
        expect(getStored()).toEqual({
            showSponsors: false,
            sponsorNotice: 'declined',
        });

        cache({ sponsorNotice: null });
        await sponsors.setShowSponsors(true);
        expect(getStored().sponsorNotice).toBe('accepted');
    });

    test('keeps an earlier answer', async () => {
        cache({ sponsorNotice: 'declined' });

        await sponsors.setShowSponsors(true);

        expect(sets).toEqual([['showSponsors']]);
        expect(getStored()).toEqual({ showSponsors: true });
    });

    test('a failed write reports false and keeps the saved choice', async () => {
        setSetFailure(true);
        try {
            expect(await sponsors.setShowSponsors(false)).toBe(false);
            expect(await sponsors.answerSponsorNotice('declined')).toBe(false);
        } finally {
            setSetFailure(false);
        }

        expect(getStored()).toEqual({});
        expect(getSyncStorage('showSponsors')).toBe(true);
        expect(getSyncStorage('sponsorNotice')).toBe(null);
        expect(await sponsors.setShowSponsors(false)).toBe(true);
    });
});

describe('getResetDefaults', () => {
    test('covers every default except the sponsor choices, userId and dev keys', () => {
        const defaults = sponsors.getResetDefaults();

        expect(Object.keys(defaults).sort()).toEqual(
            DEFAULT_STORAGE.map(({ key }) => key)
                .filter(
                    (key) =>
                        ![
                            'showSponsors',
                            'sponsorNotice',
                            'userId',
                            'devMode',
                            'screenshotMode',
                            'popupPage',
                        ].includes(key)
                )
                .sort()
        );
        expect(defaults).toMatchObject({
            debugMode: false,
            usesFaceIt: true,
        });
    });

    test('returns copies', () => {
        sponsors.getResetDefaults().toggles.length = 0;
        sponsors.getResetDefaults().colors.cVal1 = 'x';

        const defaults = sponsors.getResetDefaults();
        expect(defaults.toggles.length).toBeGreaterThan(0);
        expect(defaults.colors.cVal1).not.toBe('x');
    });
});
