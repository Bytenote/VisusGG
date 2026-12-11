import { PLACEMENTS } from './sponsors';

export const MOCK_SPONSORS = [
    {
        id: 'mock-xplay',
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
