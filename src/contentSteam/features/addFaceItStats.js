import { isScreenshotMode } from '../../shared/env';
import { getSyncStorage } from '../../shared/storage';
import { syncSponsorLine } from '../components/sponsorLine';
import { createStatsContainer, hydrateStats } from '../components/stats';
import {
    getExtensionContainer,
    getSteamId,
    hasExtension,
} from '../helpers/profile';
import { getStats } from '../helpers/stats';
import { hydrateScreenshotStats } from './screenshotMode';

export const addFaceItStats = async () => {
    if (!getSyncStorage('usesSteam')) {
        return;
    }

    const extensionContainer = getExtensionContainer();
    if (extensionContainer) {
        if (!hasExtension()) {
            createStatsContainer(extensionContainer);
            syncSponsorLine();
        }

        const steamId = getSteamId();
        const { stats, selectedGame } = await getStats(steamId);

        if (!hasExtension()) {
            return;
        }

        if (process.env.NODE_ENV === 'development' && isScreenshotMode()) {
            hydrateScreenshotStats(stats, selectedGame);
        } else {
            hydrateStats(stats, selectedGame);
        }
        syncSponsorLine();
    }
};
