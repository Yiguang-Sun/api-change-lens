import { createComparisonServer } from './src/api/app.mjs';
const port = 3000;
createComparisonServer().listen(port, '127.0.0.1', () => console.log(`Listening on http://127.0.0.1:${port}`));