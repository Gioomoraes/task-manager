const API_KEY = Bun.env.API_KEY;

if (!API_KEY) {
  throw new Error('API_KEY environment variable is not set');
}

export { API_KEY };
