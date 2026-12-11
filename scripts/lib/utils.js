import path from 'path';
import assetLoader from 'bun-asset-loader';
import cssLoader from 'bun-css-loader';
import { MOCK_SPONSORS } from '../../src/shared/mockSponsors';
import * as sponsorsModule from '../../src/shared/sponsors';
import { transformManifest } from './manifest';
import {
    createSponsorsModule,
    getBundledSponsors,
    resolveSponsorLogo,
} from './sponsorAssets';

export const getBuildDir = (browser, isMock) =>
    isMock ? `./build/mock/${browser}` : `./build/${browser}`;

export const getBuildSponsors = (isMock) =>
    isMock ? MOCK_SPONSORS : sponsorsModule.SPONSORS;

const hasDevScreenshots = (browser) => isDev && browser === 'chrome';

export const generateBuildOptions = (browser, isMock = false) => {
    const basePath = getBuildDir(browser, isMock);

    return {
        entrypoints: [
            './src/background/index.js',
            './src/contentFaceIt/index.js',
            './src/contentSteam/index.js',
            './src/popup/index.js',
            ...(hasDevScreenshots(browser)
                ? ['./src/background/offscreen/index.js']
                : []),
        ],
        outdir: basePath,
        target: 'browser',
        format: 'esm',
        minify: true,
        sourcemap: isDev ? 'inline' : 'none',
        naming: '[dir].[ext]',
        define: {
            'process.env.NODE_ENV': JSON.stringify(
                isDev ? 'development' : 'production'
            ),
            '__VISUS_TARGET__': JSON.stringify(browser),
            '__VISUS_MOCK__': JSON.stringify(isMock),
        },
        plugins: [
            assetLoader(generateAssetLoaderOptions(browser, basePath, isMock)),
            cssLoader(),
            bundleActiveSponsors,
            ...(isMock ? [] : [stubMockSponsors]),
        ],
    };
};

const generateAssetLoaderOptions = (browser, basePath, isMock) => {
    const transformFunc = (content) =>
        transformManifest(content, { browser, isDev, isMock });

    return {
        assets: [
            {
                from: './src/manifest.json',
                to: basePath,
                minify: true,
                transform: transformFunc,
            },
            {
                from: './src/assets/icons',
                to: basePath,
                filter: /\.png$/,
            },
            {
                from: './src/assets/imgs',
                to: `${basePath}/imgs`,
                filter: /\.png$/,
            },
            {
                from: './src/contentSteam/contentSteam.css',
                to: basePath,
                minify: true,
            },
            {
                from: './src/popup/styles.css',
                to: basePath,
                name: 'popup.css',
                minify: true,
            },
            {
                from: './src/popup/index.html',
                to: basePath,
                name: 'popup.html',
                minify: true,
            },
            ...getSponsorLogoAssets(basePath, isMock),
            ...(hasDevScreenshots(browser)
                ? [
                      {
                          from: './src/background/offscreen/index.html',
                          to: `${basePath}/background`,
                          name: 'offscreen.html',
                          minify: true,
                      },
                  ]
                : []),
        ],
    };
};

const stubMockSponsors = {
    name: 'stubMockSponsors',
    setup(build) {
        build.onLoad(
            { filter: /[\\/]src[\\/]shared[\\/]mockSponsors\.js$/ },
            () => ({
                contents: 'export const MOCK_SPONSORS = [];',
                loader: 'js',
            })
        );
    },
};

const bundleActiveSponsors = {
    name: 'bundleActiveSponsors',
    setup(build) {
        build.onLoad(
            { filter: /[\\/]src[\\/]shared[\\/]sponsors\.js$/ },
            () => ({
                contents: createSponsorsModule(sponsorsModule),
                loader: 'js',
            })
        );
    },
};

const getSponsorLogoAssets = (basePath, isMock) =>
    getBundledSponsors(getBuildSponsors(isMock)).map(({ id, logo }) => {
        const from = resolveSponsorLogo(logo);
        if (!from) {
            throw new Error(`${id}: invalid logo path "${logo}"`);
        }

        return { from, to: path.join(basePath, 'sponsors') };
    });

const isDev = process.env.NODE_ENV === 'development';
