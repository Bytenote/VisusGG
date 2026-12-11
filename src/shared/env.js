import { MOCK_SPONSORS } from './mockSponsors';
import { SPONSORS } from './sponsors';
import { getSyncStorage } from './storage';

export const TARGET = __VISUS_TARGET__;
export const IS_DEV_BUILD = process.env.NODE_ENV === 'development';
export const IS_MOCK = __VISUS_MOCK__;

export const BUILD_SPONSORS = __VISUS_MOCK__ ? MOCK_SPONSORS : SPONSORS;

export const isDevMode = () =>
    IS_DEV_BUILD && getSyncStorage('devMode') === true;

export const isScreenshotMode = () =>
    IS_DEV_BUILD && getSyncStorage('screenshotMode') === true;
