import browser from 'webextension-polyfill';

// must not import storage.js or constants.js (circular imports)
const PREFIX = '[VisusGG]';
const MAX_PENDING = 100;

let isEnabled = false;
let hasChangeEvent = false;
let pending = [];

const flush = () => {
    const calls = pending ?? [];
    pending = null;

    if (isEnabled) {
        calls.forEach(([method, args]) => console[method](PREFIX, ...args));
    }
};

browser.storage.local
    .get('debugMode')
    .then((res) => {
        if (!hasChangeEvent) {
            isEnabled = res?.debugMode === true;
        }
    })
    .catch(() => {})
    .finally(flush);

browser.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === 'local' && 'debugMode' in changes) {
        hasChangeEvent = true;
        isEnabled = changes.debugMode.newValue === true;
    }
});

const write =
    (method) =>
    (...args) => {
        if (pending) {
            if (pending.length < MAX_PENDING) {
                pending.push([method, args]);
            }
        } else if (isEnabled) {
            console[method](PREFIX, ...args);
        }
    };

export const logger = {
    log: write('log'),
    info: write('info'),
    warn: write('warn'),
    error: write('error'),
};
