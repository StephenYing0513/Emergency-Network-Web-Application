document.addEventListener('DOMContentLoaded', function() {
  const socketHandler = new SocketHandler();
  const layoutManager = new LayoutManager();
  const userEditManager = new UserEditManager(socketHandler);
  layoutManager.setupAutopadding();
  userEditManager.setupEditUserHandlers();
});

class SocketHandler {
  constructor() {
    this.socket = io();
    this.setupSocketListeners();
    this.joinAdminRoom();
  }

  joinAdminRoom() {
    this.socket.emit('join-admin-room', { username: window.currentUsername });
  }

  setupSocketListeners() {
    this.socket.on('account-deactivated', this.handleAccountDeactivation.bind(this));
    this.socket.on('user-profile-updated', this.handleUserProfileUpdate.bind(this));
  }

  handleAccountDeactivation(data) {
    alert(data.message);
    window.location.href = '/login';
  }

  handleUserProfileUpdate(updatedUser) {
    if (updatedUser.updatedBy === window.currentUsername) return;
    this.updateUserRowInUI(updatedUser);
  }

  updateUserRowInUI(updatedUser) {
    const userRows = document.querySelectorAll('.edit-user-row');
    for (const row of userRows) {
      if (row.getAttribute('data-user-id') === updatedUser.id) {
        const usernameElement = row.querySelector('.text-lg.font-medium');
        if (usernameElement) usernameElement.textContent = updatedUser.username;

        const privilegeBadge = row.querySelectorAll('[class*="bg-"][class*="text-"]')[0];
        if (privilegeBadge) {
          privilegeBadge.classList.remove('bg-purple-100', 'text-purple-800', 'bg-blue-100', 'text-blue-800', 'bg-gray-100', 'text-gray-800');
          if (updatedUser.privilege === 'Administrator') {
            privilegeBadge.classList.add('bg-purple-100', 'text-purple-800');
          } else if (updatedUser.privilege === 'Coordinator') {
            privilegeBadge.classList.add('bg-blue-100', 'text-blue-800');
          } else {
            privilegeBadge.classList.add('bg-gray-100', 'text-gray-800');
          }
          privilegeBadge.textContent = updatedUser.privilege;
        }

        const statusBadge = row.querySelectorAll('[class*="bg-"][class*="text-"]')[1];
        if (statusBadge) {
          statusBadge.classList.remove('bg-green-100', 'text-green-800', 'bg-red-100', 'text-red-800');
          if (updatedUser.accountStatus === 'Active') {
            statusBadge.classList.add('bg-green-100', 'text-green-800');
          } else {
            statusBadge.classList.add('bg-red-100', 'text-red-800');
          }
          statusBadge.textContent = updatedUser.accountStatus;
        }
        break;
      }
    }
  }
}

class LayoutManager {
  setupAutopadding() {
    const header = document.querySelector('.fixed.top-0');
    const autoPadding = document.getElementById('auto-padding');
    if (header && autoPadding) {
      const setAutoPadding = () => autoPadding.style.height = `${header.offsetHeight}px`;
      setAutoPadding();
      window.addEventListener('resize', setAutoPadding);
    }
  }
}

class UserEditManager {
  constructor(socketHandler) {
    this.socketHandler = socketHandler;
    this.editUserModal = document.getElementById('editUserModal');
  }

  setupEditUserHandlers() {
    this.setupRowClickHandlers();
    this.setupModalCloseButtons();
    this.setupFormSubmission();
    this.setupFormValidation();
    this.setupUsernameValidation();
  }

  setupRowClickHandlers() {
    const editUserRows = document.querySelectorAll('.edit-user-row');
    const editUserModal = this.editUserModal;
    editUserRows.forEach(row => {
      row.addEventListener('click', async function () {
        const userId = this.getAttribute('data-user-id');
        try {
          const response = await axios.get(`/admin/users/${userId}`);
          if (response.data.success) {
            const user = response.data.user;
            document.getElementById('editUserId').value = user.id;
            document.getElementById('editUsername').value = user.username;
            document.getElementById('originalUsername').value = user.username;
            document.getElementById('editPrivilege').value = user.privilege;
            document.getElementById('editAccountStatus').value = user.accountStatus;
            document.getElementById('validateUsernameBtn').classList.add('hidden');
            document.getElementById('usernameValidTick').classList.remove('hidden');
            if (document.getElementById('newPassword')) {
              document.getElementById('newPassword').value = '';
              document.getElementById('passwordValidIcon').classList.add('hidden');
            }
            document.getElementById('usernameError').classList.add('hidden');
            editUserModal.classList.remove('hidden');
          } else {
            UIHelper.showErrorMessage('Error fetching user data: ' + response.data.message);
          }
        } catch (error) {
          console.error('Error:', error);
          UIHelper.showErrorMessage('An error occurred while fetching user data');
        }
      });
    });
  }

  setupModalCloseButtons() {
    const closeEditModalBtn = document.getElementById('closeEditModalBtn');
    const cancelEditBtn = document.getElementById('cancelEditBtn');
    const editUserModal = this.editUserModal;
    if (closeEditModalBtn) closeEditModalBtn.addEventListener('click', () => editUserModal.classList.add('hidden'));
    if (cancelEditBtn) cancelEditBtn.addEventListener('click', () => editUserModal.classList.add('hidden'));
  }

  setupUsernameValidation() {
    const validateUsernameBtn = document.getElementById('validateUsernameBtn');
    if (validateUsernameBtn) {
      validateUsernameBtn.addEventListener('click', async function () {
        const username = document.getElementById('editUsername').value;
        const currentUsername = document.getElementById('originalUsername').value;
        const usernameError = document.getElementById('usernameError');
        const usernameValidTick = document.getElementById('usernameValidTick');

        usernameError.classList.add('hidden');
        usernameValidTick.classList.add('hidden');

        if (!username) {
          usernameError.textContent = 'Username is required';
          usernameError.classList.remove('hidden');
          return;
        }

        try {
          const response = await axios.post('/admin/valid-username', { username, currentUsername });
          if (response.data.success && response.data.isValid) {
            validateUsernameBtn.classList.add('hidden');
            usernameValidTick.classList.remove('hidden');
          } else {
            usernameError.textContent = response.data.message;
            usernameError.classList.remove('hidden');
          }
        } catch (error) {
          console.error('Username validation error:', error);
          usernameError.textContent = error.response?.data?.message || 'Error validating username';
          usernameError.classList.remove('hidden');
        }
      });
    }

    const usernameInput = document.getElementById('editUsername');
    if (usernameInput) {
      usernameInput.addEventListener('input', function () {
        const username = this.value;
        const originalUsername = document.getElementById('originalUsername').value;
        if (username === originalUsername) {
          document.getElementById('validateUsernameBtn').classList.add('hidden');
          document.getElementById('usernameValidTick').classList.remove('hidden');
          document.getElementById('usernameError').classList.add('hidden');
        } else {
          document.getElementById('validateUsernameBtn').classList.remove('hidden');
          document.getElementById('usernameValidTick').classList.add('hidden');
          document.getElementById('usernameError').classList.add('hidden');
        }
      });
    }
  }

  setupFormSubmission() {
    const editUserForm = document.getElementById('editUserForm');
    const loadingOverlay = document.getElementById('loadingOverlay');
    const socketHandler = this.socketHandler;
    const editUserModal = this.editUserModal;

    if (editUserForm) {
      editUserForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        loadingOverlay.classList.remove('hidden');
        const userId = document.getElementById('editUserId').value;
        const username = document.getElementById('editUsername').value;
        const originalUsername = document.getElementById('originalUsername').value;
        const privilege = document.getElementById('editPrivilege').value;
        const accountStatus = document.getElementById('editAccountStatus').value;
        const newPassword = document.getElementById('newPassword').value;
        document.getElementById('usernameError').classList.add('hidden');
        if (document.getElementById('passwordError')) document.getElementById('passwordError').classList.add('hidden');
        document.getElementById('editFeedbackMessage').classList.add('hidden');
        if (username !== originalUsername && document.getElementById('validateUsernameBtn').classList.contains('hidden') === false) {
          document.getElementById('usernameError').textContent = 'Please validate the username first';
          document.getElementById('usernameError').classList.remove('hidden');
          loadingOverlay.classList.add('hidden');
          return;
        }
        if (accountStatus === 'Inactive') {
          if (!confirm(`Are you sure you want to deactivate ${username}'s account?`)) {
            loadingOverlay.classList.add('hidden');
            return;
          }
        }

        try {
          const requestData = { username, privilege, accountStatus };
          if (newPassword) requestData.newPassword = newPassword;
          const response = await axios.put(`/admin/users/${userId}`, requestData);
          if (response.data.success) {
            const updatedUser = { id: userId, username, privilege, accountStatus, updatedBy: window.currentUsername };
            socketHandler.updateUserRowInUI(updatedUser);
            editUserModal.classList.add('hidden');
            UIHelper.showSuccessMessage('User profile updated successfully');
            UserEditManager.clearEditForm();
          } else {
            if (response.data.message.includes('Username')) {
              document.getElementById('usernameError').textContent = response.data.message;
              document.getElementById('usernameError').classList.remove('hidden');
            } else if (response.data.message.includes('Password')) {
              document.getElementById('passwordError').textContent = response.data.message;
              document.getElementById('passwordError').classList.remove('hidden');
            } else {
              UIHelper.showErrorMessage(response.data.message);
            }
          }
        } catch (error) {
          console.error('Error:', error);
          if (
            error.response?.status === 400 &&
            error.response.data?.message?.includes('at least one active Administrator')
          ) {
            UIHelper.showErrorMessage('At least one active Administrator must remain in the system.');
          } else {
            UIHelper.showErrorMessage('An error occurred while updating user profile');
          }
        }finally {
          loadingOverlay.classList.add('hidden');
        }
      });
    }
  }

  setupFormValidation() {
    const newPasswordInput = document.getElementById('newPassword');
    const passwordValidIcon = document.getElementById('passwordValidIcon');
    if (newPasswordInput && passwordValidIcon) {
      newPasswordInput.addEventListener('input', function () {
        const password = this.value;
        const passwordError = document.getElementById('passwordError');
        if (password.length >= 4) {
          passwordValidIcon.classList.remove('hidden');
          passwordError.classList.add('hidden');
        } else {
          passwordValidIcon.classList.add('hidden');
          if (password.length > 0) {
            passwordError.textContent = 'Password must be at least 4 characters long';
            passwordError.classList.remove('hidden');
          } else {
            passwordError.classList.add('hidden');
          }
        }
      });
    }
  }

  static clearEditForm() {
    document.getElementById('editUserForm').reset();
    document.getElementById('usernameError').classList.add('hidden');
    if (document.getElementById('passwordError')) document.getElementById('passwordError').classList.add('hidden');
    document.getElementById('editFeedbackMessage').classList.add('hidden');
    if (document.getElementById('passwordValidIcon')) document.getElementById('passwordValidIcon').classList.add('hidden');
    document.getElementById('usernameValidTick').classList.add('hidden');
    document.getElementById('validateUsernameBtn').classList.remove('hidden');
  }
}

class UIHelper {
  static showSuccessMessage(message, elementId = 'editFeedbackMessage') {
    const feedbackElement = document.getElementById(elementId);
    feedbackElement.textContent = message;
    feedbackElement.classList.remove('hidden', 'bg-red-100', 'text-red-800');
    feedbackElement.classList.add('bg-green-100', 'text-green-800');
  }

  static showErrorMessage(message, elementId = 'editFeedbackMessage') {
    const feedbackElement = document.getElementById(elementId);
    feedbackElement.textContent = message;
    feedbackElement.classList.remove('hidden', 'bg-green-100', 'text-green-800');
    feedbackElement.classList.add('bg-red-100', 'text-red-800');
  }
}
