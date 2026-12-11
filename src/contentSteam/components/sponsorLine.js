import { EXTENSION_NAME } from '../../shared/constants';
import {
    getActiveSponsor,
    getSteamLineParts,
    shouldShowSponsor,
} from '../../shared/helpers/sponsors';
import { getSyncStorage } from '../../shared/storage';
import { getReadableTextColor } from '../helpers/contrast';

const PLACEMENT = 'steamProfile';
const LINE_ID = `${EXTENSION_NAME}-sponsor-line`;
const TEXT_CLASS = `${LINE_ID}-text`;

export const createSponsorLineSlot = () => {
    const slot = document.createElement('div');

    slot.id = LINE_ID;
    setSlot(slot, isWantedBySettings() ? 'empty' : 'collapsed');

    return slot;
};

export const syncSponsorLine = () => {
    const slot = document.getElementById(LINE_ID);
    if (!slot) {
        return;
    }

    const contentContainer = document.getElementById(
        `${EXTENSION_NAME}-content-container`
    );
    const hydrated = contentContainer?.dataset.hydrated === 'true';

    if (!isWantedBySettings()) {
        setSlot(slot, 'collapsed');
    } else if (!hydrated) {
        setSlot(slot, 'empty');
    } else if (slot.dataset.state !== 'filled') {
        const parts = createLineParts(getActiveSponsor(PLACEMENT));
        if (parts) {
            setSlot(slot, 'filled', parts);
            slot.style.color = getReadableTextColor(slot);
        } else {
            setSlot(slot, 'empty');
        }
    }

    placeSlot(slot);
    if (slot.dataset.state !== 'collapsed') {
        alignToStatsBox(slot);
        fitGaps(slot);
        if (document.fonts?.status === 'loading') {
            document.fonts.ready.then(syncSponsorLine);
        }
    }
};

// Steam drops the stats box's 9 px margin only while the box is the last child
const placeSlot = (slot) => {
    const block = slot.parentElement;
    const box = [...(block?.children ?? [])].find((elem) => elem !== slot);
    if (!box) {
        return;
    }

    const collapsed = slot.dataset.state === 'collapsed';
    if (collapsed && slot.nextElementSibling !== box) {
        box.before(slot);
    } else if (!collapsed && slot.previousElementSibling !== box) {
        box.after(slot);
    }
};

const alignToStatsBox = (slot) => {
    const box = slot.previousElementSibling;
    if (!box) {
        return;
    }

    slot.style.marginLeft = '';
    slot.style.marginRight = '';
    const boxRect = box.getBoundingClientRect();
    const slotRect = slot.getBoundingClientRect();
    slot.style.marginLeft = `${Math.round(boxRect.left - slotRect.left)}px`;
    slot.style.marginRight = `${Math.round(slotRect.right - boxRect.right)}px`;
};

export const GAP = 4;

const fitGaps = (slot) => {
    const box = slot.previousElementSibling;
    const panel = slot.parentElement?.parentElement;
    if (!box || !panel) {
        return;
    }

    slot.style.marginTop = '';
    slot.style.marginBottom = '';
    const slotRect = slot.getBoundingClientRect();
    const ink = measureInk(slot);
    if (!(slotRect.height > 0) || !ink) {
        return;
    }

    const steamGap = slotRect.top - box.getBoundingClientRect().bottom;
    const wanted = GAP - (ink.top - slotRect.top);
    const marginTop = toDevicePixels(
        wanted < steamGap && steamGap > 0 ? wanted - steamGap : wanted
    );
    slot.style.marginTop = `${marginTop}px`;

    const shift = slot.getBoundingClientRect().top - slotRect.top;
    const gap = panel.getBoundingClientRect().bottom - (ink.bottom + shift);
    slot.style.marginBottom = `${toDevicePixels(GAP - gap)}px`;
};

const toDevicePixels = (px) => {
    const ratio = globalThis.devicePixelRatio || 1;

    return Math.round(px * ratio) / ratio;
};

const INK_SAMPLE = 'VisusGG · sponsored by';

const getInkSample = () => {
    const parts = getSteamLineParts(getActiveSponsor(PLACEMENT));

    return parts ? `${parts.prefix}${parts.name}` : INK_SAMPLE;
};

const measureInk = (slot) => {
    const probe = document.createElement('span');
    const marker = document.createElement('span');
    probe.className = `${LINE_ID}-probe`;
    probe.textContent = '\u200b';
    marker.style.display = 'inline-block';
    probe.append(marker);
    (slot.children[0] ?? slot).append(probe);
    const baseline = marker.getBoundingClientRect().bottom;
    const contentArea = probe.getBoundingClientRect();
    probe.remove();

    const glyphs = measureGlyphs(getComputedStyle(slot), getInkSample());
    if (!glyphs || !(contentArea.bottom > contentArea.top)) {
        return null;
    }

    return {
        top: baseline - glyphs.ascent,
        bottom: Math.max(contentArea.bottom, baseline + glyphs.descent),
    };
};

// Chrome rounds glyph bounds outwards to whole pixels
const GLYPH_SCALE = 10;

const measureGlyphs = (style, sample) => {
    const context = document.createElement('canvas').getContext?.('2d');
    if (!context) {
        return null;
    }

    let ascent = 0;
    let descent = 0;
    for (const weight of [style.fontWeight, '700']) {
        const size = parseFloat(style.fontSize) * GLYPH_SCALE;
        context.font = `${style.fontStyle} ${weight} ${size}px ${style.fontFamily}`;
        const metrics = context.measureText(sample);
        ascent = Math.max(
            ascent,
            metrics.actualBoundingBoxAscent / GLYPH_SCALE
        );
        descent = Math.max(
            descent,
            metrics.actualBoundingBoxDescent / GLYPH_SCALE
        );
    }

    return ascent > 0 ? { ascent, descent } : null;
};

const isWantedBySettings = () =>
    !!getSyncStorage('usesSteam') && shouldShowSponsor(PLACEMENT);

const setSlot = (slot, state, nodes = []) => {
    const text = document.createElement('span');
    text.className = TEXT_CLASS;
    text.append(...nodes);
    slot.dataset.state = state;
    slot.replaceChildren(text);
};

const createLineParts = (sponsor) => {
    const parts = getSteamLineParts(sponsor);
    if (!parts || !isHttpsUrl(parts.url)) {
        return null;
    }

    const link = document.createElement('a');

    link.href = parts.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    const name = document.createElement('span');
    name.className = `${LINE_ID}-name`;
    name.textContent = parts.name;
    link.append(name, createExternalIcon());

    return [document.createTextNode(parts.prefix), link];
};

const createExternalIcon = () => {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', `${LINE_ID}-icon`);
    svg.setAttribute('viewBox', '0 0 10 10');
    svg.setAttribute('aria-hidden', 'true');

    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', 'M3 1h6v6M9 1 1 9');
    svg.append(path);

    return svg;
};

const isHttpsUrl = (url) => {
    try {
        return new URL(url).protocol === 'https:';
    } catch {
        return false;
    }
};
