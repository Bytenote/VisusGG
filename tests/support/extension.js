import { mock } from 'bun:test';

export const env = {
    TARGET: 'chrome',
    IS_DEV_BUILD: false,
    IS_MOCK: false,
    BUILD_SPONSORS: [],
};

export const setEnv = (values) => {
    Object.assign(env, values);
    mock.module('../../src/shared/env.js', () => ({
        ...env,
        isDevMode: () => false,
        isScreenshotMode: () => false,
    }));
};

let data = {};
let failGet = false;
let failSet = false;
let getHook = null;
let listeners = [];
export const sets = [];

export const resetBrowser = (stored = {}) => {
    data = structuredClone(stored);
    sets.length = 0;

    return data;
};

export const getStored = () => data;

export const setGetFailure = (value) => {
    failGet = value;
};

export const setSetFailure = (value) => {
    failSet = value;
};

export const duringNextGet = (fn) => {
    getHook = fn;
};

export const emitChange = (changes, areaName = 'local') =>
    listeners.forEach((fn) => fn(changes, areaName));

const fakeBrowser = {
    storage: {
        local: {
            get: async (key) => {
                if (failGet) {
                    throw new Error('storage read failed');
                }

                const result =
                    key === null
                        ? structuredClone(data)
                        : { [key]: structuredClone(data[key]) };
                const hook = getHook;
                getHook = null;
                await hook?.();

                return result;
            },
            set: async (values) => {
                if (failSet) {
                    throw new Error('storage write failed');
                }
                sets.push(Object.keys(values).sort());
                const changes = {};
                for (const [key, value] of Object.entries(values)) {
                    changes[key] = { oldValue: data[key], newValue: value };
                    data[key] = structuredClone(value);
                }
                listeners.forEach((fn) => fn(changes, 'local'));
            },
        },
        onChanged: {
            addListener: (fn) => listeners.push(fn),
            removeListener: (fn) => {
                listeners = listeners.filter((listener) => listener !== fn);
            },
        },
    },
    runtime: { getURL: (file) => `ext://visusgg/${file}` },
};

mock.module('webextension-polyfill', () => ({ default: fakeBrowser }));
setEnv({});
