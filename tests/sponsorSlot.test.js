import { beforeEach, describe, expect, test } from 'bun:test';
import { setEnv } from './support/extension.js';

class FakeElement {
    constructor(tag) {
        this.tagName = tag.toUpperCase();
        this.className = '';
        this.children = [];
        this.dataset = {};
        this.listeners = {};
        this.text = '';
    }
    get textContent() {
        return this.text + this.children.map((c) => c.textContent).join('');
    }
    set textContent(value) {
        this.text = String(value);
        this.children = [];
    }
    append(...nodes) {
        this.children.push(...nodes);
    }
    replaceChildren(...nodes) {
        this.children = nodes;
    }
    addEventListener(type, fn) {
        this.listeners[type] = fn;
    }
    setAttribute() {}
}

globalThis.document = {
    createElement: (tag) => new FakeElement(tag),
    createElementNS: (_, tag) => new FakeElement(tag),
};

const { createSponsorSlot } = await import(
    '../src/shared/components/sponsorSlot.js'
);
const { createSponsorCard } = await import(
    '../src/popup/components/sponsorCard.js'
);

const sponsor = (values) => ({
    id: 'a',
    name: ' Acme',
    url: 'https://acme.example/?utm_source=visusgg',
    logo: 'sponsors/a.svg',
    headline: 'Headline',
    subline: 'Subline',
    cta: 'Go',
    ...values,
});

const texts = (elem) =>
    [elem.text, ...elem.children.flatMap(texts)].filter(Boolean);

const findByClass = (elem, className) =>
    elem.className.split(' ').includes(className)
        ? elem
        : elem.children
              .map((child) => findByClass(child, className))
              .find(Boolean);

beforeEach(() => setEnv({}));

describe('sponsor slot', () => {
    test('one safe link whose text starts with the ad label', () => {
        for (const variant of ['matchroom', 'profile']) {
            const slot = createSponsorSlot(sponsor(), { variant });

            expect(slot.tagName).toBe('A');
            expect(slot.className).toContain(`VisusGG-sponsor--${variant}`);
            expect(slot.href).toBe('https://acme.example/?utm_source=visusgg');
            expect(slot.target).toBe('_blank');
            expect(slot.rel).toBe('noopener noreferrer');
            expect(texts(slot)).toEqual([
                'Ad · via VisusGG',
                ' Acme',
                'Headline',
                'Subline',
                'Go',
            ]);
        }
    });

    test('profile copy without name row gives the compact slot', () => {
        const entry = sponsor({
            copy: {
                faceitProfile: {
                    headline: 'Warm up on Acme',
                    cta: 'Play',
                    showName: false,
                },
            },
        });
        const profile = createSponsorSlot(entry, { variant: 'profile' });

        expect(profile.className).toContain('VisusGG-sponsor--compact');
        expect(findByClass(profile, 'VisusGG-sponsor-name')).toBeUndefined();
        expect(texts(profile)).toEqual([
            'Ad · via VisusGG',
            'Warm up on Acme',
            'Subline',
            'Play',
        ]);

        const room = createSponsorSlot(entry, { variant: 'matchroom' });
        expect(room.className).not.toContain('VisusGG-sponsor--compact');
        expect(texts(room)).toEqual([
            'Ad · via VisusGG',
            ' Acme',
            'Headline',
            'Subline',
            'Go',
        ]);
    });

    test('logo tile falls back to the initial', () => {
        const slot = createSponsorSlot(sponsor());
        const tile = findByClass(slot, 'VisusGG-sponsor-logo');
        const [img] = tile.children;

        expect(img.src).toBe('ext://visusgg/sponsors/a.svg');
        img.listeners.error();
        expect(tile.textContent).toBe('A');

        const noLogo = createSponsorSlot(sponsor({ logo: undefined }));
        expect(findByClass(noLogo, 'VisusGG-sponsor-logo').textContent).toBe(
            'A'
        );
    });
});

test('popup sponsor card uses the sponsorsPage copy', () => {
    const card = createSponsorCard(
        sponsor({
            placements: ['faceitMatchroom', 'sponsorsPage'],
            copy: { sponsorsPage: { subline: 'Page subline' } },
        })
    );

    expect(findByClass(card, 'sponsor-line').textContent).toBe('Page subline');
});
