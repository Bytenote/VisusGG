import { IS_MOCK } from '../../shared/env';
import { onLocalStorageChanged } from '../../shared/storage';
import { updateSwitchValue } from '../components/switch';
import { switchSubmitter } from '../helpers/submitters';
import { setSwitchValue } from './updateSwitches';

export const initDevOptions = () => {
    const buildTag = createElem(
        'span',
        'build-tag',
        IS_MOCK ? 'mock build' : 'dev build'
    );
    buildTag.id = 'build-tag';
    buildTag.style.cssText =
        'margin-left: 8px; padding: 1px 6px; border: 1px solid var(--color-border); border-radius: 3px; color: var(--color-text-secondary); font-size: 10px; font-weight: 600; letter-spacing: 0.4px; text-transform: uppercase; vertical-align: middle;';
    document.querySelector('.heading').firstElementChild.after(buildTag);

    const resetButton = createElem('button', 'form-submit-btn', 'reset');
    resetButton.id = 'reset-notice-btn';
    resetButton.name = 'resetNotice';
    resetButton.type = 'submit';
    document
        .getElementById('reset-btn')
        .closest('.option')
        .before(
            createOption(
                'option-dev',
                'Developer mode',
                'Run the match room features in every match room, not only in your own. Dev builds only.',
                createToggle('toggle-dev')
            ),
            createOption(
                'option-reset-notice',
                'Reset sponsor notice',
                'Show the sponsor notice again. Dev builds only.',
                resetButton
            )
        );

    initDevSwitch('devMode', 'toggle-dev');
};

export const initDevSwitch = (storageKey, id) => {
    const input = document.getElementById(id);

    setSwitchValue(storageKey, id);
    input.addEventListener('change', (e) => switchSubmitter(e, storageKey));
    onLocalStorageChanged((changes) => {
        if (storageKey in changes) {
            updateSwitchValue(input, changes[storageKey].newValue === true);
        }
    });
};

export const createOption = (id, heading, desc, actionElem) => {
    const option = createElem('div', 'option');
    option.id = id;
    const content = createElem('div', 'option-content');
    const text = createElem('div', 'option-text');
    text.append(
        createElem('div', 'option-heading', heading),
        createElem('span', 'option-desc', desc)
    );
    const action = createElem('div', 'option-action');
    action.append(actionElem);
    content.append(text, action);
    option.append(content);

    return option;
};

export const createToggle = (id) => {
    const toggle = createElem('label', 'toggle');
    const input = createElem('input', 'toggle-switch-input');
    input.id = id;
    input.type = 'checkbox';
    toggle.append(input, createElem('span', 'toggle-span'));

    return toggle;
};

const createElem = (tag, className, text = null) => {
    const elem = document.createElement(tag);
    elem.className = className;
    if (text != null) {
        elem.textContent = text;
    }

    return elem;
};
