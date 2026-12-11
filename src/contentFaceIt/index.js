import { OBSERVER_OPTIONS } from '../shared/constants';
import { getMatchInfo } from '../shared/helpers/api';
import { initStorage } from '../shared/storage';
import { addCreatorBadge } from './features/addCreatorBadge';
import { addMapStats } from './features/addMapStats';
import { renderSponsors } from './features/addSponsors';
import { addStylingElement } from './features/addStylingElement';
import { addTimeFrameToggle } from './features/addTimeFrameToggle';
import { updateScreenshotMode } from './features/screenshotMode';
import {
    getContentRoot,
    getDialogSiblingRoot,
    getRoomId,
} from './helpers/matchroom';
import {
    getBannerRoot,
    getPlayerUrlName,
    isCreatorProfile,
} from './helpers/profile';
import {
    initStorageChangeListener,
    removeStorageChangeListener,
    startStorageRendering,
} from './helpers/storageChanges';
import { canShowMatchStats } from './helpers/teams';
import { isLoggedIn } from './helpers/user';

const updatePage = async () => {
    const roomId = getRoomId();

    renderSponsors();

    if (roomId) {
        const rootElem = getContentRoot();
        if (rootElem) {
            const siblingRoot = getDialogSiblingRoot(rootElem);
            const matchInfo = (await getMatchInfo(roomId)) ?? {};
            if (getRoomId() !== roomId) {
                return;
            }

            if (process.env.NODE_ENV === 'development') {
                updateScreenshotMode({ matchInfo });
            }
            if (matchInfo && canShowMatchStats(roomId, matchInfo.teams)) {
                addStylingElement(rootElem);
                addTimeFrameToggle(matchInfo, siblingRoot);
                await addMapStats(matchInfo, siblingRoot);
            }
        }
    } else {
        if (process.env.NODE_ENV === 'development') {
            updateScreenshotMode({ nickname: getPlayerUrlName() });
        }
        if (isCreatorProfile()) {
            const rootElem = getBannerRoot();
            if (rootElem) {
                addStylingElement(rootElem);
                addCreatorBadge(rootElem);
            }
        }
    }
};

const domObserver = () => {
    const observer = new MutationObserver(updatePage);
    observer.observe(document.body, OBSERVER_OPTIONS);

    updatePage();
};

(async () => {
    initStorageChangeListener();
    await initStorage();

    const loggedIn = await isLoggedIn();
    if (!loggedIn) {
        removeStorageChangeListener();

        return;
    }

    await startStorageRendering();
    domObserver();
})();
