# document-builder

Angular plugin for designing, filling, signing and exporting documents.

## Setup in a host app

1. Register the plugin in your `ApplicationConfig`:

   ```ts
   import { provideDocumentBuilder } from 'document-builder';

   export const appConfig: ApplicationConfig = {
     providers: [
       provideDocumentBuilder({
         theme: 'system', // 'system' | 'light' | 'dark'
         locale: 'en',
         translations: {
           de: { 'common.loading': 'Wird geladen…' },
         },
       }),
     ],
   };
   ```

2. Include the stylesheet once in your global styles:

   ```scss
   @use 'document-builder/styles/document-builder';
   ```

   All plugin styles are scoped to `.doc-root`, so your own elements are not restyled. Override any
   `--doc-*` colour token on `.doc-root` to adjust the theme.

3. Change the theme or language at runtime with `ThemeService.setMode()` and
   `TranslationService.setLocale()`.

## Entry points

| Import | Contents |
|---|---|
| `document-builder` | Angular providers, services, directives, pipes and components |
| `document-builder/core` | Framework-free model (no Angular imports) |
| `document-builder/styles/*` | SCSS: `document-builder` (main stylesheet) and the mixins |

## Building

```sh
npm run build:lib   # output in dist/document-builder
```
