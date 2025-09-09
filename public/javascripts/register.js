const registerForm = document.getElementById('registerForm');

let hasConfirmed = false;
let pendingUsername = "";
let pendingPassword = "";

function handleSuccessfulResponse(response, messageDiv) {
    if (response.status === 201) {
        if (messageDiv) {
            messageDiv.innerHTML = response.data.message;
            messageDiv.classList.remove('text-red-500', 'text-yellow-500', 'text-green-500');
            messageDiv.classList.add('text-green-500');
        }
        showWelcomeModal();
    }
}

function updateMessageWithError(messageDiv, errorMessage, status) {
    if (messageDiv) {
        messageDiv.innerHTML = errorMessage;
        messageDiv.classList.remove('text-red-500', 'text-yellow-500', 'text-green-500');

        if (status === 400) {
            messageDiv.classList.add('text-red-500');
        } else if (status === 500) {
            messageDiv.classList.add('text-yellow-500');
        }
    }
}

function processErrorMessage(errorData) {
    if (errorData?.errors?.length) return errorData.errors.join('<br>');
    if (errorData?.message) return errorData.message;
    return 'An error occurred';
}

function showAccountDeactivatedModal(message) {
    const modal = document.getElementById('accountDeactivatedModal');
    const messageElement = document.getElementById('accountDeactivatedMessage');

    if (messageElement && message) messageElement.textContent = message;
    if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');

        const closeButton = document.getElementById('closeDeactivatedModalBtn');
        if (closeButton) {
            const closeModal = () => {
                modal.classList.add('hidden');
                modal.classList.remove('flex');
                closeButton.removeEventListener('click', closeModal);
            };
            closeButton.removeEventListener('click', closeModal);
            closeButton.addEventListener('click', closeModal);
        }
    }
}

function handleUnreadMessages(loginResponse) {
    if (loginResponse.data.unreadDetail?.length > 0) {
        const detailString = loginResponse.data.unreadDetail.map(obj => `${obj.from} (${obj.count})`).join(', ');
        alert(`You have unread messages from: ${detailString}`);
    }
}

async function handleExistingUserRedirect(username, password) {
    try {
        const loginResponse = await axios.post('/users/login', { username, password }, { withCredentials: true });
        handleUnreadMessages(loginResponse);
        window.location.href = '/directory';
    } catch (error) {
        const messageDiv = document.getElementById('message');
        const errorData = error.response?.data;
        const errorMessage = processErrorMessage(errorData);

        if (errorData?.message?.includes('deactivated')) {
            showAccountDeactivatedModal(errorData.message);
        } else {
            updateMessageWithError(messageDiv, errorMessage, error.response?.status || 500);
        }
    }
}

async function handleConfirmationFlow(username, password) {
    pendingUsername = username;
    pendingPassword = password;
    showConfirmationModal(() => {
        showWelcomeModal();
    });
}

function createOverlayAndModal() {
    const overlay = document.createElement('div');
    overlay.classList.add('fixed', 'inset-0', 'w-full', 'h-full', 'bg-black/50', 'z-[999]', 'flex', 'items-center', 'justify-center');

    const modal = document.createElement('div');
    modal.classList.add('bg-white', 'p-5', 'rounded-lg', 'shadow-lg', 'z-[1000]', 'text-center', 'w-full', 'max-w-md', 'mx-4');

    return { overlay, modal };
}

function showConfirmationModal(confirmCallback) {
    const { overlay, modal } = createOverlayAndModal();

    const messageText = document.createElement('div');
    messageText.classList.add('mb-5', 'text-lg', 'font-semibold');
    messageText.textContent = "Do you confirm to create a new user?";

    const buttonContainer = document.createElement('div');
    buttonContainer.classList.add('flex', 'justify-center', 'space-x-4');

    const cancelButton = document.createElement('button');
    cancelButton.textContent = "Cancel";
    cancelButton.classList.add('bg-red-500', 'text-white', 'font-semibold', 'rounded-md', 'py-2', 'px-4', 'hover:bg-red-600');
    cancelButton.onclick = () => overlay.remove();

    const confirmButton = document.createElement('button');
    confirmButton.textContent = "Confirm";
    confirmButton.classList.add('bg-green-500', 'text-white', 'font-semibold', 'rounded-md', 'py-2', 'px-4', 'hover:bg-green-600');
    confirmButton.onclick = () => {
        overlay.remove();
        hasConfirmed = true;
        confirmCallback();
    };

    buttonContainer.appendChild(cancelButton);
    buttonContainer.appendChild(confirmButton);
    modal.appendChild(messageText);
    modal.appendChild(buttonContainer);
    overlay.appendChild(modal);
    document.body.appendChild(overlay);
}

async function createUser(username, password) {
    const messageDiv = document.getElementById('message');
    try {
        const response = await axios.post('/users/registration', { username, password, confirm: true });
        handleSuccessfulResponse(response, messageDiv);
    } catch (error) {
        const errorData = error.response?.data;
        const errorMessage = processErrorMessage(errorData);
        updateMessageWithError(messageDiv, errorMessage, error.response?.status || 500);
    }
}

function showWelcomeModal() {
    const { overlay, modal } = createOverlayAndModal();

    const welcomeTitle = document.createElement('div');
    welcomeTitle.classList.add('p-3');
    welcomeTitle.innerHTML = `
      <h2 class="mb-5 sm:mb-3 text-2xl font-bold text-gray-800">Welcome to ESN Community!</h2>
      <p class="text-base text-left font-normal text-gray-700 mt-3 ml-3 sm:ml-2 md:ml-1">
        Here you can share your status to let others know if you need assistance. Here are the statuses you can choose from:
      </p>
      <ul class="text-left mt-3 sm:mt-5 pl-6 list-disc">
        <li class="text-green-500 mb-1">OK: You do not need help</li>
        <li class="text-yellow-500 mb-1">Help: You need help, but this is not a life threatening emergency</li>
        <li class="text-red-500">Emergency: You need help now: this is a life threatening emergency!</li>
      </ul>
    `;

    const acknowledgment = document.createElement('div');
    acknowledgment.classList.add('text-center', 'mt-3', 'md:mt-2');

    const understandButton = document.createElement('button');
    understandButton.textContent = 'I Understand';
    understandButton.classList.add('bg-blue-500', 'text-white', 'font-semibold', 'rounded-md', 'py-3', 'px-6', 'hover:bg-blue-600');

    understandButton.onclick = async () => {
        if (hasConfirmed && pendingUsername && pendingPassword) {
            await createUser(pendingUsername, pendingPassword);
            window.location.href = '/directory';
        } else {
            alert("Unexpected state: confirmation not completed");
        }
    };

    acknowledgment.appendChild(understandButton);
    modal.appendChild(welcomeTitle);
    modal.appendChild(acknowledgment);
    overlay.appendChild(modal);
    document.body.appendChild(overlay);

    registerForm.reset();
}

async function handleRegistration(e) {
    e.preventDefault();

    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    const messageDiv = document.getElementById('message');

    try {
        const response = await axios.post('/users/registration', { username, password, confirm: false });

        if (response.data.redirect) {
            await handleExistingUserRedirect(username, password);
            return;
        }

        if (response.data.needConfirmation) {
            await handleConfirmationFlow(username, password);
            return;
        }

        handleSuccessfulResponse(response, messageDiv);
    } catch (error) {
        const errorData = error.response?.data;
        const errorMessage = processErrorMessage(errorData);
        updateMessageWithError(messageDiv, errorMessage, error.response?.status || 500);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const closeButton = document.getElementById('closeDeactivatedModalBtn');
    const modal = document.getElementById('accountDeactivatedModal');
    if (closeButton && modal) {
        closeButton.addEventListener('click', () => {
            modal.classList.add('hidden');
            modal.classList.remove('flex');
        });
    }
});

if (registerForm) {
    registerForm.addEventListener('submit', handleRegistration);
}
