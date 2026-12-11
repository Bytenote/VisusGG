import { afterAll, describe, expect, mock, test } from 'bun:test';
import { env } from './support/extension.js';

let screenshotMode = true;
mock.module('../src/shared/env.js', () => ({
    ...env,
    isDevMode: () => false,
    isScreenshotMode: () => screenshotMode,
}));

const classes = new Set();
const byId = new Map();
const head = {
    append: (elem) => {
        byId.set(elem.id, elem);
        elem.remove = () => byId.delete(elem.id);
    },
};
const names = [{ textContent: 'RealName' }];
const originalDocument = globalThis.document;
afterAll(() => {
    globalThis.document = originalDocument;
});
globalThis.document = {
    documentElement: {
        classList: {
            add: (c) => classes.add(c),
            remove: (c) => classes.delete(c),
        },
    },
    head,
    createElement: () => ({}),
    getElementById: (id) => byId.get(id) ?? null,
    querySelectorAll: (selector) =>
        selector === '.profile_header .actual_persona_name' ? names : [],
};

const { updatePageScreenshotMode } = await import(
    '../src/contentSteam/features/screenshotMode.js'
);

describe('Steam page screenshot mode', () => {
    test('renames the persona and hides identifying parts, reversibly', () => {
        screenshotMode = true;
        updatePageScreenshotMode();
        updatePageScreenshotMode();

        expect(names[0].textContent).toBe('VisusGG');
        expect(classes.has('VisusGG-screenshot')).toBe(true);
        const css = byId.get('VisusGG-steam-screenshot-styling').textContent;
        for (const selector of [
            '.profile_customization:has(.trade_showcase)',
            '.profile_comment_area',
            '#header_wallet_balance',
        ]) {
            expect(css).toContain(`html.VisusGG-screenshot ${selector}`);
        }
        expect(css).not.toContain('myscreenshots');

        screenshotMode = false;
        updatePageScreenshotMode();

        expect(names[0].textContent).toBe('RealName');
        expect(classes.size).toBe(0);
        expect(byId.size).toBe(0);
    });
});
