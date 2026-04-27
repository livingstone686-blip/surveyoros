import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Change '/surveyoros/' to match your GitHub repository name exactly.
// e.g. if your repo is github.com/yourname/my-app  →  base: '/my-app/'
export default defineConfig({
  plugins: [react()],
  base: 'https://livingstone686-blip.github.io/surveyoros/',
})
