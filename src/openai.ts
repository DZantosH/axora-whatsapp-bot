import OpenAI from 'openai'
import Redis from 'ioredis'
import { SYSTEM_PROMPT } from './prompts'

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
})

const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379')

interface Message {
    role: 'user' | 'assistant' | 'system'
    content: string
}

const CONVERSATION_TTL = 60 * 60 * 24 // 24 hours

async function getConversationHistory(chatId: string): Promise<Message[]> {
    const history = await redis.get(`chat:${chatId}`)
    if (history) {
        return JSON.parse(history)
    }
    return []
}

async function saveConversationHistory(chatId: string, messages: Message[]): Promise<void> {
    // Keep only last 20 messages to avoid token limits
    const trimmedMessages = messages.slice(-20)
    await redis.setex(`chat:${chatId}`, CONVERSATION_TTL, JSON.stringify(trimmedMessages))
}

export async function generateResponse(chatId: string, userMessage: string): Promise<string> {
    try {
        // Get conversation history
        const history = await getConversationHistory(chatId)

        // Add user message to history
        history.push({ role: 'user', content: userMessage })

        // Build messages array with system prompt
        const messages: Message[] = [
            { role: 'system', content: SYSTEM_PROMPT },
            ...history
        ]

        // Call OpenAI
        const completion = await openai.chat.completions.create({
            model: process.env.OPENAI_MODEL || 'gpt-4o',
            messages: messages,
            max_tokens: 500,
            temperature: 0.7,
        })

        const assistantMessage = completion.choices[0]?.message?.content || 'Lo siento, no pude procesar tu mensaje.'

        // Add assistant response to history
        history.push({ role: 'assistant', content: assistantMessage })

        // Save updated history
        await saveConversationHistory(chatId, history)

        return assistantMessage
    } catch (error) {
        console.error('OpenAI Error:', error)
        return 'Disculpa, tuve un problema técnico. ¿Podrías repetir tu mensaje?'
    }
}

export async function clearConversation(chatId: string): Promise<void> {
    await redis.del(`chat:${chatId}`)
}
