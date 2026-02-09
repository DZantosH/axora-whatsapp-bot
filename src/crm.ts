// Lead data structure matching CRM schema
interface LeadData {
    nombre_apellido: string
    telefono: string
    correo: string
    ciudad?: string
    tipo_negocio?: string
    objetivo?: string
    descripcion?: string
    assignedToId?: string | null
}

const CRM_API_URL = process.env.CRM_API_URL || 'http://localhost:3000/api/leads'

// Sales team IDs for auto-assignment (round-robin)
const SALES_TEAM_IDS = [
    'cmlc2jv9w00035mxwm1mu2yzs', // Linda Isadora
    'cmlc2jv9z00045mxwfxxvaf1a', // Angie Camargo
]

// Counter for round-robin assignment
let assignmentCounter = 0

function getNextSalesAssignment(): string {
    const userId = SALES_TEAM_IDS[assignmentCounter % SALES_TEAM_IDS.length]
    assignmentCounter++
    return userId
}

export async function createLead(data: LeadData): Promise<boolean> {
    try {
        // Auto-assign to sales team (round-robin)
        const assignedToId = data.assignedToId ?? getNextSalesAssignment()

        const response = await fetch(CRM_API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                nombre_apellido: data.nombre_apellido,
                correo: data.correo,
                telefono: data.telefono,
                ciudad: data.ciudad || null,
                tipo_negocio: data.tipo_negocio || null,
                objetivo: data.objetivo || null,
                descripcion: data.descripcion || null,
                assignedToId: assignedToId,
                status: 'NUEVO',
            }),
        })

        if (response.status === 201) {
            console.log('✅ Lead guardado exitosamente en el CRM:', data.nombre_apellido)
            return true
        } else if (response.ok) {
            console.log('✅ Lead creado en el CRM:', data.nombre_apellido)
            return true
        } else {
            console.error('❌ Error creando lead:', await response.text())
            return false
        }
    } catch (error) {
        console.error('❌ Error conectando con CRM:', error)
        return false
    }
}

export function extractLeadData(message: string, phone: string): LeadData | null {
    // Look for [LEAD_CAPTURED] pattern
    const match = message.match(/\[LEAD_CAPTURED\](\{.*\})/s)

    if (match) {
        try {
            const data = JSON.parse(match[1])
            return {
                nombre_apellido: data.nombre || data.name || 'Sin nombre',
                correo: data.correo || data.email || `${phone}@whatsapp.bot`,
                telefono: phone,
                ciudad: data.ciudad || null,
                tipo_negocio: data.tipo_negocio || data.company || null,
                objetivo: data.objetivo || data.project || null,
                descripcion: `Contacto vía WhatsApp Bot. Interesado en: ${data.objetivo || data.project || 'No especificado'}`,
            }
        } catch (error) {
            console.error('Error parsing lead data:', error)
            return null
        }
    }

    return null
}

export function cleanResponseForUser(message: string): string {
    // Remove [LEAD_CAPTURED] and JSON data from message before sending to user
    return message.replace(/\[LEAD_CAPTURED\]\{.*\}/s, '').trim()
}
