const API_BASE_URL = 'http://localhost:5000/api';

export const submitStretchData = async (payload) => {
  try {
    const response = await fetch(`${API_BASE_URL}/stretches/record`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    return await response.json();
  } catch (error) {
    console.error('API Error:', error);
    return { success: false, message: 'Connection Error' };
  }
};

export const fetchWeeklyGraphData = async (userId) => {
  try {
    const response = await fetch(`${API_BASE_URL}/stretches/weekly-stats?user_id=${userId}`);
    return await response.json();
  } catch (error) {
    console.error('API Error:', error);
    return { success: false, data: [] };
  }
};