import { OFFSCREEN_TARGET } from '../../shared/devScreenshots';

chrome.runtime.onMessage.addListener((message, _, sendResponse) => {
    if (message?.target !== OFFSCREEN_TARGET) {
        return;
    }

    if (message.type === 'createBlobUrl') {
        const binary = atob(message.data);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i += 1) {
            bytes[i] = binary.charCodeAt(i);
        }

        sendResponse({
            url: URL.createObjectURL(new Blob([bytes], { type: 'image/png' })),
        });
    } else if (message.type === 'revoke') {
        URL.revokeObjectURL(message.url);
        sendResponse({});
    }
});
