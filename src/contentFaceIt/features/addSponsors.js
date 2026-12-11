import {
    createSponsorSlot,
    getSponsorBlockId,
    injectSponsorStyles,
} from '../../shared/components/sponsorSlot';
import { EXTENSION_NAME } from '../../shared/constants';
import {
    getActiveSponsor,
    shouldShowSponsor,
} from '../../shared/helpers/sponsors';
import {
    getContentRoot,
    getDialogSiblingRoot,
    getInfoColumn,
    getRoomId,
} from '../helpers/matchroom';
import {
    getPlayerUrlName,
    getProfileAdAnchor,
    getProfileDialog,
    getProfileNickname,
} from '../helpers/profile';

const ROOM_PLACEMENT = 'faceitMatchroom';
const PROFILE_PLACEMENT = 'faceitProfile';
const BLOCK_SELECTOR = `.${EXTENSION_NAME}-sponsor--matchroom`;
const PROFILE_SLOT_ID = `${EXTENSION_NAME}-profile-sponsor`;

export const renderSponsors = () => {
    const roomId = getRoomId();

    renderMatchRoomSponsor(roomId);

    const dialog = getProfileDialog();
    if (dialog) {
        renderProfileSponsor(
            getProfileNickname(dialog) ?? getPlayerUrlName(),
            dialog
        );
    } else {
        renderProfileSponsor(roomId ? null : getPlayerUrlName());
    }
};

const renderMatchRoomSponsor = (roomId) => {
    const blocks = [...document.querySelectorAll(BLOCK_SELECTOR)];
    if (!roomId || !shouldShowSponsor(ROOM_PLACEMENT)) {
        removeElements(blocks);

        return;
    }

    const contentRoot = getContentRoot();
    const siblingRoot = contentRoot ? getDialogSiblingRoot(contentRoot) : null;
    const idSuffix = siblingRoot ? '-1' : '-0';
    const infoColumn = getInfoColumn(idSuffix, siblingRoot);
    const blockId = getSponsorBlockId(idSuffix);

    const current = blocks.find(
        (block) =>
            block.id === blockId &&
            block.dataset.room === roomId &&
            block.parentElement === infoColumn
    );
    removeElements(
        blocks.filter(
            (block) =>
                block !== current &&
                (block.dataset.room !== roomId || infoColumn)
        )
    );
    if (current) {
        if (infoColumn.lastElementChild !== current) {
            infoColumn.append(current);
        }

        return;
    }
    if (!infoColumn) {
        return;
    }

    const sponsor = getActiveSponsor(ROOM_PLACEMENT);
    injectSponsorStyles();
    const block = createSponsorSlot(sponsor, { variant: 'matchroom' });
    block.id = blockId;
    block.dataset.room = roomId;
    infoColumn.append(block);
};

const renderProfileSponsor = (nickname, parent = document) => {
    const existing = document.getElementById(PROFILE_SLOT_ID);
    if (!nickname || !shouldShowSponsor(PROFILE_PLACEMENT)) {
        existing?.remove();

        return;
    }

    const anchor = getProfileAdAnchor(nickname, parent);
    if (
        existing &&
        existing.dataset.nickname === nickname &&
        anchor?.container.contains(existing)
    ) {
        return;
    }

    existing?.remove();
    if (!anchor) {
        return;
    }

    const sponsor = getActiveSponsor(PROFILE_PLACEMENT);
    injectSponsorStyles();
    const slot = createSponsorSlot(sponsor, { variant: 'profile' });
    slot.id = PROFILE_SLOT_ID;
    slot.dataset.nickname = nickname;
    if (anchor.before) {
        anchor.before.before(slot);
    } else {
        anchor.container.append(slot);
    }
};

const removeElements = (elems) => elems.forEach((elem) => elem.remove());
