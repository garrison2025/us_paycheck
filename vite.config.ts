import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss()],
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: 'vendor-react',
                test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/,
                priority: 30,
              },
              {
                name: 'vendor-icons',
                test: /node_modules[\\/]lucide-react[\\/]/,
                priority: 25,
              },
              {
                name: 'state-dossiers-a',
                test: /src[\\/]lib[\\/]tax[\\/]stateDossiersA/,
                priority: 20,
              },
              {
                name: 'state-dossiers-b',
                test: /src[\\/]lib[\\/]tax[\\/]stateDossiersB/,
                priority: 20,
              },
              {
                name: 'tax-rules',
                test: /src[\\/]lib[\\/]tax[\\/](federal|states|statesPhase2|locals|conformity|reciprocity)/,
                priority: 15,
              },
              {
                name: 'workbench-core',
                test: /src[\\/]components[\\/](PaycheckWorkbench|PayStubPreview|AnnualScheduleTable|FederalBracketChart|RaiseAndScenariosPanel)/,
                priority: 10,
              },
            ],
          },
        },
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
