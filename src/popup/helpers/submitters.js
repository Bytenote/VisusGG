import {
    answerSponsorNotice,
    getResetDefaults,
    resetSponsorNotice,
    setShowSponsors,
} from '../../shared/helpers/sponsors';
import {
    getSyncStorage,
    setStorage,
    setSyncStorage,
    setSyncStorageValues,
} from '../../shared/storage';
import { displaySnackbar } from '../components/snackbar';
import { setSwitchValue } from '../features/updateSwitches';
import { getUpdatedColors } from './colorPickerHelpers';

export const submitHandler = async (e) => {
    e.preventDefault();

    const submitter = e.submitter?.name;
    if (submitter === 'reset') {
        displaySaveResult(e.target, await resetSubmitter());
    } else if (
        process.env.NODE_ENV === 'development' &&
        submitter === 'resetNotice'
    ) {
        displaySaveResult(e.target, await resetSponsorNotice());
    }
};

export const switchSubmitter = async (e, storageKey) => {
    const formElem = document.getElementById('form');

    const saved = await setStorage(storageKey, e.target.checked);
    if (!saved) {
        setSwitchValue(storageKey, e.target.id);
    }

    displaySaveResult(formElem, saved);
};

export const showSponsorsSubmitter = async (e) => {
    const formElem = document.getElementById('form');

    const saved = await setShowSponsors(e.target.checked);
    if (!saved) {
        setSwitchValue('showSponsors', e.target.id);
    }

    displaySaveResult(formElem, saved);
};

export const noticeSubmitter = async (choice) => {
    const formElem = document.getElementById('form');

    displaySaveResult(formElem, await answerSponsorNotice(choice));
};

export const colorPickerSubmitter = async (e) => {
    const formElem = document.getElementById('form');
    const updatedColors = getUpdatedColors(e.target, e.target.value);

    displaySaveResult(formElem, await setSyncStorage('colors', updatedColors));
};

export const timeFrameSubmitter = async (amount, type, activeLabel) => {
    const formElem = document.getElementById('form');
    const toggles = getSyncStorage('toggles');

    const toggleIndex = toggles.findIndex(
        (toggle) => toggle.label === activeLabel
    );
    if (toggleIndex >= 0) {
        const newToggle = {
            label: `${amount}${type[0]}`,
            name: `${amount} ${
                amount > 1 ? type : type.slice(0, type.length - 1)
            }`,
            amount,
            type,
            maxAge: getAge(amount, type),
        };

        toggles[toggleIndex] = newToggle;
    }

    const saved = await setStorage(
        'toggles',
        toggles.sort((a, b) => a?.maxAge - b?.maxAge)
    );

    displaySaveResult(formElem, saved);
};

const resetSubmitter = async () => {
    const defaults = getResetDefaults();
    defaults.toggles?.sort((a, b) => a?.maxAge - b?.maxAge);

    return setSyncStorageValues(defaults);
};

const displaySaveResult = (parent, saved) =>
    displaySnackbar(parent, saved ? 'Success' : 'Not saved', !saved);

const getAge = (amount, type) => {
    const defaultTime = 1000 * 60 * 60 * 24;
    const types = {
        days: defaultTime * amount,
        weeks: defaultTime * amount * 7,
        months: defaultTime * amount * 30,
        years: defaultTime * amount * 365,
    };

    return types[type];
};
