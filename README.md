# VEHICLESEC

An automotive security academy built with Next.js, React, TypeScript, Tailwind CSS, Framer Motion, Three.js and Lucide. It is a fully static front end and deploys to Vercel with default Next.js settings.

## Learning flow

Start on the study map or open a course in the academy. Each course references shared lesson IDs. Passing a lesson check earns credit once, even when multiple courses include it. A milestone requires every lesson in that level and the earlier levels. Practice quiz attempts are separate from milestone credit.

The vehicle illustration has ten labeled components. The network view projects a Three.js scene onto responsive, keyboard-accessible controls. All six classroom labs use local synthetic records. There is no vehicle I/O, diagnostic connection, executable firmware or account access in the exercises.

## Storage

There is no backend. Progress, bookmarks and notes are saved in the browser's `localStorage` (key `vs-academy`) on each device. Community submissions and shared collections are not stored online; the community page offers draft downloads instead.

Update learning material in `src/data`. Keep lesson IDs and resource IDs stable across revisions.

## Development

Requires Node.js 22.13 or newer.

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # production build into .next/
npm start
```

## Deploying to Vercel

Import the repository with the **Next.js** framework preset. Leave the Build Command, Output Directory and Install Command at their defaults.
