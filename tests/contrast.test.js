import { afterAll, describe, expect, test } from 'bun:test';
import {
    getContrastRatio,
    getEffectiveBackground,
    getReadableTextColor,
} from '../src/contentSteam/helpers/contrast.js';

const originalGetComputedStyle = globalThis.getComputedStyle;
globalThis.getComputedStyle = (node) => ({ backgroundColor: node.background });
afterAll(() => {
    globalThis.getComputedStyle = originalGetComputedStyle;
});

const chain = (...backgrounds) =>
    backgrounds.reduceRight(
        (parentElement, background) => ({
            nodeType: 1,
            background,
            parentElement,
        }),
        null
    );

const parse = (css) => {
    const [r, g, b] = css.match(/\d+/g).map(Number);

    return { r, g, b, a: 1 };
};

const TRANSPARENT = 'rgba(0, 0, 0, 0)';
const STEAM_DARK = { r: 27, g: 40, b: 56, a: 1 };

describe('Steam contrast', () => {
    test('black on white is 21:1', () => {
        const black = { r: 0, g: 0, b: 0 };
        const white = { r: 255, g: 255, b: 255 };

        expect(getContrastRatio(black, white)).toBeCloseTo(21, 5);
        expect(getContrastRatio(white, black)).toBeCloseTo(21, 5);
    });

    test('transparent chain falls back to the Steam page colour', () => {
        expect(getEffectiveBackground(chain(TRANSPARENT, TRANSPARENT))).toEqual(
            STEAM_DARK
        );
    });

    test('translucent layers are composited onto the opaque ancestor', () => {
        const background = getEffectiveBackground(
            chain('rgba(255, 255, 255, 0.5)', 'rgb(0, 0, 0)', 'rgb(255, 0, 0)')
        );

        expect(background).toEqual({ r: 127.5, g: 127.5, b: 127.5, a: 1 });
    });

    for (const [name, background, light] of [
        ['Steam dark', TRANSPARENT, true],
        ['light panel', 'rgb(240, 240, 240)', false],
        ['mid grey', 'rgb(120, 120, 120)', false],
        ['translucent dark', 'rgba(0, 0, 0, 0.4)', true],
    ]) {
        test(`${name}: readable text of at least 4.5:1`, () => {
            const elem = chain(TRANSPARENT, background);
            const color = parse(getReadableTextColor(elem));

            expect(
                getContrastRatio(color, getEffectiveBackground(elem))
            ).toBeGreaterThanOrEqual(4.5);
            expect(color.r > 127).toBe(light);
        });
    }
});
