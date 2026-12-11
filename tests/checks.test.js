import { cp, mkdir, mkdtemp, readFile, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'path';
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import {
    checkBuildMode,
    checkNoMockLeak,
    checkSponsorConfig,
    checkStoreManifests,
    DEV_NEEDLES,
    DEV_SCREENSHOT_NEEDLES,
} from '../scripts/lib/checks.js';
import { createSponsorsModule } from '../scripts/lib/sponsorAssets.js';
import { MOCK_SPONSORS } from '../src/shared/mockSponsors.js';
import * as sponsorsModule from '../src/shared/sponsors.js';

const root = process.cwd();
let work;
let sponsorDir;

beforeAll(async () => {
    work = await mkdtemp(path.join(tmpdir(), 'visusgg-checks-'));
    sponsorDir = path.join(work, 'src/assets/sponsors');
    await cp(path.join(root, 'src/assets/sponsors'), sponsorDir, {
        recursive: true,
    });
    await Bun.write(path.join(work, 'outside.svg'), '<svg></svg>');
    await symlink(
        path.join(work, 'outside.svg'),
        path.join(sponsorDir, 'link.svg')
    );
    process.chdir(work);
});

afterAll(async () => {
    process.chdir(root);
    await rm(work, { recursive: true, force: true });
});

const BASE = {
    id: 'x',
    name: 'X',
    url: 'https://x.com/?utm_source=visusgg',
    domain: 'x.com',
    logo: 'sponsors/xplay.svg',
    headline: 'h',
    subline: 's',
    cta: 'c',
    placements: ['faceitMatchroom'],
    active: true,
};

const configError = (entries, build = []) =>
    checkSponsorConfig(build, entries).then(
        () => null,
        (err) => err.message
    );

const withSvg = async (svg) => {
    await Bun.write(path.join(sponsorDir, '_test.svg'), svg);

    return { ...BASE, logo: 'sponsors/_test.svg' };
};

describe('build mode check', () => {
    const cases = [
        [{ isStore: true, nodeEnv: 'production' }, null],
        [{ isStore: true, nodeEnv: 'development' }, 'NODE_ENV=production'],
        [{ isStore: true }, 'NODE_ENV=production'],
        [{ isStore: true, isMock: true, nodeEnv: 'production' }, 'VISUS_MOCK'],
        [{ isMock: true, nodeEnv: 'development' }, null],
        [{ nodeEnv: 'development' }, null],
    ];
    for (const [options, error] of cases) {
        test(`${JSON.stringify(options)}`, () => {
            const run = () => checkBuildMode(options);

            if (error) {
                expect(run).toThrow(error);
            } else {
                expect(run).not.toThrow();
            }
        });
    }
});

describe('bundled sponsors module', () => {
    test('keeps other exports and drops inactive entries', async () => {
        const source = createSponsorsModule({
            ...sponsorsModule,
            SPONSORS: [
                { ...BASE, id: 'on' },
                {
                    ...BASE,
                    id: 'off',
                    headline: 'Inactive copy',
                    active: false,
                },
            ],
        });
        const file = path.join(work, 'bundledSponsors.js');
        await Bun.write(file, source);
        const bundled = await import(file);

        expect(source).not.toContain('Inactive copy');
        expect(bundled.SPONSORS.map((s) => s.id)).toEqual(['on']);
        expect(bundled.PLACEMENTS).toEqual(sponsorsModule.PLACEMENTS);
        expect(bundled.IN_PAGE_PLACEMENTS).toEqual(
            sponsorsModule.IN_PAGE_PLACEMENTS
        );
    });
});

describe('sponsor config check', () => {
    test('valid entry and bundled config pass', async () => {
        expect(await configError([BASE], [BASE])).toBeNull();
        expect(await configError(undefined)).toBeNull();
    });

    for (const url of [
        'https://x.com/ref/visusgg',
        'https://www.x.com/ref/VISUS_GG-1/?utm_source=visusgg&utm_medium=ext',
        'https://x.com/',
    ]) {
        test(`allows ${url}`, async () => {
            expect(await configError([{ ...BASE, url }])).toBeNull();
        });
    }

    for (const [patch, reason] of [
        [{ url: 'http://x.com' }, 'not https'],
        [{ url: 'https://bit.ly/abc' }, 'not on sponsor domain'],
        [{ url: 'https://x.com.evil.io/' }, 'not on sponsor domain'],
        [{ url: 'https://user@x.com/' }, 'credentials'],
        [{ url: 'https://x.com/#top' }, 'fragment'],
        [{ url: 'https://x.com/?ref=1' }, '"ref" not allowed'],
        [{ url: 'https://x.com/?utm_source=a&aff=2' }, '"aff" not allowed'],
        [{ url: 'https://x.com/?utm_term=a%20b' }, 'invalid value'],
        [{ url: 'https://x.com/?utm_term=76561197985066751' }, 'invalid value'],
        [{ url: 'https://x.com/ref/{userId}' }, 'path segment'],
        [{ url: 'https://x.com/ref/${id}' }, 'path segment'],
        [{ url: 'https://x.com/u/76561197985066751' }, 'path segment'],
        [
            {
                url: 'https://x.com/r/1-0b6bb8a3-9c0f-4a1e-8f7e-2d3c4b5a6978',
            },
            'path segment',
        ],
        [{ headline: 'x'.repeat(33) }, 'headline longer than 32'],
        [{ subline: 'x'.repeat(41) }, 'subline longer than 40'],
        [{ cta: 'x'.repeat(11) }, 'cta longer than 10'],
        [{ name: ' ' }, 'name missing'],
        [{ id: 'Bad Id' }, 'invalid id'],
        [{ placements: ['sidebar'] }, 'invalid placements'],
        [{ active: 'yes' }, 'active not boolean'],
        [{ activeUntil: '2026-99-99' }, 'activeUntil'],
        [{ activeUntil: '2026-02-30' }, 'activeUntil'],
        [{ activeUntil: '2026-2-3' }, 'activeUntil'],
        [{ logo: 'sponsors/missing.svg' }, 'logo not found'],
        [{ logo: '../outside.svg' }, 'logo must be sponsors/'],
        [{ logo: 'sponsors/../../outside.svg' }, 'logo must be sponsors/'],
        [{ logo: '/outside.svg' }, 'logo must be sponsors/'],
        [{ logo: 'sponsors\\xplay.svg' }, 'logo must be sponsors/'],
        [{ logo: 'sponsors/link.svg' }, 'logo outside'],
    ]) {
        test(`rejects ${JSON.stringify(patch)}`, async () => {
            expect(await configError([{ ...BASE, ...patch }])).toContain(
                reason
            );
        });
    }

    test('per-placement copy without name row passes', async () => {
        const copy = {
            faceitMatchroom: { headline: 'Warm up on x', cta: 'Play' },
        };
        expect(
            await configError([
                {
                    ...BASE,
                    copy: {
                        faceitMatchroom: {
                            ...copy.faceitMatchroom,
                            showName: false,
                        },
                    },
                },
            ])
        ).toBeNull();
        expect(await configError([{ ...BASE, copy }])).toBeNull();
    });

    for (const [copy, reason] of [
        [[], 'copy not an object'],
        [{ faceitProfile: { cta: 'Go' } }, 'not a placement of the entry'],
        [{ faceitMatchroom: { cta: 'x'.repeat(11) } }, 'cta longer than 10'],
        [
            { faceitMatchroom: { headline: 'x'.repeat(33) } },
            'headline longer than 32',
        ],
        [{ faceitMatchroom: { subline: ' ' } }, 'subline empty'],
        [{ faceitMatchroom: { name: 'Y' } }, 'name not allowed'],
        [{ faceitMatchroom: { showName: 'no' } }, 'showName not boolean'],
        [
            { faceitMatchroom: { headline: 'Warm up', showName: false } },
            'needs the name in the headline',
        ],
        [{ faceitMatchroom: { showName: false } }, 'needs the name'],
    ]) {
        test(`rejects copy ${JSON.stringify(copy)}`, async () => {
            expect(await configError([{ ...BASE, copy }])).toContain(reason);
        });
    }

    test('rejects copy a placement does not display', async () => {
        const placements = ['faceitMatchroom', 'steamProfile', 'sponsorsPage'];
        const error = (copy) => configError([{ ...BASE, placements, copy }]);

        expect(await error({ sponsorsPage: { subline: 's2' } })).toBeNull();
        expect(await error({ sponsorsPage: { cta: 'Go' } })).toContain(
            'copy.sponsorsPage.cta not allowed'
        );
        expect(await error({ steamProfile: { headline: 'h2' } })).toContain(
            'copy.steamProfile.headline not allowed'
        );
    });

    test('leap day passes', async () => {
        expect(
            await configError([{ ...BASE, activeUntil: '2028-02-29' }])
        ).toBeNull();
    });

    test('rejects two active sponsors in one in-page placement', async () => {
        const other = { ...BASE, id: 'y' };

        expect(await configError([BASE, other], [BASE, other])).toContain(
            'faceitMatchroom: more than one active sponsor'
        );
        expect(
            await configError(
                [BASE, other],
                [BASE, { ...other, active: false }]
            )
        ).toBeNull();
    });

    test('static SVG with gradient passes', async () => {
        const entry = await withSvg(
            '<?xml version="1.0"?><!-- c --><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4 4"><defs><linearGradient id="g"><stop offset="0" stop-color="#fff"/></linearGradient></defs><rect fill="url(#g)" width="4" height="4"/></svg>'
        );

        expect(await configError([entry])).toBeNull();
    });

    for (const svg of [
        '<svg><script>x</script></svg>',
        '<svg onload="x()"></svg>',
        '<svg><image href="https://a.b/c.png"/></svg>',
        '<svg><text font-family="Arial">A</text></svg>',
        '<svg><rect><animate attributeName="x" to="9"/></rect></svg>',
        '<svg><path><animateMotion path="M0 0"/></path></svg>',
        '<svg><rect><set attributeName="fill" to="red"/></rect></svg>',
        '<svg><style>rect{animation:a 1s}@keyframes a{}</style></svg>',
        '<svg><rect style="transition:fill 1s"/></svg>',
        '<svg><rect data-x="1"/></svg>',
        '<svg><mpath/></svg>',
        '<svg><rect fill="url(https://a.b/x)"/></svg>',
        '<?php x ?><svg></svg>',
        '<!DOCTYPE svg [<!ENTITY a "b">]><svg></svg>',
    ]) {
        test(`rejects SVG ${svg}`, async () => {
            expect(await configError([await withSvg(svg)])).toContain(
                'logo svg'
            );
        });
    }
});

describe('mock leak check', () => {
    const leakError = async (files, options) => {
        const dir = await mkdtemp(path.join(tmpdir(), 'visusgg-leak-'));
        for (const [name, content] of Object.entries(files)) {
            await mkdir(path.dirname(path.join(dir, name)), {
                recursive: true,
            });
            await Bun.write(path.join(dir, name), content);
        }

        try {
            return await checkNoMockLeak([dir], {
                storeSponsors: [],
                ...options,
            }).then(
                () => null,
                (err) => err.message
            );
        } finally {
            await rm(dir, { recursive: true, force: true });
        }
    };

    test('clean build passes', async () => {
        expect(
            await leakError({ 'a.js': 'function createButton(){}' })
        ).toBeNull();
    });

    test('catches a renamed copy of a mock logo by hash', async () => {
        const logo = await readFile(
            path.join(root, 'src/assets', MOCK_SPONSORS[0].logo)
        );

        expect(await leakError({ 'imgs/x.svg': logo })).toContain(
            `copy of mock file ${MOCK_SPONSORS[0].logo}`
        );
    });

    test('catches the mock manifest name', async () => {
        expect(
            await leakError({ 'manifest.json': '{"name":"VisusGG (mock)"}' })
        ).toContain('VisusGG (mock)');
    });

    const [mock] = MOCK_SPONSORS;
    for (const needle of [
        mock.name,
        mock.headline,
        mock.subline,
        mock.url,
        mock.copy.faceitProfile.headline,
    ]) {
        test(`catches "${needle}"`, async () => {
            expect(await leakError({ 'a.js': `x="${needle}"` })).toContain(
                needle
            );
        });
    }

    test('ignores known collisions like the "Play" CTA only', async () => {
        const sponsor = {
            ...BASE,
            copy: { faceitMatchroom: { cta: 'Play' } },
        };
        const options = { mockSponsors: [sponsor], devNeedles: [] };

        expect(
            await leakError(
                { 'a.css': 'font-family: Play, sans-serif;' },
                options
            )
        ).toBeNull();
        expect(
            await leakError(
                { 'popup.html': '<a>GO123</a>' },
                {
                    ...options,
                    mockSponsors: [{ ...sponsor, cta: 'GO123' }],
                }
            )
        ).toContain('GO123');
    });

    test('catches the subline with "·" written as a JS escape', async () => {
        expect(mock.subline).toContain('·');
        const error = (form) =>
            leakError({ 'a.js': `x="${mock.subline.replaceAll('·', form)}"` });

        for (const form of ['\\u00B7', '\\u00b7', '\\xb7', '\\u{b7}']) {
            expect(await error(form)).toContain(mock.subline);
        }
        expect(await error('-')).toBeNull();
    });

    test('catches the dev screenshot pages and popup options', async () => {
        for (const needle of [...DEV_SCREENSHOT_NEEDLES, ...DEV_NEEDLES]) {
            expect(await leakError({ 'a.js': `x="${needle}"` })).toContain(
                needle
            );
        }
    });

    test('catches a mock id when the creative matches the store entry', async () => {
        const store = { ...BASE, id: 'store-x' };
        const files = { 'a.js': 'x="mock-x"' };
        const options = { storeSponsors: [store], devNeedles: [] };

        expect(
            await leakError(files, {
                ...options,
                mockSponsors: [{ ...store, id: 'mock-x' }],
            })
        ).toContain('"mock-x"');
        expect(
            await leakError(files, {
                ...options,
                storeSponsors: [{ ...store, cta: 'mock-x' }],
                mockSponsors: [{ ...store, id: 'mock-x' }],
            })
        ).toContain('"mock-x"');
        expect(
            await leakError(
                { 'a.js': 'x="store-x"' },
                { ...options, mockSponsors: [store] }
            )
        ).toBeNull();
    });

    test('only active store entries exempt shared strings', async () => {
        const [mock] = MOCK_SPONSORS;
        const files = { 'a.js': `x="${mock.headline}"` };

        expect(
            await leakError(files, {
                storeSponsors: [{ ...mock, active: false }],
            })
        ).toContain(mock.headline);
        expect(
            await leakError(files, { storeSponsors: [{ ...mock }] })
        ).toBeNull();
    });
});

describe('store manifest check', () => {
    const source = {
        permissions: ['cookies', 'storage'],
        host_permissions: ['https://*.faceit.com/*'],
    };

    const manifestError = async (manifest) => {
        const dir = await mkdtemp(path.join(tmpdir(), 'visusgg-manifest-'));
        await Bun.write(
            path.join(dir, 'manifest.json'),
            JSON.stringify(manifest)
        );

        try {
            return await checkStoreManifests([dir], source).then(
                () => null,
                (err) => err.message
            );
        } finally {
            await rm(dir, { recursive: true, force: true });
        }
    };

    test('passes Chrome and Firefox (merged host permissions) manifests', async () => {
        expect(await manifestError(source)).toBeNull();
        expect(
            await manifestError({
                permissions: [
                    ...source.permissions,
                    ...source.host_permissions,
                ],
            })
        ).toBeNull();
    });

    test('rejects a permission the source manifest lacks', async () => {
        expect(
            await manifestError({
                ...source,
                permissions: [...source.permissions, 'debugger'],
            })
        ).toContain('"debugger"');
        expect(
            await manifestError({
                ...source,
                optional_host_permissions: ['<all_urls>'],
            })
        ).toContain('<all_urls>');
    });
});
