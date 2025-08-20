const axios = require('axios');

const RETELL_API_BASE = process.env.RETELL_API_BASE || 'https://api.retellai.com';
const RETELL_API_KEY = process.env.RETELL_API_KEY;

if (!RETELL_API_KEY) {
    throw new Error('RETELL_API_KEY is not defined in environment variables');
}

const phoneNumberService = {
    async listPhoneNumbers() {
        const response = await axios.get(`${RETELL_API_BASE}/list-phone-numbers`, {
            headers: {
                Authorization: `Bearer ${RETELL_API_KEY}`,
            },
        });
        return response.data;
    },

    async getPhoneNumber(phoneNumber) {
        const response = await axios.get(`${RETELL_API_BASE}/get-phone-number/${phoneNumber}`, {
            headers: {
                Authorization: `Bearer ${RETELL_API_KEY}`,
            },
        });
        return response.data;
    },

    async updatePhoneNumber(phoneNumber, data) {
        const response = await axios.patch(`${RETELL_API_BASE}/update-phone-number/${phoneNumber}`, data, {
            headers: {
                Authorization: `Bearer ${RETELL_API_KEY}`,
                'Content-Type': 'application/json',
            },
        });
        return response.data;
    },

    async deletePhoneNumber(phoneNumber) {
        const response = await axios.delete(`${RETELL_API_BASE}/delete-phone-number/${phoneNumber}`, {
            headers: {
                Authorization: `Bearer ${RETELL_API_KEY}`,
            },
        });
        return response.data;
    },
};

module.exports = phoneNumberService;
