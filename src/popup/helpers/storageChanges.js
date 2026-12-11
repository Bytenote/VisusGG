import { isEqual } from '../../shared/helpers';
import { convertRGBToHexColor } from '../../shared/helpers/colorConverter';
import { onLocalStorageChanged, updateSyncStorage } from '../../shared/storage';
import { setColorPickerValue } from '../components/colorPicker';
import { removeOldToggles, updatePopupElements } from '../components/toggle';
import { updateSponsorNotice } from '../features/updateSponsorsPage';
import { setSwitchValue } from '../features/updateSwitches';
import { displayTimeFrameToggle } from '../features/updateTimeFrameToggle';
import { getColorPickerElements, getColorType } from './colorPickerHelpers';

export const initStorageChangeListener = () => {
    onLocalStorageChanged(updateStorage);
};

const updateFunc = {
    toggles: (changes) => timeFrameUpdater(changes),
    usesCompareMode: (_, key) => setSwitchValue(key, 'form-switch-input'),
    usesFaceIt: (_, key) => setSwitchValue(key, 'toggle-faceit'),
    usesSteam: (_, key) => setSwitchValue(key, 'toggle-steam'),
    colors: (changes) => colorPickerUpdater(changes),
    showSponsors: (_, key) => setSwitchValue(key, 'toggle-show-sponsors'),
    sponsorNotice: () => updateSponsorNotice(),
    debugMode: (_, key) => setSwitchValue(key, 'toggle-debug'),
};

const updateStorage = async (changes = {}) => {
    const changed = Object.entries(changes).filter(
        ([, { oldValue, newValue }]) => !isEqual(oldValue, newValue)
    );

    changed.forEach(([key, { newValue }]) => updateSyncStorage(key, newValue));
    changed.forEach(([key, { oldValue, newValue }]) => {
        updateFunc[key]?.({ oldValue, newValue }, key);
    });
};

const timeFrameUpdater = async ({ newValue, oldValue }) => {
    if (!Array.isArray(newValue) || !Array.isArray(oldValue)) {
        return;
    }

    function countObjects(arr) {
        return arr.reduce((acc, curr) => {
            const key = JSON.stringify(curr);
            acc.set(key, (acc.get(key) || 0) + 1);

            return acc;
        }, new Map());
    }

    const oldCount = countObjects(oldValue);
    const newCount = countObjects(newValue);
    const newToggle = newValue.find((toggle) => {
        const key = JSON.stringify(toggle);
        const newCountForKey = newCount.get(key) || 0;
        const oldCountForKey = oldCount.get(key) || 0;

        return newCountForKey > oldCountForKey;
    });

    updatePopupElements(!newToggle, newToggle);
    removeOldToggles();

    await displayTimeFrameToggle(newToggle?.label);
};

const colorPickerUpdater = async ({ newValue }) => {
    const colorPickerElems = getColorPickerElements();

    for (const elem of colorPickerElems) {
        const color = newValue[getColorType(elem)];
        const hexColor = convertRGBToHexColor(color);

        setColorPickerValue(elem, hexColor);
    }
};
