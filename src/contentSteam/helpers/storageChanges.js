import { isEqual } from '../../shared/helpers';
import { SPONSOR_SETTING_KEYS } from '../../shared/helpers/sponsors';
import {
    getSyncStorage,
    onLocalStorageChanged,
    updateSyncStorage,
} from '../../shared/storage';
import { syncSponsorLine } from '../components/sponsorLine';
import { removeStatsContainer } from '../components/stats';
import { addFaceItStats } from '../features/addFaceItStats';
import { updatePageScreenshotMode } from '../features/screenshotMode';

let rendering = false;

export const initStorageChangeListener = () => {
    onLocalStorageChanged(updateStorage);
};

export const startStorageRendering = () => {
    rendering = true;
};

const updateStorage = async (changes = {}) => {
    const changed = Object.entries(changes).filter(
        ([, { oldValue, newValue }]) => !isEqual(oldValue, newValue)
    );
    changed.forEach(([key, { newValue }]) => updateSyncStorage(key, newValue));
    if (!rendering) {
        return;
    }

    const changedKeys = changed.map(([key]) => key);
    if (changedKeys.includes('usesSteam')) {
        if (!changes.usesSteam.newValue) {
            removeStatsContainer();
        }
        addFaceItStats();
    } else if (
        process.env.NODE_ENV === 'development' &&
        changedKeys.includes('screenshotMode') &&
        getSyncStorage('usesSteam')
    ) {
        removeStatsContainer();
        addFaceItStats();
    }
    if (
        process.env.NODE_ENV === 'development' &&
        changedKeys.includes('screenshotMode')
    ) {
        updatePageScreenshotMode();
    }
    if (changedKeys.some((key) => SPONSOR_SETTING_KEYS.includes(key))) {
        syncSponsorLine();
    }
};
