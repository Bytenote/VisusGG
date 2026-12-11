import browser from 'webextension-polyfill';
import { IS_DEV_BUILD, isDevMode } from '../../shared/env';
import { isEqual } from '../../shared/helpers';
import { getMatchInfo } from '../../shared/helpers/api';
import { logger } from '../../shared/logger';
import {
    getStorage,
    getSyncStorage,
    initStorage,
    isStorageLoaded,
    setSyncStorage,
    updateSyncStorage,
} from '../../shared/storage';
import { addMapStats, removeMapStats } from '../features/addMapStats';
import { renderSponsors } from '../features/addSponsors';
import {
    addTimeFrameToggle,
    removeTimeFrameToggle,
} from '../features/addTimeFrameToggle';
import { updateScreenshotMode } from '../features/screenshotMode';
import { getContentRoot, getDialogSiblingRoot, getRoomId } from './matchroom';
import { getPlayerUrlName } from './profile';
import { canShowMatchStats, isPlayerOfMatch } from './teams';

const ID_SUFFIXES = ['-0', '-1'];
const RENDER_KEYS = ['toggles', 'usesCompareMode', 'usesFaceIt', 'colors'];
const SPONSOR_KEYS = ['showSponsors', 'sponsorNotice'];
const CACHE_KEYS = ['timeFrame'];
const DEV_KEYS = IS_DEV_BUILD ? ['devMode', 'screenshotMode'] : [];
const TRACKED_KEYS = [
    ...RENDER_KEYS,
    ...SPONSOR_KEYS,
    ...CACHE_KEYS,
    ...DEV_KEYS,
];

let rendering = false;

export const initStorageChangeListener = () => {
    browser.storage.onChanged.removeListener(onStorageChanged);
    browser.storage.onChanged.addListener(onStorageChanged);
};

export const removeStorageChangeListener = () => {
    browser.storage.onChanged.removeListener(onStorageChanged);
};

export const startStorageRendering = async () => {
    if (!isStorageLoaded()) {
        await initStorage();
    }
    rendering = true;
};

const onStorageChanged = (changes, areaName) => {
    if (areaName !== 'local') {
        return;
    }

    updateStorage(changes).catch((err) => logger.error(err));
};

const updateStorage = async (changes) => {
    const changedKeys = Object.entries(changes)
        .filter(
            ([key, { oldValue, newValue }]) =>
                TRACKED_KEYS.includes(key) && !isEqual(oldValue, newValue)
        )
        .map(([key]) => key);
    if (changedKeys.length === 0) {
        return;
    }

    const wasDevMode = isDevMode();

    for (const key of changedKeys) {
        updateSyncStorage(key, changes[key].newValue);
    }
    if (!rendering) {
        return;
    }

    if (changedKeys.some((key) => SPONSOR_KEYS.includes(key))) {
        renderSponsors();
    }
    if (
        process.env.NODE_ENV === 'development' &&
        changedKeys.includes('screenshotMode')
    ) {
        await refreshScreenshotMode();
    }

    const needsRender = changedKeys.some((key) => RENDER_KEYS.includes(key));
    const devModeChanged = wasDevMode !== isDevMode();
    if (needsRender || devModeChanged) {
        await DOMUpdater(changedKeys, needsRender);
    }
};

const DOMUpdater = async (changedKeys, needsRender) => {
    const roomId = getRoomId();

    if (roomId) {
        const rootElem = getContentRoot();
        if (rootElem) {
            const matchInfo = (await getMatchInfo(roomId)) ?? {};
            if (matchInfo && canShowMatchStats(roomId, matchInfo.teams)) {
                if (!needsRender && isPlayerOfMatch(roomId, matchInfo.teams)) {
                    return;
                }

                const siblingRoot = getDialogSiblingRoot(rootElem);
                const toggles = getSyncStorage('toggles') ?? [];
                const timeFrame = await getStorage('timeFrame');
                const foundToggle =
                    toggles.find((toggle) => toggle.maxAge === timeFrame) ||
                    toggles[0];

                if (foundToggle && foundToggle.maxAge !== timeFrame) {
                    setSyncStorage('timeFrame', foundToggle.maxAge);
                }

                for (const idSuffix of ID_SUFFIXES) {
                    removeTimeFrameToggle(idSuffix);
                }
                if (
                    changedKeys.includes('usesFaceIt') &&
                    !getSyncStorage('usesFaceIt')
                ) {
                    for (const idSuffix of ID_SUFFIXES) {
                        removeMapStats(idSuffix);
                    }
                }

                addTimeFrameToggle(matchInfo, siblingRoot);
                await addMapStats(matchInfo, siblingRoot);
            } else if (changedKeys.includes('devMode')) {
                for (const idSuffix of ID_SUFFIXES) {
                    removeTimeFrameToggle(idSuffix);
                    removeMapStats(idSuffix);
                }
            }
        }
    }
};

const refreshScreenshotMode = async () => {
    const roomId = getRoomId();
    if (!roomId) {
        updateScreenshotMode({ nickname: getPlayerUrlName() });

        return;
    }

    const matchInfo = (await getMatchInfo(roomId)) ?? {};
    if (getRoomId() === roomId) {
        updateScreenshotMode({ matchInfo });
    }
};
