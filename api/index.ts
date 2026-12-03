import { attachErrorHandler, createApiApp } from '../server/app.ts';

const app = createApiApp();
attachErrorHandler(app);

export default app;
