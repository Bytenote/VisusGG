import browser from 'webextension-polyfill';
import { DEFAULT_STORAGE, getStorageDefault } from './constants';
import { logger } from './logger';

const syncStorage = new Map();
let isLoaded = false;
const changedBeforeLoad = new Set();

export const initStorage = async () => {
    const storage = await getAllStorage();

    if (!storage || typeof storage !== 'object') {
        if (syncStorage.size < 1) {
            DEFAULT_STORAGE.forEach(({ key, value }) =>
                syncStorage.set(key, value)
            );
        }

        return;
    }

    const missingDefaults = DEFAULT_STORAGE.filter(
        ({ key }) => !(key in storage)
    );
    missingDefaults.forEach(({ key, value }) => {
        storage[key] = value;
    });
    await Promise.all(
        missingDefaults
            .filter(({ persist }) => persist !== false)
            .map(({ key, value }) => setStorage(key, value))
    );

    if (!isLoaded) {
        Object.entries(storage)
            .filter(([key]) => !changedBeforeLoad.has(key))
            .forEach(([key, value]) => syncStorage.set(key, value));
        changedBeforeLoad.clear();
        isLoaded = true;
    }
};

export const isStorageLoaded = () => isLoaded;

// storage.local.onChanged needs Firefox 101
const localListeners = new Map();
export const onLocalStorageChanged = (listener) => {
    if (localListeners.has(listener)) {
        return;
    }

    const wrapped = (changes, areaName) => {
        if (areaName === 'local') {
            listener(changes);
        }
    };
    localListeners.set(listener, wrapped);
    browser.storage.onChanged.addListener(wrapped);
};

export const getSyncStorage = (key) => {
    const sto = syncStorage.get(key);

    if (sto && key === 'toggles') {
        return sto.sort((a, b) => a?.maxAge - b?.maxAge);
    }

    return sto;
};

export const setSyncStorage = (key, val) =>
    setSyncStorageValues({ [key]: val });

export const setSyncStorageValues = async (values) => {
    const previous = Object.keys(values).map((key) => [
        key,
        syncStorage.get(key),
        changedBeforeLoad.has(key),
    ]);
    Object.entries(values).forEach(([key, val]) => cacheValue(key, val));

    const saved = await writeStorage(values);
    if (!saved) {
        previous
            .filter(([key]) => syncStorage.get(key) === values[key])
            .forEach(([key, val, wasChanged]) => {
                syncStorage.set(key, val);
                if (!wasChanged) {
                    changedBeforeLoad.delete(key);
                }
            });
    }

    return saved;
};

export const updateSyncStorage = (key, val) => cacheValue(key, val);

const cacheValue = (key, val) => {
    if (!isLoaded) {
        changedBeforeLoad.add(key);
    }
    syncStorage.set(key, val === undefined ? getStorageDefault(key) : val);
};

export const setStorage = (key, val) => writeStorage({ [key]: val });

const writeStorage = (values) =>
    new Promise((resolve) => {
        browser.storage.local
            .set(values)
            .then(async () => resolve(true))
            .catch((err) => {
                logger.error(err);
                resolve(false);
            });
    });

export const getStorage = (key) =>
    new Promise((resolve) => {
        browser.storage.local
            .get(key)
            .then((res) => resolve(key === null ? res : res?.[key]))
            .catch((err) => {
                logger.error(err);
                resolve(false);
            });
    });

export const clearStorage = () =>
    new Promise((resolve) => {
        browser.storage.local
            .clear()
            .then(() => resolve(true))
            .catch((err) => {
                logger.error(err);
                resolve(false);
            });
    });

const getAllStorage = async () => await getStorage(null);
