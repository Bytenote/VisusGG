import { createHash } from 'node:crypto';
import { readdir, readFile, realpath } from 'node:fs/promises';
import path from 'path';
import {
    DOWNLOAD_DIR,
    OFFSCREEN_TARGET,
    SCREENSHOT_MESSAGE,
    SCREENSHOT_PAGES,
    SCREENSHOT_TOGGLE_ID,
} from '../../src/shared/devScreenshots';
import { MOCK_SPONSORS } from '../../src/shared/mockSponsors';
import {
    IN_PAGE_PLACEMENTS,
    PLACEMENTS,
    SPONSORS,
} from '../../src/shared/sponsors';
import { DEV_CHROME_PERMISSIONS } from './constants';
import {
    getBundledSponsors,
    MOCK_MANIFEST_NAME,
    resolveSponsorLogo,
    SPONSOR_ASSETS_DIR,
} from './sponsorAssets';

const LIMITS = { headline: 32, subline: 40, cta: 10 };
const COPY_KEYS = [...Object.keys(LIMITS), 'showName'];
const COPY_KEYS_BY_PLACEMENT = {
    faceitMatchroom: COPY_KEYS,
    faceitProfile: COPY_KEYS,
    steamProfile: [],
    sponsorsPage: ['subline'],
};
const UTM_PARAMS = [
    'utm_source',
    'utm_medium',
    'utm_campaign',
    'utm_content',
    'utm_term',
];
const URL_PATH_SEGMENT = /^[A-Za-z0-9._~-]+$/;
const ID_LIKE = [
    /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i,
    /\d{10,}/,
];
const SVG_FORBIDDEN = [
    [/<script/i, 'script'],
    [/\son[a-z]+\s*=/i, 'event handler'],
    [/(?:href|src)\s*=\s*["']\s*(?!#)/i, 'external reference'],
    [/url\(\s*["']?\s*(?!#)/i, 'external reference'],
    [/@import/i, 'external reference'],
    [/<(?:foreignObject|iframe|image|use)\b[^>]*\s(?:xlink:)?href/i, 'embed'],
    [/<text\b|<font|@font-face|font-family/i, 'font'],
    [/<(?:animate\w*|set)\b|animation|transition|@keyframes/i, 'animation'],
    [/<!(?!--)/, 'DOCTYPE, entity or CDATA'],
];
const SVG_ELEMENTS = new Set([
    'svg',
    'g',
    'defs',
    'title',
    'desc',
    'path',
    'rect',
    'circle',
    'ellipse',
    'line',
    'polyline',
    'polygon',
    'linearGradient',
    'radialGradient',
    'stop',
    'clipPath',
    'mask',
]);
const SVG_ATTRIBUTES = new Set([
    'version',
    'id',
    'width',
    'height',
    'viewBox',
    'preserveAspectRatio',
    'x',
    'y',
    'x1',
    'y1',
    'x2',
    'y2',
    'cx',
    'cy',
    'r',
    'rx',
    'ry',
    'fx',
    'fy',
    'd',
    'points',
    'transform',
    'opacity',
    'fill',
    'fill-opacity',
    'fill-rule',
    'stroke',
    'stroke-width',
    'stroke-opacity',
    'stroke-linecap',
    'stroke-linejoin',
    'stroke-miterlimit',
    'stroke-dasharray',
    'stroke-dashoffset',
    'clip-path',
    'clip-rule',
    'mask',
    'offset',
    'stop-color',
    'stop-opacity',
    'gradientUnits',
    'gradientTransform',
    'spreadMethod',
    'clipPathUnits',
    'maskUnits',
    'maskContentUnits',
]);
const SVG_TAG = /<\/?([^\s/>]+)((?:"[^"]*"|'[^']*'|[^'">])*)>/g;
const SVG_ATTRIBUTE = /([^\s="'/]+)(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'>]+))?/g;

const checkCopy = (sponsor, add) => {
    if (sponsor.copy === undefined) {
        return;
    }
    if (!isPlainObject(sponsor.copy)) {
        add('copy not an object');

        return;
    }

    for (const [placement, override] of Object.entries(sponsor.copy)) {
        const at = `copy.${placement}`;
        if (!sponsor.placements?.includes(placement)) {
            add(`${at}: not a placement of the entry`);
        }
        if (!isPlainObject(override)) {
            add(`${at} not an object`);
            continue;
        }

        for (const key of Object.keys(override)) {
            if (!(COPY_KEYS_BY_PLACEMENT[placement] ?? []).includes(key)) {
                add(`${at}.${key} not allowed`);
            }
        }
        for (const [key, max] of Object.entries(LIMITS)) {
            const value = override[key];
            if (value === undefined) continue;
            if (typeof value !== 'string' || !value.trim()) {
                add(`${at}.${key} empty`);
            } else if (value.length > max) {
                add(`${at}.${key} longer than ${max}`);
            }
        }
        if (
            override.showName !== undefined &&
            typeof override.showName !== 'boolean'
        ) {
            add(`${at}.showName not boolean`);
        }

        const headline = override.headline ?? sponsor.headline;
        if (
            override.showName === false &&
            typeof sponsor.name === 'string' &&
            !headline?.toLowerCase().includes(sponsor.name.trim().toLowerCase())
        ) {
            add(`${at}: showName false needs the name in the headline`);
        }
    }
};

const isPlainObject = (value) =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

export const checkBuildMode = ({ isStore, isMock, nodeEnv }) => {
    if (!isStore) {
        return;
    }
    if (isMock) {
        throw new Error('Store build with VISUS_MOCK set. Unset it.');
    }
    if (nodeEnv !== 'production') {
        throw new Error(
            `Store build needs NODE_ENV=production, got ${nodeEnv ?? 'unset'}.`
        );
    }
};

export const checkSponsorConfig = async (
    buildSponsors,
    sponsors = [...SPONSORS, ...MOCK_SPONSORS]
) => {
    const errors = [];
    const ids = new Set();

    for (const sponsor of sponsors) {
        const add = (msg) => errors.push(`${sponsor.id ?? '?'}: ${msg}`);

        if (!/^[a-z0-9-]+$/.test(sponsor.id ?? '')) add('invalid id');
        if (ids.has(sponsor.id)) add('duplicate id');
        ids.add(sponsor.id);

        for (const key of ['name', 'headline', 'subline', 'cta']) {
            if (typeof sponsor[key] !== 'string' || !sponsor[key].trim()) {
                add(`${key} missing`);
            }
        }
        for (const [key, max] of Object.entries(LIMITS)) {
            if (sponsor[key]?.length > max) add(`${key} longer than ${max}`);
        }

        checkCopy(sponsor, add);

        if (
            !Array.isArray(sponsor.placements) ||
            sponsor.placements.length < 1 ||
            sponsor.placements.some((p) => !PLACEMENTS.includes(p))
        ) {
            add('invalid placements');
        }
        if (typeof sponsor.active !== 'boolean') add('active not boolean');
        if (
            sponsor.activeUntil !== undefined &&
            !isCalendarDate(sponsor.activeUntil)
        ) {
            add('activeUntil not a YYYY-MM-DD date');
        }

        checkUrl(sponsor, add);
        await checkLogo(sponsor, add);
    }

    for (const placement of IN_PAGE_PLACEMENTS) {
        const active = buildSponsors.filter(
            (s) => s.active && s.placements?.includes(placement)
        );
        if (active.length > 1) {
            errors.push(`${placement}: more than one active sponsor`);
        }
    }

    if (errors.length > 0) {
        throw new Error(
            `Sponsor config check failed:\n- ${errors.join('\n- ')}`
        );
    }
};

export const DEV_SCREENSHOT_NEEDLES = [
    ...SCREENSHOT_PAGES.map((page) => page.url).filter(Boolean),
    DOWNLOAD_DIR,
    SCREENSHOT_MESSAGE,
    OFFSCREEN_TARGET,
    SCREENSHOT_TOGGLE_ID,
];

export const DEV_NEEDLES = [
    'Developer mode',
    'Reset sponsor notice',
    'Screenshot mode',
    'Dev builds only.',
    'mock build',
    'build-tag',
    'resetNotice',
    'reload_extension',
    'dev build',
];

export const KNOWN_COLLISIONS = new Map([
    [
        'Play',
        'font name in the FACEIT styles (contentFaceIt/components/style.js)',
    ],
]);

export const checkNoMockLeak = async (
    dirs,
    {
        storeSponsors = SPONSORS,
        mockSponsors = MOCK_SPONSORS,
        devNeedles = [...DEV_SCREENSHOT_NEEDLES, ...DEV_NEEDLES],
    } = {}
) => {
    const bundledStore = getBundledSponsors(storeSponsors);
    const creativeOf = (s) => [
        s.name,
        s.url,
        ...[s, ...Object.values(s.copy ?? {})]
            .flatMap((copy) => [copy.headline, copy.subline, copy.cta])
            .filter((text) => typeof text === 'string'),
    ];
    const storeStrings = new Set(
        bundledStore.flatMap((s) => [...creativeOf(s), s.logo])
    );
    const storeIds = new Set(bundledStore.map((s) => s.id));
    const needles = [
        MOCK_MANIFEST_NAME,
        ...mockSponsors
            .flatMap((s) => [...creativeOf(s), s.logo])
            .filter(
                (needle) =>
                    !storeStrings.has(needle) && !KNOWN_COLLISIONS.has(needle)
            ),
        ...mockSponsors.map((s) => s.id).filter((id) => !storeIds.has(id)),
        ...devNeedles,
    ].map((needle) => [
        needle,
        new RegExp(`(?<![\\w$])${needlePattern(needle)}(?![\\w$])`),
    ]);
    const storeLogos = bundledStore.map((s) => s.logo);
    const mockFiles = mockSponsors
        .map((s) => s.logo)
        .filter((logo) => !storeLogos.includes(logo));
    const mockHashes = new Map();
    for (const logo of mockFiles) {
        const file = resolveSponsorLogo(logo);
        if (file) mockHashes.set(hashOf(await readFile(file)), logo);
    }
    const errors = [];

    for (const dir of dirs) {
        for (const file of await listFiles(dir)) {
            const buffer = await readFile(file);
            const mockLogo = mockHashes.get(hashOf(buffer));
            if (mockLogo) {
                errors.push(`${file}: copy of mock file ${mockLogo}`);
            }

            const content = buffer.toString('utf8');
            for (const [needle, pattern] of needles) {
                if (pattern.test(content)) {
                    errors.push(`${file}: contains "${needle}"`);
                }
            }
        }
    }

    if (errors.length > 0) {
        throw new Error(`Mock leak check failed:\n- ${errors.join('\n- ')}`);
    }
};

export const checkStoreManifests = async (dirs, source) => {
    const sourceManifest =
        source ?? JSON.parse(await readFile('./src/manifest.json', 'utf8'));
    const allowed = new Set([
        ...(sourceManifest.permissions ?? []),
        ...(sourceManifest.host_permissions ?? []),
    ]);
    const errors = [];

    for (const dir of dirs) {
        const file = path.join(dir, 'manifest.json');
        const manifest = JSON.parse(await readFile(file, 'utf8'));
        const permissions = [
            ...(manifest.permissions ?? []),
            ...(manifest.optional_permissions ?? []),
            ...(manifest.host_permissions ?? []),
            ...(manifest.optional_host_permissions ?? []),
        ];

        for (const permission of permissions) {
            if (
                !allowed.has(permission) ||
                DEV_CHROME_PERMISSIONS.includes(permission)
            ) {
                errors.push(`${file}: permission "${permission}" not allowed`);
            }
        }
    }

    if (errors.length > 0) {
        throw new Error(
            `Store manifest check failed:\n- ${errors.join('\n- ')}`
        );
    }
};

const checkUrl = (sponsor, add) => {
    let url;
    try {
        url = new URL(sponsor.url);
    } catch {
        add('invalid url');
        return;
    }

    const domain = sponsor.domain?.toLowerCase();
    if (url.protocol !== 'https:') add('url not https');
    if (url.username || url.password || url.port)
        add('url has credentials or port');
    if (url.hash) add('url has fragment');
    if (
        !domain ||
        (url.hostname !== domain && !url.hostname.endsWith(`.${domain}`))
    ) {
        add('url not on sponsor domain');
    }
    for (const segment of url.pathname.split('/').filter(Boolean)) {
        if (!URL_PATH_SEGMENT.test(segment) || isIdLike(segment)) {
            add(`url path segment "${segment}" not allowed`);
        }
    }
    for (const [key, value] of url.searchParams) {
        if (!UTM_PARAMS.includes(key)) {
            add(`url param "${key}" not allowed (fixed utm_* only)`);
        } else if (!/^[\w.-]+$/.test(value) || isIdLike(value)) {
            add(`url param "${key}" has an invalid value`);
        }
    }
};

const checkLogo = async (sponsor, add) => {
    const logoPath = resolveSponsorLogo(sponsor.logo);
    if (!logoPath) {
        add(`logo must be sponsors/<file>: ${sponsor.logo}`);
        return;
    }

    // no symlink may lead outside the sponsor directory
    const realDir = await realpath(SPONSOR_ASSETS_DIR).catch(() => null);
    const realLogo = await realpath(logoPath).catch(() => null);
    if (!realDir || !realLogo) {
        add(`logo not found: ${logoPath}`);
        return;
    }
    if (path.dirname(realLogo) !== realDir) {
        add('logo outside src/assets/sponsors');
        return;
    }
    if (!/\.(svg|png|webp)$/i.test(sponsor.logo)) {
        add('logo must be svg, png or webp');
        return;
    }

    if (sponsor.logo.toLowerCase().endsWith('.svg')) {
        // namespace declarations are the only URLs an SVG logo may carry
        const svg = (await readFile(logoPath, 'utf8')).replace(
            /\sxmlns(?::\w+)?\s*=\s*["'][^"']*["']/g,
            ''
        );
        for (const [pattern, label] of SVG_FORBIDDEN) {
            if (pattern.test(svg)) add(`logo svg contains ${label}`);
        }
        checkSvgAllowlist(svg, add);
    }
};

const checkSvgAllowlist = (svg, add) => {
    const body = svg
        .replace(/<!--[\s\S]*?-->/g, '')
        .replace(/^\s*<\?xml[^>]*\?>/, '');
    if (/<\?/.test(body)) add('logo svg contains processing instruction');

    for (const [, name, attributes] of body.matchAll(SVG_TAG)) {
        if (!SVG_ELEMENTS.has(name)) {
            add(`logo svg element <${name}> not allowed`);
        }
        for (const [, attribute] of attributes.matchAll(SVG_ATTRIBUTE)) {
            if (!SVG_ATTRIBUTES.has(attribute)) {
                add(`logo svg attribute "${attribute}" not allowed`);
            }
        }
    }
};

const isIdLike = (value) => ID_LIKE.some((pattern) => pattern.test(value));

const isCalendarDate = (value) =>
    typeof value === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) &&
    new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;

const hashOf = (buffer) => createHash('sha256').update(buffer).digest('hex');

const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const needlePattern = (needle) =>
    [...needle]
        .map((char) => {
            const code = char.codePointAt(0);
            if (code < 0x80) {
                return escapeRegExp(char);
            }

            const hex = (digits) =>
                [...code.toString(16).padStart(digits, '0')]
                    .map((d) =>
                        /[a-f]/.test(d) ? `[${d}${d.toUpperCase()}]` : d
                    )
                    .join('');
            const escapes = [`\\\\u\\{0*${hex(1)}\\}`];
            if (code <= 0xffff) escapes.push(`\\\\u${hex(4)}`);
            if (code <= 0xff) escapes.push(`\\\\x${hex(2)}`);

            return `(?:${escapeRegExp(char)}|${escapes.join('|')})`;
        })
        .join('');

const listFiles = async (dir) => {
    const entries = await readdir(dir, {
        recursive: true,
        withFileTypes: true,
    });

    return entries
        .filter((entry) => entry.isFile())
        .map((entry) => path.join(entry.parentPath ?? entry.path, entry.name));
};
