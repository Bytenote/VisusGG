import { getStorageDefault } from '../shared/constants';
import {
    computeClip,
    DOWNLOAD_DIR,
    formatRunStamp,
    getFullPageHeight,
    getScreenshotPath,
    MAX_CAPTURE_HEIGHT,
    OFFSCREEN_TARGET,
    READY_TIMEOUT,
    SCREENSHOT_MESSAGE,
    SCREENSHOT_PAGES,
    SCREENSHOT_STATUS_KEY,
    unionRects,
    VIEWPORT,
} from '../shared/devScreenshots';
import { TARGET } from '../shared/env';
import { logger } from '../shared/logger';

const OFFSCREEN_PATH = 'background/offscreen.html';
const POLL_INTERVAL = 500;
const SETTLE_TIMEOUT = 10_000;
const SETTLE_PAUSE = 1_000;
const CAPTURE_TIMEOUT = 30_000;
const DOWNLOAD_TIMEOUT = 60_000;
const WINDOW_SIZE = { width: 1500, height: 1000 };

let isRunning = false;

export const initScreenshotRunner = () => {
    if (TARGET !== 'chrome') {
        return;
    }

    chrome.runtime.onMessage.addListener((message, _, sendResponse) => {
        if (message?.type !== SCREENSHOT_MESSAGE) {
            return;
        }

        if (isRunning) {
            sendResponse({ ok: false, error: 'A run is already in progress.' });
        } else {
            runScreenshots();
            sendResponse({ ok: true });
        }
    });

    chrome.storage.session
        .get(SCREENSHOT_STATUS_KEY)
        .then((res) => {
            if (res[SCREENSHOT_STATUS_KEY]?.state === 'running') {
                return setStatus(
                    'error',
                    'Interrupted: the background service worker restarted. Take the screenshots again.'
                );
            }
        })
        .catch((err) => logger.error(err));
};

const runScreenshots = async () => {
    isRunning = true;
    const stamp = formatRunStamp(new Date());
    let windowId = null;
    let previousMode = false;
    let saved = 0;
    let succeeded = false;

    try {
        await setStatus('running', 'Starting...');

        const stored = await chrome.storage.local.get([
            'screenshotMode',
            'showSponsors',
        ]);
        previousMode = stored.screenshotMode === true;
        const showSponsors =
            stored.showSponsors ?? getStorageDefault('showSponsors');
        if (showSponsors !== true) {
            throw new Error(
                '"Show sponsor content" is off. Turn it on on the Sponsors page and try again.'
            );
        }
        await chrome.storage.local.set({ screenshotMode: true });

        const win = await chrome.windows.create({
            url: 'about:blank',
            focused: true,
            ...WINDOW_SIZE,
        });
        windowId = win.id;
        const tabId = win.tabs[0].id;

        for (const [index, page] of SCREENSHOT_PAGES.entries()) {
            const prefix = `${page.id} (${index + 1}/${SCREENSHOT_PAGES.length})`;
            const report = (text) => setStatus('running', `${prefix}: ${text}`);

            saved += await capturePage(tabId, page, stamp, report);
        }

        succeeded = true;
        await setStatus(
            'done',
            `Saved ${saved} screenshots to Downloads/${DOWNLOAD_DIR}/${stamp}.`
        );
    } catch (err) {
        logger.error('Screenshots failed:', err);
        await setStatus(
            'error',
            `Failed: ${err?.message ?? err}${windowId ? ' The screenshot window stays open.' : ''}`
        );
    } finally {
        await chrome.storage.local
            .set({ screenshotMode: previousMode })
            .catch((err) => logger.error(err));
        await chrome.offscreen.closeDocument().catch(() => {});
        if (succeeded && windowId) {
            await chrome.windows.remove(windowId).catch(() => {});
        }
        isRunning = false;
    }
};

const capturePage = async (tabId, page, stamp, report) => {
    const target = { tabId };
    const url = page.url ?? chrome.runtime.getURL(page.extensionPath);

    await chrome.debugger.attach(target, '1.3');
    try {
        await setViewportHeight(target, VIEWPORT.height);
        await send(target, 'Emulation.setScrollbarsHidden', {
            hidden: true,
        }).catch(() => {});

        await report('loading');
        await navigate(tabId, url);
        await report(`waiting for ${page.waitsFor}`);
        await waitUntilReady(target, page);
        await report('settling');
        await settle(target);

        const anchor = page.shots.find((shot) => shot.target)?.target;
        const heights = await evaluate(target, heightsExpression(anchor));
        await setViewportHeight(target, getFullPageHeight(heights));
        await settle(target);

        const { bounds, targets } = await evaluate(
            target,
            measureExpression(page.shots)
        );
        let count = 0;

        for (const shot of page.shots) {
            const clip = shot.target
                ? getTargetClip(targets[shot.name], shot.margin, bounds)
                : { x: 0, y: 0, ...bounds, scale: 1 };
            if (!clip) {
                logger.warn(`${page.id}-${shot.name}: target not found`);
                continue;
            }

            await report(`capturing ${shot.name}`);
            const { data } = await withTimeout(
                send(target, 'Page.captureScreenshot', {
                    format: 'png',
                    clip,
                    fromSurface: true,
                    captureBeyondViewport: !shot.target,
                }),
                CAPTURE_TIMEOUT,
                'Screenshot timed out. Keep the screenshot window in front.'
            );
            await savePng(data, getScreenshotPath(stamp, page.id, shot.name));
            count += 1;
        }

        return count;
    } finally {
        await send(target, 'Emulation.clearDeviceMetricsOverride').catch(
            () => {}
        );
        await chrome.debugger.detach(target).catch(() => {});
    }
};

const getTargetClip = (rects, margin, bounds) => {
    const rect = unionRects(rects ?? []);

    return rect ? computeClip(rect, margin, bounds) : null;
};

const setViewportHeight = (target, height) =>
    send(target, 'Emulation.setDeviceMetricsOverride', {
        width: VIEWPORT.width,
        height,
        deviceScaleFactor: VIEWPORT.deviceScaleFactor,
        mobile: false,
    });

const navigate = (tabId, url) =>
    new Promise((resolve, reject) => {
        const origin = new URL(url).origin;
        const done = () => {
            clearTimeout(timer);
            chrome.tabs.onUpdated.removeListener(onUpdated);
        };
        const onUpdated = (id, info, tab) => {
            if (
                id === tabId &&
                info.status === 'complete' &&
                tab.url &&
                new URL(tab.url).origin === origin
            ) {
                done();
                resolve();
            }
        };
        const timer = setTimeout(() => {
            done();
            reject(new Error(`Loading ${url} timed out.`));
        }, READY_TIMEOUT);

        chrome.tabs.onUpdated.addListener(onUpdated);
        chrome.tabs.update(tabId, { url }).catch((err) => {
            done();
            reject(err);
        });
    });

const waitUntilReady = async (target, page) => {
    const deadline = Date.now() + READY_TIMEOUT;

    while (Date.now() < deadline) {
        const isReady = await evaluate(target, page.ready).catch(() => false);
        if (isReady === true) {
            return;
        }

        await sleep(POLL_INTERVAL);
    }

    logger.warn(
        'Check: logged in on FACEIT, FACEIT/Steam features on, an active sponsor in this build (mock build).'
    );
    throw new Error(
        `${page.id}: no ${page.waitsFor} after ${READY_TIMEOUT / 1000} s.`
    );
};

const settle = async (target) => {
    await evaluate(
        target,
        `(async () => {
            await document.fonts.ready;
            const deadline = Date.now() + ${SETTLE_TIMEOUT};
            while (Date.now() < deadline && [...document.images].some((img) => !img.complete)) {
                await new Promise((resolve) => setTimeout(resolve, 200));
            }
            return true;
        })()`,
        { awaitPromise: true }
    );
    await sleep(SETTLE_PAUSE);
};

const heightsExpression = (anchor) => `(() => {
    window.scrollTo(0, 0);
    let hiddenScrollHeight = 0;
    let elem = (() => { try { const t = ${anchor ?? 'null'}; return Array.isArray(t) ? t[0] : t; } catch { return null; } })();
    for (elem = elem?.parentElement; elem && elem !== document.documentElement; elem = elem.parentElement) {
        const { overflowY } = getComputedStyle(elem);
        if (overflowY === 'auto' || overflowY === 'scroll') {
            hiddenScrollHeight += Math.max(0, elem.scrollHeight - elem.clientHeight);
            elem.scrollTop = 0;
        }
    }
    return {
        viewportHeight: window.innerHeight,
        documentHeight: document.documentElement.scrollHeight,
        hiddenScrollHeight,
    };
})()`;

const measureExpression = (shots) => `(() => {
    const rectOf = (elem) => {
        if (!(elem instanceof Element)) return null;
        const r = elem.getBoundingClientRect();
        return { x: r.left + window.scrollX, y: r.top + window.scrollY, width: r.width, height: r.height };
    };
    const rectsOf = (get) => {
        try {
            const value = get();
            return (Array.isArray(value) ? value : [value]).map(rectOf);
        } catch {
            return [];
        }
    };
    const root = document.documentElement;
    return {
        bounds: {
            width: Math.max(root.scrollWidth, window.innerWidth),
            height: Math.min(${MAX_CAPTURE_HEIGHT}, Math.max(root.scrollHeight, window.innerHeight)),
        },
        targets: {
            ${shots
                .filter((shot) => shot.target)
                .map(
                    (shot) =>
                        `${JSON.stringify(shot.name)}: rectsOf(() => ${shot.target})`
                )
                .join(',\n')}
        },
    };
})()`;

const evaluate = async (target, expression, { awaitPromise = false } = {}) => {
    const res = await send(target, 'Runtime.evaluate', {
        expression,
        returnByValue: true,
        awaitPromise,
    });
    if (res.exceptionDetails) {
        throw new Error(
            res.exceptionDetails.exception?.description ??
                res.exceptionDetails.text
        );
    }

    return res.result?.value;
};

const send = (target, method, params) =>
    chrome.debugger.sendCommand(target, method, params);

// service workers lack URL.createObjectURL; data URLs over 2 MB fail to download
const savePng = async (base64, filename) => {
    await ensureOffscreenDocument();
    const { url } = await chrome.runtime.sendMessage({
        target: OFFSCREEN_TARGET,
        type: 'createBlobUrl',
        data: base64,
    });

    try {
        const id = await chrome.downloads.download({
            url,
            filename,
            conflictAction: 'uniquify',
            saveAs: false,
        });
        await waitForDownload(id);
        logger.info(`Saved ${filename}`);
    } finally {
        await chrome.runtime
            .sendMessage({ target: OFFSCREEN_TARGET, type: 'revoke', url })
            .catch(() => {});
    }
};

const ensureOffscreenDocument = async () => {
    if (await chrome.offscreen.hasDocument()) {
        return;
    }

    await chrome.offscreen.createDocument({
        url: OFFSCREEN_PATH,
        reasons: ['BLOBS'],
        justification: 'Download screenshots (dev builds only).',
    });
};

const waitForDownload = (id) =>
    new Promise((resolve, reject) => {
        const done = () => {
            clearTimeout(timer);
            chrome.downloads.onChanged.removeListener(onChanged);
        };
        const check = (state, error) => {
            if (state === 'complete') {
                done();
                resolve();
            } else if (state === 'interrupted') {
                done();
                reject(new Error(`Download failed: ${error ?? 'interrupted'}`));
            }
        };
        const onChanged = (delta) => {
            if (delta.id === id) {
                check(delta.state?.current, delta.error?.current);
            }
        };
        const timer = setTimeout(() => {
            done();
            reject(new Error('Download timed out.'));
        }, DOWNLOAD_TIMEOUT);

        chrome.downloads.onChanged.addListener(onChanged);
        chrome.downloads
            .search({ id })
            .then(([item]) => check(item?.state, item?.error))
            .catch(() => {});
    });

const setStatus = (state, text) => {
    if (state === 'error') {
        logger.error(text);
    } else {
        logger.info(text);
    }

    return chrome.storage.session
        .set({ [SCREENSHOT_STATUS_KEY]: { state, text, at: Date.now() } })
        .catch((err) => logger.error(err));
};

const withTimeout = (promise, ms, message) => {
    let timer;

    return Promise.race([
        promise,
        new Promise((_, reject) => {
            timer = setTimeout(() => reject(new Error(message)), ms);
        }),
    ]).finally(() => clearTimeout(timer));
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
