import { expect, test } from 'bun:test';

const FIXTURES = {
    'sponsor placements wait for loaded settings': 'settingsLoad',
    'FACEIT startup reloads settings after a failed read': 'faceitStartup',
    'Steam startup keeps changes made during the first read': 'steamStartup',
};

for (const [name, fixture] of Object.entries(FIXTURES)) {
    test(name, () => {
        const result = Bun.spawnSync(
            [process.execPath, 'test', `./tests/support/${fixture}.fixture.js`],
            { cwd: `${import.meta.dir}/..`, stdout: 'pipe', stderr: 'pipe' }
        );
        const output = `${result.stdout}${result.stderr}`;

        expect(output).toContain(' 1 pass');
        expect(result.exitCode).toBe(0);
    });
}
