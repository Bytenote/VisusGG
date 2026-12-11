import { EXTENSION_NAME } from '../../shared/constants';
import { isScreenshotMode } from '../../shared/env';
import { getScreenshotPlayer } from '../../shared/screenshotPlayer';
import { hydrateStats } from '../components/stats';

export const hydrateScreenshotStats = (stats, selectedGame) => {
    if (!stats?.nickname) {
        hydrateStats(stats, selectedGame);

        return;
    }

    const player = getScreenshotPlayer();
    const game = {
        level: player.level,
        elo: player.elo,
        matches: player.matches,
        avgKills: player.avgKills,
        avgKillsPerDeath: player.kd,
        avgKillsPerRound: player.kr,
    };
    hydrateStats(
        {
            country: stats.country,
            nickname: player.nickname,
            description: `${player.membership} (${player.createdAt})`,
            cs2: game,
            csgo: game,
        },
        selectedGame
    );
    document.getElementById(`${EXTENSION_NAME}-player-name`).href =
        'https://www.faceit.com/';
};

const CLASS = 'VisusGG-screenshot';
const STYLE_ID = 'VisusGG-steam-screenshot-styling';
const PERSONA_NAME = 'VisusGG';
const AVATAR_URL =
    'https://avatars.fastly.steamstatic.com/fef49e7fa7e1997310d705b2a6158ff8dc1cdfeb_full.jpg';
const NAME_SELECTOR = '.profile_header .actual_persona_name';

const HIDDEN = [
    '.profile_header .header_real_name',
    '.profile_header_summary',
    '.profile_header_centered_persona .persona_name > :not(.actual_persona_name)',
    '.profile_customization:has(.trade_showcase)',
    '.profile_customization.customization_edit',
    '.profile_customization_editlink',
    '.profile_comment_area',
    '.profile_group_links',
    '.profile_friend_links',
    '#global_header .menuitem.username',
    '#global_header .submenu_username',
];
const BLANKED = [
    '#account_pulldown',
    '#account_dropdown',
    '#header_wallet_ctn',
    '#header_wallet_balance',
    '#global_actions .user_avatar',
    '.profile_header .profile_avatar_frame',
];

const getPageCss = () => `
${HIDDEN.map((s) => `html.${CLASS} ${s}`).join(',\n')} {
    display: none !important;
}
${BLANKED.map((s) => `html.${CLASS} ${s}`).join(',\n')} {
    visibility: hidden !important;
}
html.${CLASS} .profile_header .playerAvatar img {
    content: url("${AVATAR_URL}") !important;
}
`;

const originalNames = new Map();

export const updatePageScreenshotMode = () => {
    if (!isScreenshotMode()) {
        revertPageScreenshotMode();

        return;
    }

    if (!document.getElementById(STYLE_ID)) {
        const style = document.createElement('style');
        style.id = STYLE_ID;
        style.textContent = getPageCss();
        document.head.append(style);
    }
    document.documentElement.classList.add(CLASS);

    for (const elem of document.querySelectorAll(NAME_SELECTOR)) {
        if (!originalNames.has(elem)) {
            originalNames.set(elem, elem.textContent);
        }
        elem.textContent = PERSONA_NAME;
    }
};

const revertPageScreenshotMode = () => {
    document.documentElement.classList.remove(CLASS);
    document.getElementById(STYLE_ID)?.remove();
    for (const [elem, text] of originalNames) {
        elem.textContent = text;
    }
    originalNames.clear();
};
