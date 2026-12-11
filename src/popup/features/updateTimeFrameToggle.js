import { getStorage, updateSyncStorage } from '../../shared/storage';
import { initToggleButtons } from '../components/toggle';

export const displayTimeFrameToggle = async (activeToggleLabel = null) => {
    const buttonGroupElem = document.getElementById('button-edit-group');

    const toggles = await getStorage('toggles');
    updateSyncStorage('toggles', toggles);

    initToggleButtons(toggles, buttonGroupElem, activeToggleLabel);
};
