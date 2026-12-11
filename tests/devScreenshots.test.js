import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'bun:test';
import { DEV_CHROME_PERMISSIONS } from '../scripts/lib/constants.js';
import { transformManifest } from '../scripts/lib/manifest.js';
import {
    computeClip,
    formatRunStamp,
    getFullPageHeight,
    getScreenshotPath,
    MAX_CAPTURE_HEIGHT,
    SCREENSHOT_PAGES,
    unionRects,
} from '../src/shared/devScreenshots.js';

describe('screenshot clip', () => {
    const page = { width: 1440, height: 3000 };

    test('adds the margin and rounds outwards', () => {
        expect(
            computeClip(
                { x: 100.6, y: 200.4, width: 300.2, height: 78 },
                40,
                page
            )
        ).toEqual({ x: 60, y: 160, width: 381, height: 159, scale: 1 });
    });

    test('takes a margin per side', () => {
        expect(
            computeClip(
                { x: 100, y: 200, width: 300, height: 78 },
                { top: 20, right: 24, bottom: 24, left: 24 },
                page
            )
        ).toEqual({ x: 76, y: 180, width: 348, height: 122, scale: 1 });
    });

    test('stays inside the page', () => {
        expect(
            computeClip({ x: 10, y: 2950, width: 1420, height: 40 }, 40, page)
        ).toEqual({ x: 0, y: 2910, width: 1440, height: 90, scale: 1 });
    });

    test('union covers every target and skips missing ones', () => {
        expect(
            unionRects([
                { x: 232, y: 0, width: 976, height: 300 },
                null,
                { x: 240, y: 400, width: 640, height: 200 },
                { x: 0, y: 0, width: 0, height: 0 },
            ])
        ).toEqual({ x: 232, y: 0, width: 976, height: 600 });
        expect(unionRects([null])).toBeNull();
    });
});

describe('full-page height', () => {
    test('an inner scroll container adds what it hides', () => {
        expect(
            getFullPageHeight({
                viewportHeight: 900,
                documentHeight: 900,
                hiddenScrollHeight: 1450.5,
            })
        ).toBe(2351);
    });

    test('is capped', () => {
        expect(
            getFullPageHeight({ viewportHeight: 900, documentHeight: 40000 })
        ).toBe(MAX_CAPTURE_HEIGHT);
    });
});

test('download path: run folder and page-shot name, no ":"', () => {
    const stamp = formatRunStamp(new Date(2026, 11, 6, 9, 5, 7));

    expect(getScreenshotPath(stamp, 'faceit-room', 'ad')).toBe(
        'visusgg-screenshots/2026-12-06_09-05-07/faceit-room-ad.png'
    );
});

test('popup shots: FACEIT, Steam and Sponsors pages, one file each', () => {
    const popup = SCREENSHOT_PAGES.filter((page) => page.extensionPath);

    expect(
        popup.map((page) => [
            page.extensionPath,
            ...page.shots.map((shot) =>
                getScreenshotPath('s', page.id, shot.name)
            ),
        ])
    ).toEqual([
        [
            'popup.html?screenshot=faceit',
            'visusgg-screenshots/s/popup-faceit.png',
        ],
        [
            'popup.html?screenshot=steam',
            'visusgg-screenshots/s/popup-steam.png',
        ],
        [
            'popup.html?screenshot=sponsors',
            'visusgg-screenshots/s/popup-sponsors.png',
        ],
    ]);
});

describe('manifest transform', () => {
    const source = readFileSync('src/manifest.json', 'utf8');
    const permissionsOf = (options) =>
        JSON.parse(transformManifest(source, options)).permissions;

    test('only Chrome dev and mock builds get the screenshot permissions', () => {
        const store = { isDev: false, isMock: false };
        const dev = { isDev: true, isMock: true };

        expect(permissionsOf({ browser: 'chrome', ...store })).toEqual(
            JSON.parse(source).permissions
        );
        expect(permissionsOf({ browser: 'chrome', ...dev })).toEqual(
            expect.arrayContaining(DEV_CHROME_PERMISSIONS)
        );
        for (const options of [
            { browser: 'firefox', ...store },
            { browser: 'firefox', ...dev },
        ]) {
            const permissions = permissionsOf(options);
            for (const permission of DEV_CHROME_PERMISSIONS) {
                expect(permissions).not.toContain(permission);
            }
        }
    });
});
