// logout.js
async function logout() {
  try {
    const response = await axios.post('/logout');
    window.location.href = '/';
  } catch (error) {
    console.error('Error logging out:', error);
  }
}

window.logout = logout;