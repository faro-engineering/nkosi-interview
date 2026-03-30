import {defineConfig, Plugin} from 'vite'
import react from '@vitejs/plugin-react'

function solutionRoutePlugin(): Plugin {
    return {
        name: 'solution-route',
        enforce: 'pre',
    }
}

export default defineConfig({
    plugins: [
        react({
            jsxRuntime: 'classic'
        }),
        solutionRoutePlugin()
    ],
    server: {
        port: 5500,
        host: true
    }
})