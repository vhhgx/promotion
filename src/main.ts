import { createApp } from 'vue'
import App from './App.vue'
import fonts from './fonts.css?raw'
import './style.css'
import './workspace.css'
import './inspector.css'
const fontStyle = document.createElement('style')
fontStyle.textContent = fonts
document.head.append(fontStyle)
createApp(App).mount('#app')
