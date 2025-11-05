import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // This loads the variables from your .env file
  const env = loadEnv(mode, process.cwd(), '');
  
  return {
    plugins: [react()],
    // This 'define' block makes the environment variable 
    // available in your client-side code as `process.env.API_KEY`
    define: {
      'process.env.API_KEY': JSON.stringify(env.API_KEY)
    }
  }
})