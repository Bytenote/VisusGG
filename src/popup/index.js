import { initStorage } from '../shared/storage';
import { initDevOptions } from './features/devOptions';
import { initScreenshotOption } from './features/devScreenshots';
import { setColorPickersColors } from './features/updateColorPicker';
import { initPages } from './features/updatePages';
import { setSponsorsPage } from './features/updateSponsorsPage';
import { setSwitchesValue } from './features/updateSwitches';
import { displayTimeFrameToggle } from './features/updateTimeFrameToggle';
import { initFormListeners } from './helpers/formListeners';
import { initStorageChangeListener } from './helpers/storageChanges';
import '@melloware/coloris/dist/coloris.css';

const initPopupElements = async () => {
    if (process.env.NODE_ENV === 'development') {
        initDevOptions();
    }
    setSwitchesValue();
    setColorPickersColors();
    setSponsorsPage();
    initPages();
    if (process.env.NODE_ENV === 'development') {
        initScreenshotOption();
    }
    await displayTimeFrameToggle();

    initFormListeners();
};

(async () => {
    initStorageChangeListener();
    await initStorage();

    await initPopupElements();
})();
