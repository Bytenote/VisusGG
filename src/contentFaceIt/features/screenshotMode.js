import { isScreenshotMode } from '../../shared/env';
import { getScreenshotPlayer } from '../../shared/screenshotPlayer';
import {
    getProfileDialog,
    getProfileDivider,
    getProfileOtherContents,
    PLAYER_CARD,
} from '../helpers/profile';

const CLASS = 'VisusGG-screenshot';
const STYLE_ID = 'VisusGG-screenshot-styling';
const OWN_NODES = '[class*="VisusGG-sponsor"]';
const HIDE_ATTR = 'data-visusgg-screenshot';
const TOURNAMENT = 'VisusGG Cup';
const MAP_NAME = 'Dust2';
const MAP_ID = 'de_dust2';
const SCORES = ['13', '10'];
const SCORE = '[class*="styles__FactionScore"]';
const WINNER_LABEL = '[class*="styles__StyledFactionWinner"]';
const OUTCOME_BADGE = '[class*="styles__MatchOutcomeBadgeWrapper"]';
const ROSTER_GROUP = '[class*="Roster__Group"]';
const MAP_CARD = 'div[name="info"] [data-testid="matchPreference"]';
const MAP_CARD_NAME = '[class*="styles__Name"]';
const MAP_CARD_IMAGE = '[class*="styles__Image"]';
const TOP_BAR_MAP_ICON = 'img[class*="SelectedMapIcon"]';
const ABOUT_TEXT = '[class*="AboutSection__AboutText"]';
const RANK_PILL = '[class*="styles__RankPill"]';
const FLAG_ICON = 'i[data-testid^="flag-icon-"]';
const COUNTRY = { code: 'DE', name: 'Germany' };
const FLAG_DE_PATHS = [
    ['#292D33', 'M0 5.38h24V0C16 0 8-.005 0 0z'],
    ['#DC3F4F', 'M0 10.674h24v-5.33H0z'],
    ['#FFC700', 'M0 16h24v-5.32H0z'],
];
const SVG_NS = 'http://www.w3.org/2000/svg';
const WINS_GROUP = '[class*="WinsBar__ResultGroup"]';
const RATING_VALUE = '[class*="FaceitRating__RatingValue"]';
const VERIFICATION_ICON = '[data-testid="verification-icon"]';
const VERIFICATION_WRAPPER = '[class*="HoverPopover__Wrapper"]';
const SOCIAL_LINK = 'a[href^="http"]:not([href*="steamcommunity.com"])';
const SOCIAL_WRAPPER = '[class*="Tooltip__Holder"]';
const ELO_BLOCK = '[class*="styles__EloBlock"]';
const RANK_BADGE = '[data-testid="rankBadge"]';
const MAIN_SECTION = '[class*="styles__MainSection"] > *';
const HIDDEN_SECTION_CONTENT =
    'a[href*="/room/"], a[href$="/videos"], [class*="HighlightsGrid"], [class*="EmptyState"]';
const SEASON_PATTERN = /^(\s*Season )\d+/;
const MEMBER_SINCE_PATTERN = /^(\s*Member since ).+$/;
// React renders "Member since {date}" as two text nodes
const MEMBER_SINCE_PREFIX = /^\s*Member since\s*$/;
const MATCHES_PLAYED_PATTERN = /^(\s*)[\d,.]+(?= Matches Played\s*$)/;
const PROFILE_ELO =
    'svg[data-level] + span, [class*="LevelAndElo__EloValueContainer"] > span, [class*="styles__EloBlock"] > span';
const ELO_PATTERN = /^(\d{3}|\d{1,2},?\d{3})$/;
const LEVEL_10_FILL = 'var(--f-palette-heatedOrange-50)';
const LEVEL_10_TRANSFORM = 'matrix(1.012282 0 0 0.9366 -0.352162 0.435248)';
const LEVEL_10_GLYPH =
    'M13.7515 15C13.3348 15 12.9884 14.9773 12.7124 14.9318C12.4365 14.8807 12.2173 14.7926 12.0549 14.6676C11.8926 14.5426 11.7708 14.3693 11.6897 14.1477C11.6139 13.9205 11.5652 13.6307 11.5435 13.2784C11.5219 12.9261 11.5111 12.5 11.5111 12C11.5111 11.5 11.5219 11.0739 11.5435 10.7216C11.5652 10.3693 11.6139 10.0824 11.6897 9.8608C11.7708 9.63352 11.8926 9.45739 12.0549 9.33239C12.2173 9.20739 12.4365 9.12216 12.7124 9.0767C12.9884 9.02557 13.3348 9 13.7515 9C14.1736 9 14.5199 9.02557 14.7905 9.0767C15.0665 9.12216 15.2857 9.20739 15.448 9.33239C15.6104 9.45739 15.7294 9.63352 15.8052 9.8608C15.8864 10.0824 15.9378 10.3693 15.9594 10.7216C15.9865 11.0739 16 11.5 16 12C16 12.5 15.9865 12.9261 15.9594 13.2784C15.9378 13.6307 15.8864 13.9205 15.8052 14.1477C15.7294 14.3693 15.6104 14.5426 15.448 14.6676C15.2857 14.7926 15.0665 14.8807 14.7905 14.9318C14.5199 14.9773 14.1736 15 13.7515 15ZM13.7515 13.858C13.9138 13.858 14.0464 13.8523 14.1492 13.8409C14.2521 13.8239 14.3332 13.7869 14.3928 13.7301C14.4523 13.6733 14.4956 13.5795 14.5226 13.4489C14.5497 13.3125 14.5659 13.1278 14.5713 12.8949C14.5822 12.6619 14.5876 12.3636 14.5876 12C14.5876 11.6364 14.5822 11.3381 14.5713 11.1051C14.5659 10.8722 14.5497 10.6903 14.5226 10.5597C14.4956 10.4233 14.4523 10.3267 14.3928 10.2699C14.3332 10.2131 14.2521 10.179 14.1492 10.1676C14.0518 10.1506 13.9192 10.142 13.7515 10.142C13.5945 10.142 13.462 10.1506 13.3537 10.1676C13.2509 10.179 13.1697 10.2131 13.1102 10.2699C13.0561 10.3267 13.0155 10.4233 12.9884 10.5597C12.9614 10.6903 12.9424 10.8722 12.9316 11.1051C12.9262 11.3381 12.9235 11.6364 12.9235 12C12.9235 12.3636 12.9262 12.6619 12.9316 12.8949C12.9424 13.1278 12.9614 13.3125 12.9884 13.4489C13.0155 13.5795 13.0561 13.6733 13.1102 13.7301C13.1697 13.7869 13.2509 13.8239 13.3537 13.8409C13.4565 13.8523 13.5891 13.858 13.7515 13.858Z' +
    ' ' +
    'M9.04715 14.9318V10.5597L8 11.0199V9.85228L9.49361 9.06819H10.4596V14.9318H9.04715Z';

const AVATAR_SVG =
    "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'>" +
    "<rect width='64' height='64' fill='#2c2c2c'/>" +
    "<circle cx='32' cy='25' r='11' fill='#5c5c5c'/>" +
    "<path d='M11 60c1.5-12 10-19 21-19s19.5 7 21 19z' fill='#5c5c5c'/></svg>";

const getScreenshotCss = () => `
html.${CLASS} img[aria-label="avatar"] {
    object-position: -9999px -9999px !important;
    background: #2c2c2c url("data:image/svg+xml,${encodeURIComponent(AVATAR_SVG)}") center / cover no-repeat !important;
}
html.${CLASS} img[alt="avatar frame"],
html.${CLASS} [class*="styles__PlayerCard-"] {
    visibility: hidden !important;
}
html.${CLASS} [${HIDE_ATTR}="hide"] {
    display: none !important;
}
html.${CLASS} [${HIDE_ATTR}="blank"] {
    visibility: hidden !important;
}
html.${CLASS} svg[data-level] {
    --_si-progress: 10 !important;
    --_si-progress-step: 1 !important;
    --_si-fill-start: ${LEVEL_10_FILL} !important;
    --_si-fill-end: ${LEVEL_10_FILL} !important;
}
`;

const restorers = new Map();
const aliasOf = new WeakMap();
const ownValues = new WeakMap();

export const updateScreenshotMode = ({ matchInfo = null, nickname = null }) => {
    if (!isScreenshotMode() || (!matchInfo && !nickname)) {
        revertScreenshotMode();

        return;
    }

    injectStyles();
    document.documentElement.classList.add(CLASS);

    if (matchInfo) {
        updateMatchRoom(matchInfo);
    }
    replaceTexts(document.body, getAliases(matchInfo, nickname));
    if (matchInfo) {
        for (const roster of document.querySelectorAll(
            'div[name="roster1"], div[name="roster2"]'
        )) {
            replaceTexts(roster, null, true);
        }
    }
    const profileRoot = matchInfo ? getProfileDialog() : document;
    if (profileRoot) {
        updateProfile(profileRoot, matchInfo ? null : nickname);
    }
    for (const elem of profileRoot?.querySelectorAll(PROFILE_ELO) ?? []) {
        replaceTexts(elem, null, true);
    }
    document.querySelectorAll('svg[data-level]').forEach(forceLevel10);
};

export const revertScreenshotMode = () => {
    document.documentElement.classList.remove(CLASS);
    restorers.forEach((kinds) => kinds.forEach((restore) => restore()));
    restorers.clear();
};

const getAliases = (matchInfo, nickname) => {
    const aliases = new Map();
    if (matchInfo) {
        addAlias(aliases, matchInfo.entity?.name, TOURNAMENT);
        for (const map of getPickedMaps(matchInfo)) {
            addAlias(aliases, map.name, MAP_NAME);
        }
        let player = 1;
        const teams = ['faction1', 'faction2'].map(
            (faction) => matchInfo.teams?.[faction]
        );
        teams.forEach((team, i) => {
            addAlias(aliases, team?.name, `Team ${'AB'[i]}`);
            for (const member of team?.roster ?? []) {
                addAlias(aliases, member?.nickname, `Player ${player++}`);
            }
        });
        for (const team of teams) {
            for (const member of team?.substitutes ?? []) {
                addAlias(aliases, member?.nickname, `Player ${player++}`);
            }
        }
    } else {
        addAlias(aliases, nickname, getScreenshotPlayer().nickname);
    }

    return aliases;
};

const addAlias = (aliases, name, alias) => {
    const key = name?.trim().toLowerCase();
    if (key && !aliases.has(key)) {
        aliases.set(key, alias);
    }
};

const replaceTexts = (root, aliases, elo = false) => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const text = node.nodeValue.trim();
        if (
            !text ||
            node.nodeValue === aliasOf.get(node) ||
            node.parentElement?.closest(OWN_NODES)
        ) {
            continue;
        }

        let alias = aliases?.get(text.toLowerCase());
        if (!alias && elo && ELO_PATTERN.test(text)) {
            alias = text.includes(',') ? '3,000' : '3000';
        }
        if (alias) {
            replaceText(node, alias);
        }
    }
};

const replaceText = (node, alias) => {
    const original = node.nodeValue;
    node.nodeValue = alias;
    aliasOf.set(node, alias);
    track(node, 'text', () => {
        if (node.nodeValue === alias) {
            node.nodeValue = original;
        }
    });
};

const setText = (node, value) => {
    if (node.nodeValue !== value) {
        replaceText(node, value);
    }
};

const track = (node, kind, restore) => {
    if (!restorers.has(node)) {
        restorers.set(node, new Map());
    }
    restorers.get(node).set(kind, restore);
};

const setAttr = (elem, name, value) => {
    if (elem.getAttribute(name) === value) {
        return;
    }

    const original = elem.getAttribute(name);
    elem.setAttribute(name, value);
    ownValues.set(elem, { ...ownValues.get(elem), [name]: value });
    track(elem, `attr:${name}`, () => {
        if (elem.getAttribute(name) !== value) {
            return;
        }

        if (original == null) {
            elem.removeAttribute(name);
        } else {
            elem.setAttribute(name, original);
        }
    });
};

const hide = (elem, mode = 'hide') => elem && setAttr(elem, HIDE_ATTR, mode);

const setStyle = (elem, prop, value) => {
    if (elem.style.getPropertyValue(prop) === value) {
        return;
    }

    const original = elem.style.getPropertyValue(prop);
    elem.style.setProperty(prop, value, 'important');
    track(elem, `style:${prop}`, () => {
        if (elem.style.getPropertyValue(prop) === value) {
            elem.style.setProperty(prop, original);
        }
    });
};

const addedTexts = new WeakMap();
const appendText = (elem, text) => {
    const existing = addedTexts.get(elem);
    if (existing?.parentNode === elem) {
        existing.nodeValue = text;

        return;
    }

    const node = document.createTextNode(text);
    elem.append(node);
    addedTexts.set(elem, node);
    track(node, 'added', () => node.remove());
};

const firstTextNode = (elem, test = (text) => !!text) => {
    const walker = document.createTreeWalker(elem, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (test(node.nodeValue.trim())) {
            return node;
        }
    }

    return null;
};

const getMapPool = (matchInfo) =>
    matchInfo.matchCustom?.tree?.map?.values?.value ?? [];

const getPickedMaps = (matchInfo) => {
    const picks = matchInfo.voting?.map?.pick ?? [];

    return [
        ...(matchInfo.maps ?? []),
        ...getMapPool(matchInfo).filter((map) =>
            [map.guid, map.game_map_id].some((id) => picks.includes(id))
        ),
    ].filter((map) => map?.name);
};

const isMapDust2 = (map) =>
    [map?.guid, map?.game_map_id, map?.class_name].includes(MAP_ID) ||
    map?.name?.toLowerCase() === MAP_NAME.toLowerCase();

const getDust2Image = (matchInfo) => {
    const map = [...getMapPool(matchInfo), ...(matchInfo.maps ?? [])].find(
        (entry) => isMapDust2(entry) && (entry.image_sm || entry.image_lg)
    );

    return map ? map.image_sm || map.image_lg : null;
};

const updateMatchRoom = (matchInfo) => {
    for (const roster of document.querySelectorAll(
        'div[name="roster1"], div[name="roster2"]'
    )) {
        [...roster.querySelectorAll(ROSTER_GROUP)]
            .slice(1)
            .forEach((group) => hide(group));
    }

    updateMapImages(matchInfo);
    updateScore(matchInfo);
};

const updateMapImages = (matchInfo) => {
    const picked = getPickedMaps(matchInfo);
    if (picked.length === 0 || picked.every(isMapDust2)) {
        return;
    }

    document
        .querySelectorAll(TOP_BAR_MAP_ICON)
        .forEach((icon) => hide(icon, 'blank'));
    const image = getDust2Image(matchInfo);
    if (!image) {
        return;
    }

    const names = new Set([
        MAP_NAME.toLowerCase(),
        ...picked.map((map) => map.name.trim().toLowerCase()),
    ]);
    for (const card of document.querySelectorAll(MAP_CARD)) {
        const name = card.querySelector(MAP_CARD_NAME)?.textContent;
        const picture = card.querySelector(MAP_CARD_IMAGE);
        if (picture && names.has(name?.trim().toLowerCase())) {
            setStyle(picture, 'background-image', `url("${image}")`);
        }
    }
};

const updateScore = (matchInfo) => {
    const scores = [...document.querySelectorAll(SCORE)];
    if (scores.length !== 2) {
        return;
    }

    scores.forEach((score, i) => {
        const node = firstTextNode(score);
        if (node) {
            setText(node, SCORES[i]);
        }
    });

    const winner =
        matchInfo.summaryResults?.winner ?? matchInfo.results?.[0]?.winner;
    if (winner !== 'faction2') {
        return;
    }

    const [first, second] = scores;
    const classes = [first, second].map((score) => score.getAttribute('class'));
    if (
        classes[0] !== classes[1] &&
        ownValues.get(first)?.class !== classes[0]
    ) {
        setAttr(first, 'class', classes[1]);
        setAttr(second, 'class', classes[0]);
    }

    const labels = [...document.querySelectorAll(WINNER_LABEL)];
    const label = labels.length === 2 ? firstTextNode(labels[1]) : null;
    if (label) {
        appendText(labels[0], label.nodeValue);
        setText(label, '');
    }
    document.querySelectorAll(OUTCOME_BADGE).forEach((badge) => hide(badge));
};

const updateProfile = (root, nickname) => {
    const player = getScreenshotPlayer();
    const stats = getStatLabels(player);
    for (const container of getProfileOtherContents(root)) {
        const divider = getProfileDivider(container);
        for (let elem = divider; elem; elem = elem.nextElementSibling) {
            if (!elem.matches(OWN_NODES)) {
                hide(elem);
            }
        }
        container.querySelectorAll(SOCIAL_LINK).forEach((link) => {
            if (!link.closest(OWN_NODES)) {
                hide(link.closest(SOCIAL_WRAPPER) ?? link);
            }
        });
    }
    root.querySelectorAll(`${PLAYER_CARD} ${VERIFICATION_ICON}`).forEach(
        (icon) => hide(icon.closest(VERIFICATION_WRAPPER) ?? icon)
    );
    for (const section of root.querySelectorAll(MAIN_SECTION)) {
        if (section.querySelector(HIDDEN_SECTION_CONTENT)) {
            hide(section);
        }
    }
    root.querySelectorAll(`${ABOUT_TEXT}, ${RANK_PILL}`).forEach((elem) =>
        hide(elem)
    );
    root.querySelectorAll(`${ELO_BLOCK} > ${RANK_BADGE}`).forEach(
        showLevelInsteadOfRank
    );
    for (const container of getProfileOtherContents(root)) {
        container.querySelectorAll(FLAG_ICON).forEach(showCountry);
    }
    const nicknamePattern = getNicknamePattern(nickname);
    const groups = root.querySelectorAll(WINS_GROUP);
    if (groups.length === 2) {
        setFirstNumber(groups[0], player.wins);
        setFirstNumber(groups[1], player.losses);
    }
    root.querySelectorAll(RATING_VALUE).forEach((elem) =>
        setFirstNumber(elem, player.rating)
    );

    const walker = document.createTreeWalker(
        root === document ? document.body : root,
        NodeFilter.SHOW_TEXT
    );
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const text = node.nodeValue;
        if (node.parentElement?.closest(OWN_NODES)) {
            continue;
        }

        if (SEASON_PATTERN.test(text)) {
            setText(
                node,
                text.replace(SEASON_PATTERN, (_, prefix) => `${prefix}1`)
            );
        } else if (MATCHES_PLAYED_PATTERN.test(text)) {
            setText(
                node,
                text.replace(
                    MATCHES_PLAYED_PATTERN,
                    (_, space) => `${space}${player.matches}`
                )
            );
        } else if (nicknamePattern?.test(text)) {
            setText(node, text.replace(nicknamePattern, player.nickname));
        } else if (MEMBER_SINCE_PREFIX.test(text)) {
            setDateAfter(node, player.memberSince);
        } else if (MEMBER_SINCE_PATTERN.test(text)) {
            setText(
                node,
                text.replace(
                    MEMBER_SINCE_PATTERN,
                    (_, prefix) => `${prefix}${player.memberSince}`
                )
            );
        } else {
            setStatValue(node, stats);
        }
    }
};

const setDateAfter = (prefixNode, date) => {
    let first = true;
    for (
        let next = prefixNode.nextSibling;
        next?.nodeType === Node.TEXT_NODE;
        next = next.nextSibling
    ) {
        setText(next, first ? date : '');
        first = false;
    }
};

const getNicknamePattern = (nickname) => {
    const name = nickname?.trim();
    if (!name) {
        return null;
    }

    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    return new RegExp(`(?<![\\w-])${escaped}(?![\\w-])`, 'i');
};

const showLevelInsteadOfRank = (badge) => {
    hide(badge);
    if (restorers.get(badge.previousElementSibling)?.has('added')) {
        return;
    }

    const source = [...document.querySelectorAll('svg[data-level]')].find(
        (svg) => !svg.closest(`[${HIDE_ATTR}]`)
    );
    if (!source) {
        return;
    }

    const copy = source.cloneNode(true);
    copy.style.setProperty('width', '64px');
    copy.style.setProperty('height', '64px');
    badge.before(copy);
    track(copy, 'added', () => copy.remove());
};

const showCountry = (flag) => {
    if (flag.closest(`${RANK_PILL}, ${OWN_NODES}`)) {
        return;
    }

    const nameElem = flag.parentElement?.nextElementSibling;
    const nameNode = nameElem && firstTextNode(nameElem);
    if (nameNode) {
        setText(nameNode, COUNTRY.name);
    }

    const code = COUNTRY.code.toLowerCase();
    if (
        flag.getAttribute('data-testid') === `flag-icon-${code}` ||
        restorers.get(flag.previousElementSibling)?.has('added')
    ) {
        return;
    }

    const copy = flag.cloneNode(false);
    copy.setAttribute('title', COUNTRY.code);
    copy.setAttribute('data-testid', `flag-icon-${code}`);
    copy.append(createFlagSvg(flag.querySelector('svg')));
    hide(flag);
    flag.before(copy);
    track(copy, 'added', () => copy.remove());
};

const createFlagSvg = (original) => {
    const svg = document.createElementNS(SVG_NS, 'svg');
    for (const name of ['class', 'width', 'height']) {
        const value = original?.getAttribute(name);
        if (value != null) {
            svg.setAttribute(name, value);
        }
    }
    svg.setAttribute('viewBox', '0 0 24 16');
    svg.setAttribute('fill', 'none');
    const title = document.createElementNS(SVG_NS, 'title');
    title.textContent = COUNTRY.code;
    svg.append(title);
    for (const [fill, d] of FLAG_DE_PATHS) {
        const path = document.createElementNS(SVG_NS, 'path');
        path.setAttribute('fill', fill);
        path.setAttribute('d', d);
        svg.append(path);
    }

    return svg;
};

const getStatLabels = (player) => ({
    before: new Map([
        ['matches', String(player.matches)],
        ['win rate', player.winRate],
        ['k/d/a', player.kda],
        ['k/d', player.kd],
        ['k/r', player.kr],
        ['hs%', player.hsRate],
        ['adr', player.adr],
    ]),
    after: new Map([
        ['elo change', player.eloChange],
        ['swing', player.swing],
        ['consistency', player.consistency],
    ]),
});

const setStatValue = (labelNode, { before, after }) => {
    const label = labelNode.nodeValue.trim().toLowerCase();
    const labelElem = labelNode.parentElement;
    if (before.has(label)) {
        setFirstNumber(labelElem?.previousElementSibling, before.get(label));
    } else if (after.has(label)) {
        setFirstNumber(labelElem?.nextElementSibling, after.get(label));
    }
};

const setFirstNumber = (elem, value) => {
    const node = elem && firstTextNode(elem, (text) => /\d/.test(text));
    if (node) {
        setText(node, value);
    }
};

const forceLevel10 = (svg) => {
    const glyph = svg.querySelector('[data-part="glyph"]');
    const paths = [...(glyph?.querySelectorAll('path') ?? [])];
    if (
        svg.getAttribute('data-level') === '10' ||
        paths[0]?.getAttribute('d') === LEVEL_10_GLYPH
    ) {
        return;
    }

    const arc = svg.querySelector('[data-part="calibration"]');
    if (!glyph || paths.length === 0) {
        return;
    }

    const transform = glyph.getAttribute('transform');
    const originals = paths.map((path) => path.getAttribute('d'));
    glyph.setAttribute('transform', LEVEL_10_TRANSFORM);
    paths.forEach((path, i) => {
        if (i === 0) {
            path.setAttribute('d', LEVEL_10_GLYPH);
        } else {
            path.style.display = 'none';
        }
    });
    if (arc) {
        arc.style.stroke = LEVEL_10_FILL;
    }

    track(svg, 'level', () => {
        if (paths[0].getAttribute('d') !== LEVEL_10_GLYPH) {
            return;
        }

        if (transform == null) {
            glyph.removeAttribute('transform');
        } else {
            glyph.setAttribute('transform', transform);
        }
        paths.forEach((path, i) => {
            path.setAttribute('d', originals[i]);
            path.style.removeProperty('display');
        });
        arc?.style.removeProperty('stroke');
    });
};

const injectStyles = () => {
    if (document.getElementById(STYLE_ID)) {
        return;
    }

    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = getScreenshotCss();
    (document.head ?? document.documentElement).appendChild(style);
};
