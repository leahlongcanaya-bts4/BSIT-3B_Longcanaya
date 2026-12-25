# Angular Portfolio (Component-Based)

Angular conversion of `index.html` (profile + educational background) into standalone components.

## Project structure

```text
Angular-Components/
├── public/
│   ├── favicon.ico
│   └── profile-photo.jpg
├── src/
│   ├── app/
│   │   ├── demo/           # Standalone framework demo component
│   │   ├── portfolio/      # Parent component: navigation + sections
│   │   ├── profile/        # Profile header, contact details, personal info
│   │   ├── education/      # Educational background table
│   │   └── app.component.ts
│   ├── index.html          # App host page
│   ├── main.ts             # Application bootstrap
│   └── styles.css          # Global styles & CSS variables
├── angular.json
├── package.json
├── tsconfig.json
└── tsconfig.app.json
```

## Run locally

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

Build output is written to `dist/angular-installations/browser/`.
