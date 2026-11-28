import { defineConfig } from 'vite';
import { resolve } from 'path';
import { readFileSync } from 'node:fs';

export default defineConfig({
  plugins: [{
    name: 'studio-html',
    transformIndexHtml: {
      order: 'pre',
      handler(html, context) {
        for (const part of ['masthead', 'footer', 'instrument']) {
          const slot = `<!-- studio-${part} -->`;
          if (!html.includes(slot)) continue;
          let markup = readFileSync(resolve(__dirname, 'src/showroom', part + '.html'), 'utf8');
          if (part === 'masthead') {
            const curtainBoot = readFileSync(resolve(__dirname, 'src/showroom/curtain-boot.html'), 'utf8');
            html = html.replace('</head>', curtainBoot + '</head>');
            html = html.replace('</head>', '  <link rel="stylesheet" href="/src/showroom/navigation.css">\n  <script type="module" src="/src/showroom/masthead.ts"></script>\n</head>');
          }
          if (part === 'footer') {
            const onContact = resolve(context.filename) === resolve(__dirname, 'contact/index.html');
            const enquiry = onContact ? '#enquiry-form' : '/contact/';
            markup = markup.replace('__STUDIO_ENQUIRY__', enquiry);
            html = html.replace('</head>', '  <link rel="stylesheet" href="/src/showroom/footer.css">\n</head>');
          }
          html = html.replace(slot, markup);
        }
        return html;
      },
    },
  }],
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        work: resolve(__dirname, 'work/index.html'),
        quantum: resolve(__dirname, 'work/quantum-africa/index.html'),
        approach: resolve(__dirname, 'approach/index.html'),
        about: resolve(__dirname, 'about/index.html'),
        contact: resolve(__dirname, 'contact/index.html'),
        commission: resolve(__dirname, 'commission/index.html'),
        bespoke: resolve(__dirname, 'work/studio-bespoke/index.html'),
        laterite: resolve(__dirname, 'work/laterite/index.html'),
        xbd: resolve(__dirname, 'work/xbd-collective/index.html'),
        flagship: resolve(__dirname, 'flagship/index.html'),
        flagshipWork: resolve(__dirname, 'flagship/work.html'),
        privacy: resolve(__dirname, 'privacy.html'),
        legal: resolve(__dirname, 'legal.html'),
        moreThanAGallery: resolve(__dirname, 'more-than-a-gallery/index.html'),
      },
    },
  },
});

