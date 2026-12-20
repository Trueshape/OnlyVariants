import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

// With ONLYVARIANTS_AUTOCLOSE set (by "Avvia OnlyVariants.bat"), the server
// quits once every page of the site has been closed, taking its console window
// with it. It waits one second (five checks), so a reload doesn't count.
function exitWhenPageClosed(): Plugin {
  return {
    name: 'exit-when-page-closed',
    configureServer(server) {
      if (!process.env.ONLYVARIANTS_AUTOCLOSE) return;
      let opened = false;
      let emptyChecks = 0;
      const timer = setInterval(() => {
        if (server.ws.clients.size > 0) {
          opened = true;
          emptyChecks = 0;
        } else if (opened && ++emptyChecks >= 5) {
          process.exit(0);
        }
      }, 200);
      // Vite builds a new server when this file changes; drop the old timer.
      server.httpServer?.on('close', () => clearInterval(timer));
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), exitWhenPageClosed()],
  server: { port: 5181, strictPort: true },
  preview: { port: 5181, strictPort: true },
});
