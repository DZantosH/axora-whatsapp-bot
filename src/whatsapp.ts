import { Client, LocalAuth, Message } from 'whatsapp-web.js'
import qrcode from 'qrcode-terminal'
import { generateResponse } from './openai'
import { createLead, extractLeadData, cleanResponseForUser } from './crm'
import { WELCOME_MESSAGE } from './prompts'

let client: Client

export function initWhatsApp(): Client {
    client = new Client({
        authStrategy: new LocalAuth({
            dataPath: './.wwebjs_auth'
        }),
        puppeteer: {
            headless: true,
            args: [
                '--no-sandbox',
                '--disable-setuid-sandbox',
                '--disable-dev-shm-usage',
                '--disable-accelerated-2d-canvas',
                '--no-first-run',
                '--no-zygote',
                '--disable-gpu'
            ]
        }
    })

    // QR Code event
    client.on('qr', (qr) => {
        console.log('\n📱 Escanea este código QR con WhatsApp:\n')
        qrcode.generate(qr, { small: true })
    })

    // Ready event
    client.on('ready', () => {
        console.log('\n✅ WhatsApp Bot conectado y listo!')
        console.log('🤖 AxoBot está activo y esperando mensajes...\n')
    })

    // Authentication failure
    client.on('auth_failure', (msg) => {
        console.error('❌ Error de autenticación:', msg)
    })

    // Disconnected
    client.on('disconnected', (reason) => {
        console.log('⚠️ Desconectado:', reason)
    })

    // Message handler
    client.on('message', handleMessage)

    return client
}

async function handleMessage(message: Message): Promise<void> {
    try {
        // Get chat to check if it's a group
        const chat = await message.getChat()

        // Ignore group messages and status updates
        if (chat.isGroup || message.isStatus) {
            return
        }

        // Ignore messages from self
        if (message.fromMe) {
            return
        }

        const chatId = message.from
        const userMessage = message.body.trim()
        const phone = chatId.replace('@c.us', '')

        // Ignore empty messages
        if (!userMessage) {
            return
        }

        console.log(`📩 [${phone}]: ${userMessage}`)

        // Check for special commands
        if (userMessage.toLowerCase() === '/start' || userMessage.toLowerCase() === 'hola') {
            await message.reply(WELCOME_MESSAGE)
            console.log(`📤 [${phone}]: Mensaje de bienvenida enviado`)
            return
        }

        // Generate AI response
        const aiResponse = await generateResponse(chatId, userMessage)

        // Check if lead was captured
        const leadData = extractLeadData(aiResponse, phone)
        if (leadData) {
            await createLead(leadData)
            console.log(`🎯 Lead capturado: ${leadData.nombre_apellido} (${leadData.correo})`)
        }

        // Clean response and send to user
        const cleanResponse = cleanResponseForUser(aiResponse)
        await message.reply(cleanResponse)

        console.log(`📤 [${phone}]: ${cleanResponse.substring(0, 50)}...`)

    } catch (error) {
        console.error('Error handling message:', error)
        await message.reply('Disculpa, tuve un problema. ¿Podrías repetir tu mensaje?')
    }
}

export function getClient(): Client {
    return client
}
