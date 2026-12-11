import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { resetBrowser, setEnv } from './support/extension.js';

const text = { baseline: 13, contentBottom: 16, ascent: 11, descent: 3 };

class FakeElement {
    constructor(tag) {
        this.tagName = tag.toUpperCase();
        this.nodeType = 1;
        this.children = [];
        this.dataset = {};
        this.style = {};
        this.parentElement = null;
        this.rect = { left: 0, right: 0 };
        this.layout = null;
    }
    get textContent() {
        return this.children
            .map((c) => (c.nodeType === 3 ? c.data : c.textContent))
            .join('');
    }
    set textContent(value) {
        this.children = [{ nodeType: 3, data: String(value) }];
    }
    get previousElementSibling() {
        const siblings = this.parentElement?.children ?? [];

        return siblings[siblings.indexOf(this) - 1] ?? null;
    }
    get nextElementSibling() {
        const siblings = this.parentElement?.children ?? [];
        const index = siblings.indexOf(this);

        return index < 0 ? null : (siblings[index + 1] ?? null);
    }
    before(node) {
        node.remove?.();
        const siblings = this.parentElement.children;
        siblings.splice(siblings.indexOf(this), 0, node);
        node.parentElement = this.parentElement;
    }
    after(node) {
        node.remove?.();
        const siblings = this.parentElement.children;
        siblings.splice(siblings.indexOf(this) + 1, 0, node);
        node.parentElement = this.parentElement;
    }
    append(...nodes) {
        nodes.forEach((node) => (node.parentElement = this));
        this.children.push(...nodes);
    }
    replaceChildren(...nodes) {
        this.children = [];
        this.append(...nodes);
    }
    remove() {
        const siblings = this.parentElement?.children ?? [];
        if (!siblings.includes(this)) {
            return;
        }
        siblings.splice(siblings.indexOf(this), 1);
        this.parentElement = null;
    }
    setAttribute() {}
    getContext() {
        return {
            font: '',
            measureText(sample) {
                const scale = parseFloat(this.font.split(' ')[2]) / 12;
                const accent = sample.includes('É') ? 2 : 0;

                return {
                    actualBoundingBoxAscent: (text.ascent + accent) * scale,
                    actualBoundingBoxDescent: text.descent * scale,
                };
            },
        };
    }
    getBoundingClientRect() {
        if (this.layout) {
            return this.layout();
        }
        if (this.className?.endsWith('-text')) {
            return this.parentElement.getBoundingClientRect();
        }
        if (this.className?.endsWith('-probe')) {
            const top = this.parentElement.getBoundingClientRect().top;

            return { top: top + 1, bottom: top + text.contentBottom };
        }
        if (this.style.display === 'inline-block') {
            const top =
                this.parentElement.parentElement.getBoundingClientRect().top;

            return { bottom: top + text.baseline };
        }
        const left = parseFloat(this.style.marginLeft) || 0;
        const right = parseFloat(this.style.marginRight) || 0;

        return {
            ...this.rect,
            left: this.rect.left + left,
            right: this.rect.right - right,
        };
    }
}

const elements = {};
const originals = {
    document: globalThis.document,
    getComputedStyle: globalThis.getComputedStyle,
};
afterAll(() => Object.assign(globalThis, originals));
globalThis.document = {
    createElement: (tag) => new FakeElement(tag),
    createElementNS: (ns, tag) => new FakeElement(tag),
    createTextNode: (data) => ({ nodeType: 3, data }),
    getElementById: (id) => elements[id] ?? null,
};
globalThis.getComputedStyle = () => ({
    backgroundColor: 'rgba(0, 0, 0, 0)',
    fontStyle: 'normal',
    fontWeight: '400',
    fontSize: '12px',
    fontFamily: '"Motiva Sans", sans-serif',
});

const { updateSyncStorage, initStorage } = await import(
    '../src/shared/storage.js'
);
const { createSponsorLineSlot, syncSponsorLine } = await import(
    '../src/contentSteam/components/sponsorLine.js'
);

beforeAll(async () => {
    resetBrowser();
    await initStorage();
    setEnv({
        TARGET: 'chrome',
        BUILD_SPONSORS: [
            {
                id: 'a',
                name: 'A',
                url: 'https://a.example/',
                logo: 'sponsors/a.svg',
                placements: ['steamProfile'],
                active: true,
            },
        ],
    });
    updateSyncStorage('usesSteam', true);
    updateSyncStorage('showSponsors', true);
});

const hydrated = () => {
    elements['VisusGG-content-container'] = {
        dataset: { hydrated: 'true' },
    };
};

describe('Steam sponsor line', () => {
    test('fills below the stats box, as wide as the box', () => {
        const outer = new FakeElement('div');
        const box = new FakeElement('div');
        const slot = createSponsorLineSlot();
        outer.rect = { left: 100, right: 740 };
        box.rect = { left: 116, right: 724 };
        slot.rect = { left: 110, right: 730 };
        outer.append(box, slot);
        elements[slot.id] = slot;
        hydrated();

        syncSponsorLine();

        expect(slot.dataset.state).toBe('filled');
        expect(slot.textContent).toBe('VisusGG · sponsored by A');
        expect(slot.children).toHaveLength(1);
        const link = slot.children[0].children[1];
        expect(link.children.map((c) => c.tagName)).toEqual(['SPAN', 'SVG']);
        const { left, right } = slot.getBoundingClientRect();
        expect([left, right]).toEqual([box.rect.left, box.rect.right]);
    });

    const mountInPanel = (boxMargin) => {
        const panel = new FakeElement('div');
        const outer = new FakeElement('div');
        const box = new FakeElement('div');
        const slot = createSponsorLineSlot();
        box.rect = { left: 0, right: 0, top: 100, bottom: 200 };
        slot.layout = () => {
            const margin = parseFloat(slot.style.marginTop) || 0;
            const top =
                200 +
                (margin < 0 ? boxMargin + margin : Math.max(boxMargin, margin));

            return { left: 0, right: 0, top, bottom: top + 16, height: 16 };
        };
        panel.layout = () => ({
            bottom:
                slot.getBoundingClientRect().bottom +
                11 +
                (parseFloat(slot.style.marginBottom) || 0),
        });
        outer.append(box, slot);
        panel.append(outer);
        elements[slot.id] = slot;

        return { panel, box, slot };
    };

    const inkGaps = ({ panel, box, slot }) => {
        const top = slot.getBoundingClientRect().top;

        return {
            above: top + text.baseline - text.ascent - box.rect.bottom,
            below:
                panel.getBoundingClientRect().bottom -
                (top +
                    Math.max(text.contentBottom, text.baseline + text.descent)),
        };
    };

    test.each([9, 0])(
        'leaves 4 px from the text to the box and the panel bottom (box margin %i px)',
        (boxMargin) => {
            const mounted = mountInPanel(boxMargin);
            hydrated();

            syncSponsorLine();
            syncSponsorLine();

            expect(inkGaps(mounted)).toEqual({ above: 4, below: 4 });
        }
    );

    test('filling the line moves nothing', () => {
        const { slot } = mountInPanel(9);
        elements['VisusGG-content-container'] = { dataset: {} };
        syncSponsorLine();
        const empty = { ...slot.style };
        expect(slot.dataset.state).toBe('empty');

        hydrated();
        syncSponsorLine();

        expect(slot.dataset.state).toBe('filled');
        expect(slot.style.marginTop).toBe(empty.marginTop);
        expect(slot.style.marginBottom).toBe(empty.marginBottom);
    });

    test('moves before the stats box while collapsed', () => {
        const { box, slot } = mountInPanel(9);
        hydrated();
        updateSyncStorage('showSponsors', false);
        syncSponsorLine();

        expect(slot.dataset.state).toBe('collapsed');
        expect(slot.nextElementSibling).toBe(box);

        updateSyncStorage('showSponsors', true);
        syncSponsorLine();

        expect(slot.previousElementSibling).toBe(box);
    });

    test('counts the glyphs of the sponsor name in the gap above', () => {
        setEnv({
            BUILD_SPONSORS: [
                {
                    id: 'e',
                    name: 'Élite',
                    url: 'https://e.example/',
                    logo: 'sponsors/e.svg',
                    placements: ['steamProfile'],
                    active: true,
                },
            ],
        });
        const mounted = mountInPanel(9);
        hydrated();
        syncSponsorLine();
        const top = mounted.slot.getBoundingClientRect().top;
        const above =
            top + text.baseline - (text.ascent + 2) - mounted.box.rect.bottom;

        expect(above).toBe(4);
    });

    test('keeps Steam spacing when the line is not laid out', () => {
        const { slot } = mountInPanel(9);
        slot.layout = () => ({
            left: 0,
            right: 0,
            top: 0,
            bottom: 0,
            height: 0,
        });
        hydrated();

        syncSponsorLine();

        expect(slot.style.marginTop).toBe('');
        expect(slot.style.marginBottom).toBe('');
    });
});
