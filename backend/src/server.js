const appModule = require('./app');
const app = appModule.app || appModule.default || appModule;

const PORT = process.env.PORT || 4000;

app.listen(PORT, () => {
  console.log(`Sweety API listening on http://localhost:${PORT}`);
});