import { DEV_CHROME_PERMISSIONS, WEB_ACCESSIBLE_RESOURCES } from './constants';
import { MOCK_MANIFEST_NAME } from './sponsorAssets';

export const transformManifest = (content, { browser, isDev, isMock }) => {
    let manifest = JSON.parse(content.toString());

    if (isDev) {
        manifest = addReloadCommand(manifest);
    }
    if (browser === 'chrome') {
        if (isDev) {
            manifest = addDevPermissions(manifest);
        }
    } else {
        manifest = convertManifestV3ToFirefoxV2(manifest);
    }
    if (isMock) {
        manifest = renameManifest(manifest);
    }

    return JSON.stringify(manifest);
};

const renameManifest = (manifest) => {
    manifest.name = MOCK_MANIFEST_NAME;
    if (manifest.browser_specific_settings?.gecko) {
        manifest.browser_specific_settings.gecko.id = 'visusgg-mock@localhost';
    }

    return manifest;
};

const addDevPermissions = (manifest) => {
    manifest.permissions = [
        ...new Set([...manifest.permissions, ...DEV_CHROME_PERMISSIONS]),
    ];

    return manifest;
};

const addReloadCommand = (manifest) => {
    manifest.commands = {
        reload_extension: {
            suggested_key: {
                default: 'Ctrl+Shift+E',
                mac: 'Command+Shift+E',
            },
            description: 'Reload in dev mode',
        },
    };

    return manifest;
};

const convertManifestV3ToFirefoxV2 = (manifest) => {
    manifest.manifest_version = 2;
    manifest.background = {
        scripts: ['background.js'],
    };
    manifest.content_scripts[0] = {
        ...manifest.content_scripts[0],
        all_frames: false,
    };
    manifest['browser_action'] = manifest.action;
    manifest.web_accessible_resources = WEB_ACCESSIBLE_RESOURCES;
    manifest.permissions = [
        ...manifest.permissions,
        ...manifest.host_permissions,
    ];

    manifest['browser_specific_settings'] = {
        gecko: {
            id: '{13c012e0-7b3e-48d8-8067-3f8504f91913}',
            strict_min_version: '79.0',
        },
    };

    delete manifest.action;
    delete manifest.host_permissions;

    return manifest;
};
