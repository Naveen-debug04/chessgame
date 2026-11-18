const configuredApiUrl = import.meta.env.VITE_API_URL?.trim();
const apiBaseUrl = (configuredApiUrl || '/api').replace(/\/+$/, '') || '/api';
const API_URL = apiBaseUrl.endsWith('/api') ? apiBaseUrl : `${apiBaseUrl}/api`;

export async function apiRequest(endpoint, options = {}) {
  const token = localStorage.getItem('chessverse_token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const config = {
    ...options,
    headers,
  };

  try {
    const response = await fetch(`${API_URL}/${endpoint.replace(/^\/+/, '')}`, config);
    let data;
    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      data = await response.json();
    } else {
      const text = await response.text();
      try {
        data = JSON.parse(text);
      } catch {
        data = { message: text || `Server error (${response.status})` };
      }
    }

    if (!response.ok) {
      throw new Error(data.message || `Request failed with status ${response.status}`);
    }

    return data;
  } catch (error) {
    console.error(`[API Error] ${endpoint}:`, error);
    if (error.name === 'TypeError' && (error.message.includes('fetch') || error.message.includes('Failed to fetch') || error.message.includes('NetworkError'))) {
      throw new Error('Unable to connect to the backend server. Please verify the server is running on port 5000.');
    }
    throw error;
  }
}

export const api = {
  // Auth
  login: (credentials) => apiRequest('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
  register: (userData) => apiRequest('/auth/register', { method: 'POST', body: JSON.stringify(userData) }),
  getMe: () => apiRequest('/auth/me'),
  updateProfile: (updates) => apiRequest('/auth/profile', { method: 'PATCH', body: JSON.stringify(updates) }),
  logout: () => apiRequest('/auth/logout', { method: 'POST' }),

  // Games
  getGame: (id) => apiRequest(`/games/${id}`),
  getHistory: (limit = 20) => apiRequest(`/games/history?limit=${limit}`),
  createPrivateRoom: (options) => apiRequest('/games/rooms', { method: 'POST', body: JSON.stringify(options) }),
  createBotMatch: (options) => apiRequest('/games/bot', { method: 'POST', body: JSON.stringify(options) }),
  getAnalysis: (id) => apiRequest(`/games/analysis/${id}`),
  getOnlinePlayers: () => apiRequest('/games/online-players'),
  challengePlayer: (options) => apiRequest('/games/challenge', { method: 'POST', body: JSON.stringify(options) }),

  // Leaderboard & Users
  getLeaderboard: (timeControl = 'all') => apiRequest(`/leaderboard?timeControl=${timeControl}`),
  searchUsers: (query) => apiRequest(`/leaderboard/search?q=${encodeURIComponent(query)}`),
  getUserProfile: (id) => apiRequest(`/users/${id}`),

  // Friends
  getFriends: () => apiRequest('/friends'),
  sendFriendRequest: (targetUserId) => apiRequest('/friends/requests', { method: 'POST', body: JSON.stringify({ targetUserId }) }),
  respondFriendRequest: (requestId, action) => apiRequest('/friends/requests/respond', { method: 'PATCH', body: JSON.stringify({ requestId, action }) }),

  // Notifications
  getNotifications: () => apiRequest('/notifications'),
  markNotificationRead: (id) => apiRequest(`/notifications/${id}/read`, { method: 'PATCH' }),
  markAllNotificationsRead: () => apiRequest('/notifications/read-all', { method: 'PATCH' }),
};
