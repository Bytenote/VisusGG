import {
    DOWNLOAD_DIR,
    SCREENSHOT_MESSAGE,
    SCREENSHOT_STATUS_KEY,
    SCREENSHOT_TOGGLE_ID,
} from '../../shared/devScreenshots';
import { TARGET } from '../../shared/env';
import { logger } from '../../shared/logger';
import { createOption, createToggle, initDevSwitch } from './devOptions';

export const initScreenshotOption = () => {
    const option = createOption(
        'option-screenshot',
        'Screenshot mode',
        'Hide names and avatars on FACEIT for screenshots. Dev builds only.',
        createToggle(SCREENSHOT_TOGGLE_ID)
    );
    document.getElementById('option-dev').after(option);

    initDevSwitch('screenshotMode', SCREENSHOT_TOGGLE_ID);

    if (TARGET === 'chrome') {
        initScreenshotButton(option);
    }
};

const initScreenshotButton = (option) => {
    const button = document.createElement('button');
    const status = document.createElement('span');

    button.className = 'form-submit-btn';
    button.type = 'button';
    button.textContent = 'take';
    button.title = `Take screenshots (saved to Downloads/${DOWNLOAD_DIR})`;
    button.setAttribute('aria-label', 'Take screenshots');
    button.style.marginRight = '8px';
    status.className = 'option-desc';
    status.setAttribute('role', 'status');
    status.style.display = 'block';
    status.style.marginTop = '4px';
    status.hidden = true;

    option.querySelector('.option-action').prepend(button);
    option.querySelector('.option-text').append(status);

    const render = (run) => {
        status.textContent = run?.text ?? '';
        status.hidden = !run?.text;
        button.disabled = run?.state === 'running';
    };

    button.addEventListener('click', async () => {
        render({ state: 'running', text: 'Starting...' });
        try {
            const res = await chrome.runtime.sendMessage({
                type: SCREENSHOT_MESSAGE,
            });
            if (!res?.ok) {
                render({ state: 'error', text: res?.error ?? 'Not started.' });
            }
        } catch (err) {
            logger.error(err);
            render({ state: 'error', text: `Not started: ${err.message}` });
        }
    });

    chrome.storage.session
        .get(SCREENSHOT_STATUS_KEY)
        .then((res) => render(res[SCREENSHOT_STATUS_KEY]))
        .catch((err) => logger.error(err));
    chrome.storage.onChanged.addListener((changes, areaName) => {
        if (areaName === 'session' && SCREENSHOT_STATUS_KEY in changes) {
            render(changes[SCREENSHOT_STATUS_KEY].newValue);
        }
    });
};
