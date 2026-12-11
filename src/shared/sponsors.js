/**
 * Sponsor entries are bundled, never fetched; the build validates each one
 * (scripts/lib/checks.js).
 *
 * - `id`: unique, kebab-case
 * - `name`: shown as text
 * - `url`: https on `domain` or a subdomain; fixed path (e.g. /ref/<code>) and
 *   fixed utm_* parameters only
 * - `domain`: the sponsor's own domain
 * - `logo`: 'sponsors/<file>' (svg, png or webp in src/assets/sponsors/)
 * - `headline`, `subline`, `cta`: at most 32, 40 and 10 chars
 * - `placements`: subset of PLACEMENTS
 * - `copy`: optional overrides per placement of the entry, e.g. `{ faceitProfile:
 *   { headline, subline, cta, showName } }`, same limits; `showName: false`
 *   hides the name row and needs the name in the headline. sponsorsPage takes
 *   only subline, steamProfile nothing.
 * - `active`: true to show it
 * - `activeUntil`: optional 'YYYY-MM-DD', last day shown (local date)
 */

export const PLACEMENTS = [
    'faceitMatchroom',
    'faceitProfile',
    'steamProfile',
    'sponsorsPage',
];
export const IN_PAGE_PLACEMENTS = [
    'faceitMatchroom',
    'faceitProfile',
    'steamProfile',
];

export const SPONSORS = [
    {
        id: 'xplay',
        name: 'xplay.gg',
        url: 'https://xplay.gg/ref/visusgg',
        domain: 'xplay.gg',
        logo: 'sponsors/xplay.svg',
        headline: 'Warm up before the match',
        subline: 'Retake · Deathmatch · Aim · 5v5 servers',
        cta: 'Play',
        copy: {
            faceitProfile: {
                headline: 'Warm up on xplay.gg',
                showName: false,
            },
        },
        placements: [...PLACEMENTS],
        active: true,
    },
];
