import 'dotenv/config'
import { initWhatsApp } from './whatsapp'

console.log(`
╔═══════════════════════════════════════════╗
║      🤖 AXORA WHATSAPP BOT v1.0.0        ║
║         Asistente de Ventas IA           ║
╚═══════════════════════════════════════════╝
`)

// Check required environment variables
if (!process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY === 'sk-your-openai-api-key-here') {
    console.error('❌ Error: OPENAI_API_KEY no configurada en .env')
    console.log('   Por favor, agrega tu API key de OpenAI al archivo .env')
    process.exit(1)
}

console.log('🔧 Configuración:')
console.log(`   - Modelo: ${process.env.OPENAI_MODEL || 'gpt-4o'}`)
console.log(`   - CRM API: ${process.env.CRM_API_URL || 'http://localhost:3001/api/leads'}`)
console.log(`   - Redis: ${process.env.REDIS_URL || 'redis://localhost:6379'}`)
console.log('')

// Initialize WhatsApp client
const client = initWhatsApp()

// Start the client
client.initialize()

// Graceful shutdown
process.on('SIGINT', async () => {
    console.log('\n🛑 Cerrando bot...')
    await client.destroy()
    process.exit(0)
})

process.on('SIGTERM', async () => {
    console.log('\n🛑 Cerrando bot...')
    await client.destroy()
    process.exit(0)
})
