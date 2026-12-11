export const displaySnackbar = (parent, message, isError = false) => {
    removeSnackbar();

    const feedbackElem = document.createElement('div');
    feedbackElem.classList.add('feedback');
    feedbackElem.classList.toggle('feedback-error', isError);
    feedbackElem.textContent = message;

    parent.append(feedbackElem);

    setTimeout(() => {
        feedbackElem.remove();
    }, 1500);
};

const removeSnackbar = () => {
    const feedbackElem = document.querySelector('.feedback');
    if (feedbackElem) {
        feedbackElem.remove();
    }
};
