import { getSyncStorage, initStorage } from '../shared/storage';
import { addFaceItStats } from './features/addFaceItStats';
import { updatePageScreenshotMode } from './features/screenshotMode';
import {
    initStorageChangeListener,
    startStorageRendering,
} from './helpers/storageChanges';

(async () => {
    initStorageChangeListener();
    await initStorage();
    startStorageRendering();

    if (process.env.NODE_ENV === 'development') {
        updatePageScreenshotMode();
    }

    if (getSyncStorage('usesSteam')) {
        addFaceItStats();
    }
})();
