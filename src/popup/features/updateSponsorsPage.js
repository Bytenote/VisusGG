import { TARGET } from '../../shared/env';
import {
    getActiveSponsors,
    needsSponsorNotice,
} from '../../shared/helpers/sponsors';
import { PLACEMENTS } from '../../shared/sponsors';
import { createSponsorCard } from '../components/sponsorCard';

const DISCLOSURE =
    'VisusGG is supported by paid sponsorships. Sponsor content is labelled and can be turned on or off.';

const TEXTS = {
    chrome: {
        notice: 'VisusGG now shows a small, labelled sponsor message on FACEIT and Steam pages to support development. You can turn it off with the switch below.',
        accept: 'Got it',
        decline: 'Turn off',
    },
    firefox: {
        notice: 'VisusGG can show a small, labelled sponsor message on FACEIT and Steam pages to support development. It stays off unless you enable it.',
        accept: 'Enable',
        decline: 'Keep off',
    },
};

export const setSponsorsPage = () => {
    const texts = TEXTS[TARGET] ?? TEXTS.chrome;
    const hasSponsor = PLACEMENTS.some(
        (placement) => getActiveSponsors(placement).length > 0
    );

    document.getElementById('sponsors-active').hidden = !hasSponsor;
    document.getElementById('sponsors-empty').hidden = hasSponsor;

    document.getElementById('sponsor-notice-text').textContent = texts.notice;
    document.getElementById('notice-accept').textContent = texts.accept;
    document.getElementById('notice-decline').textContent = texts.decline;
    document.getElementById('sponsor-disclosure').textContent = DISCLOSURE;

    const cards = getActiveSponsors('sponsorsPage').map(createSponsorCard);
    document.getElementById('sponsor-cards').replaceChildren(...cards);
    document.getElementById('sponsor-cards-section').hidden = cards.length < 1;

    updateSponsorNotice();
};

export const updateSponsorNotice = () => {
    const hasNotice = needsSponsorNotice();

    document.getElementById('sponsor-notice').hidden = !hasNotice;
    document
        .getElementById('nav-sponsors')
        .classList.toggle('has-dot', hasNotice);
};
