// src/lib/api.ts

// Backend API URL - WAMP Server configuration
const API_BASE_URL = 'http://localhost/php/juin-version-main/backend/public/api';

type RequestMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

interface ApiRequestOptions {
    method?: RequestMethod;
    body?: any;
    headers?: Record<string, string>;
}

function decodeHtml(str: any): any {
    if (typeof str !== 'string') return str;
    return str
        .replace(/&quot;/g, '"')
        .replace(/&#039;/g, "'")
        .replace(/&apos;/g, "'")
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&amp;/g, '&');
}

function decodeResponse<T>(data: T): T {
    if (data === null || data === undefined) return data;
    if (typeof data === 'string') {
        return decodeHtml(data) as unknown as T;
    }
    if (Array.isArray(data)) {
        return data.map(decodeResponse) as unknown as T;
    }
    if (typeof data === 'object') {
        const res: any = {};
        for (const key in data) {
            if (Object.prototype.hasOwnProperty.call(data, key)) {
                res[key] = decodeResponse(data[key]);
            }
        }
        return res as T;
    }
    return data;
}

export const api = {
    fetch: async <T>(endpoint: string, options: ApiRequestOptions = {}): Promise<T> => {
        const { method = 'GET', body, headers = {} } = options;

        const token = localStorage.getItem('token');
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        if (body) {
            headers['Content-Type'] = 'application/json';
        }

        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
            method,
            headers,
            body: body ? JSON.stringify(body) : undefined,
        });

        const data = await response.json();

        if (!response.ok) {
            if (data.message === 'MAINTENANCE_ACTIVE') {
                window.dispatchEvent(new CustomEvent('maintenance-mode'));
            }
            throw new Error(data.message || 'An error occurred');
        }

        return decodeResponse(data);
    }
};
