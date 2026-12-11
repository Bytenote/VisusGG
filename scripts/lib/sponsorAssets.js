import path from 'path';

export const MOCK_MANIFEST_NAME = 'VisusGG (mock)';

export const getBundledSponsors = (sponsors) =>
    sponsors.filter((sponsor) => sponsor.active === true);

export const createSponsorsModule = (module) =>
    Object.entries(module)
        .map(([name, value]) => {
            const bundled =
                name === 'SPONSORS' ? getBundledSponsors(value) : value;

            return `export const ${name} = ${JSON.stringify(bundled)};`;
        })
        .join('\n');
export const SPONSOR_ASSETS_DIR = './src/assets/sponsors';

export const resolveSponsorLogo = (logo) => {
    if (typeof logo !== 'string' || !/^sponsors\/[\w.-]+$/.test(logo)) {
        return null;
    }

    const dir = path.resolve(SPONSOR_ASSETS_DIR);
    const file = path.resolve('./src/assets', logo);

    return path.dirname(file) === dir && !path.basename(file).startsWith('.')
        ? file
        : null;
};
