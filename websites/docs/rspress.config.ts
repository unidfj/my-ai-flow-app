import { defineConfig } from 'rspress/config';

export default defineConfig({
  root: './docs',
  title: 'My AI Flow',
  description: 'Monorepo docs for desktop app and shared packages',
  themeConfig: {
    nav: [
      { text: 'Guide', link: '/guide/' },
      { text: 'Architecture', link: '/architecture/' }
    ],
    sidebar: {
      '/guide/': [
        {
          text: 'Guide',
          items: [
            { text: 'Introduction', link: '/guide/' },
            { text: 'Workflow', link: '/guide/workflow' }
          ]
        }
      ],
      '/architecture/': [
        {
          text: 'Architecture',
          items: [
            { text: 'Monorepo', link: '/architecture/' },
            { text: 'Packages', link: '/architecture/packages' }
          ]
        }
      ]
    }
  }
});
