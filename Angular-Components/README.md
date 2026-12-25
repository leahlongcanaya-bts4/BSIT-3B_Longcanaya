# AngularInstallations

This project is a simple Angular application containing a standalone demo component (`DemoComponent`) that showcases core Angular framework features (signals, data binding, event handling, and `*ngFor`/`*ngIf` rendering).

## Project structure

```text
Angular-Installations/
├── public/                 # Static public assets
├── src/
│   ├── app/
│   │   ├── demo/           # Demo component (ts/html/css)
│   │   └── app.component.ts
│   ├── index.html          # App host page
│   ├── main.ts             # Application bootstrap
│   └── styles.css          # Global styles
├── angular.json            # Angular workspace configuration
├── package.json            # Dependencies and scripts
├── tsconfig.json           # Base TypeScript configuration
└── tsconfig.app.json       # App TypeScript configuration
```

## Run locally

From this folder:

```powershell
npm start
```

Or using the local Angular CLI directly:

```powershell
node .\node_modules\@angular\cli\bin\ng.js serve
```

Then open `http://localhost:4200/`.

## Build

```powershell
npm run build
```

Build output is written to `dist/angular-installations/`.
