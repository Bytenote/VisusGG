export const SCREENSHOT_MESSAGE = 'visusgg-dev:take-screenshots';
export const OFFSCREEN_TARGET = 'visusgg-dev:offscreen';
export const SCREENSHOT_STATUS_KEY = 'visusggScreenshotRun';
export const SCREENSHOT_TOGGLE_ID = 'toggle-screenshot';
export const DOWNLOAD_DIR = 'visusgg-screenshots';

export const VIEWPORT = { width: 1440, height: 900, deviceScaleFactor: 2 };
// at deviceScaleFactor 2, stays below Chrome's 16384 px capture limit
export const MAX_CAPTURE_HEIGHT = 8000;
export const READY_TIMEOUT = 60_000;

const AD_ROOM = `document.querySelector('a.VisusGG-sponsor--matchroom')`;
const AD_PROFILE = `document.getElementById('VisusGG-profile-sponsor')`;
const STEAM_PANEL = `document.getElementById('VisusGG-container')`;
const SCREENSHOT_CLASS = `document.documentElement.classList.contains('VisusGG-screenshot')`;

const popupScreenshotPage = (page) => ({
    id: 'popup',
    extensionPath: `popup.html?screenshot=${page}`,
    ready: `document.querySelector('.page-active')?.dataset.page === ${JSON.stringify(page)} && document.getElementById('build-tag').hidden`,
    waitsFor: `the ${page} page of the popup`,
    shots: [
        {
            name: page,
            target: `document.getElementById('main')`,
            margin: 0,
        },
    ],
});

export const SCREENSHOT_PAGES = [
    {
        id: 'faceit-room',
        url: 'https://www.faceit.com/en/cs2/room/1-876caf9c-ce39-44a4-bf20-d169ca92d450',
        ready: `!!${AD_ROOM} && ${SCREENSHOT_CLASS}`,
        waitsFor: 'the VisusGG ad slot in the match room',
        shots: [
            { name: 'full' },
            { name: 'ad', target: AD_ROOM, margin: 40 },
            { name: 'column', target: `${AD_ROOM}.parentElement`, margin: 24 },
            {
                name: 'room',
                target: `${AD_ROOM}.parentElement.parentElement`,
                margin: 16,
            },
        ],
    },
    {
        id: 'faceit-profile',
        url: 'https://www.faceit.com/de/players/donk666',
        ready: `!!${AD_PROFILE} && ${SCREENSHOT_CLASS}`,
        waitsFor: 'the VisusGG ad slot on the profile',
        shots: [
            { name: 'full' },
            { name: 'ad', target: AD_PROFILE, margin: 40 },
            {
                name: 'column',
                target: `${AD_PROFILE}.parentElement`,
                margin: { top: 20, right: 24, bottom: 24, left: 24 },
            },
            {
                name: 'aside',
                target: `${AD_PROFILE}.closest('aside')`,
                margin: 24,
            },
        ],
    },
    {
        id: 'steam-profile',
        url: 'https://steamcommunity.com/profiles/76561198119651364/',
        ready: `!!document.querySelector('#VisusGG-content-container[data-hydrated="true"]') && !!document.querySelector('#VisusGG-sponsor-line[data-state="filled"]') && ${SCREENSHOT_CLASS}`,
        waitsFor: 'the VisusGG showcase with its sponsor line',
        shots: [
            { name: 'full' },
            { name: 'showcase', target: STEAM_PANEL, margin: 32 },
            {
                name: 'context',
                target: `[document.querySelector('.profile_header'), ${STEAM_PANEL}]`,
                margin: 32,
            },
        ],
    },
    /* @__PURE__ */ popupScreenshotPage('faceit'),
    /* @__PURE__ */ popupScreenshotPage('steam'),
    /* @__PURE__ */ popupScreenshotPage('sponsors'),
];

export const unionRects = (rects) => {
    const valid = rects.filter((r) => r && r.width > 0 && r.height > 0);
    if (valid.length < 1) {
        return null;
    }

    const left = Math.min(...valid.map((r) => r.x));
    const top = Math.min(...valid.map((r) => r.y));
    const right = Math.max(...valid.map((r) => r.x + r.width));
    const bottom = Math.max(...valid.map((r) => r.y + r.height));

    return { x: left, y: top, width: right - left, height: bottom - top };
};

export const computeClip = (rect, margin, page) => {
    const m =
        typeof margin === 'number'
            ? { top: margin, right: margin, bottom: margin, left: margin }
            : margin;
    const left = Math.max(0, Math.floor(rect.x - m.left));
    const top = Math.max(0, Math.floor(rect.y - m.top));
    const right = Math.min(
        page.width,
        Math.ceil(rect.x + rect.width + m.right)
    );
    const bottom = Math.min(
        page.height,
        Math.ceil(rect.y + rect.height + m.bottom)
    );

    return {
        x: left,
        y: top,
        width: Math.max(1, right - left),
        height: Math.max(1, bottom - top),
        scale: 1,
    };
};

export const getFullPageHeight = ({
    viewportHeight,
    documentHeight,
    hiddenScrollHeight = 0,
}) =>
    Math.min(
        MAX_CAPTURE_HEIGHT,
        Math.ceil(
            Math.max(
                viewportHeight,
                documentHeight,
                viewportHeight + hiddenScrollHeight
            )
        )
    );

export const formatRunStamp = (date) => {
    const pad = (n) => String(n).padStart(2, '0');

    return (
        `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
        `_${pad(date.getHours())}-${pad(date.getMinutes())}-${pad(date.getSeconds())}`
    );
};

export const getScreenshotPath = (stamp, pageId, shotName) =>
    `${DOWNLOAD_DIR}/${stamp}/${pageId}-${shotName}.png`;
