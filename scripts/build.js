import { rm } from 'node:fs/promises';
import {
    checkBuildMode,
    checkNoMockLeak,
    checkSponsorConfig,
    checkStoreManifests,
} from './lib/checks';
import {
    generateBuildOptions,
    getBuildDir,
    getBuildSponsors,
} from './lib/utils';

const BROWSERS = ['chrome', 'firefox'];
const isMock = process.env.VISUS_MOCK === 'true';
const isStore = process.argv.includes('--store');

try {
    checkBuildMode({ isStore, isMock, nodeEnv: process.env.NODE_ENV });

    await checkSponsorConfig(getBuildSponsors(isMock));

    const sTime = performance.now();

    if (isStore || isMock) {
        await Promise.all(
            BROWSERS.map((browser) =>
                rm(getBuildDir(browser, isMock), {
                    recursive: true,
                    force: true,
                })
            )
        );
    }

    await Promise.all(
        BROWSERS.map((browser) =>
            Bun.build(generateBuildOptions(browser, isMock))
        )
    );

    if (isStore) {
        const storeDirs = BROWSERS.map((browser) =>
            getBuildDir(browser, false)
        );
        await checkNoMockLeak(storeDirs);
        await checkStoreManifests(storeDirs);
    }

    const eTime = performance.now();

    console.log(`[BUNDLER] Built in ${eTime - sTime}ms.`);
} catch (err) {
    console.error(`[BUNDLER] ${err.message}`);
    process.exit(1);
}
